"""Lente: OCR opcional de uma página PDF, usando o reconhecedor existente do OCROTA."""
import argparse
import base64
import io
import hashlib
import importlib.util
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile

MAX_BYTES = 10 * 1024 * 1024
MAX_PAGES = 30
MAX_SIDE = 2200
OCROTA_COMMIT = '3199d908faea114f4d661224f3417d84523038f3'
OCROTA_BLOB = '6dddd281bf35326f5acbc843ad920f5780df68fe'

def load_recognizer(directory):
    # Caminho configurado pelo operador local; não recebe caminhos de uma API web.
    file = Path(directory).resolve() / 'ocr_camadas.py'
    raw = file.read_bytes()
    blob = hashlib.sha1(b'blob ' + str(len(raw)).encode('ascii') + b'\0' + raw).hexdigest()
    if blob != OCROTA_BLOB:
        raise ValueError('Versão OCROTA não validada; confira o commit indicado na documentação.')
    spec = importlib.util.spec_from_file_location('_pregao_ocrota_pinned', file)
    module = importlib.util.module_from_spec(spec)
    # Executa os bytes conferidos, não relê um arquivo que pode ter mudado.
    exec(compile(raw, str(file), 'exec'), module.__dict__)
    return module.recognize

def run_command(args, timeout=20):
    try:
        result = subprocess.run(args, capture_output=True, check=True, timeout=timeout,
                                env={**os.environ, 'LC_ALL': 'C', 'LANG': 'C'})
    except FileNotFoundError as exc:
        raise RuntimeError('Poppler ausente: instale pdfinfo e pdftoppm.') from exc
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as exc:
        raise RuntimeError('PDF inválido ou limite de processamento excedido.') from exc
    return result.stdout.decode('utf-8', errors='replace')

def page_count(info):
    pages = re.findall(r'^Pages:[ \t]*(\d+)[ \t]*$', info, flags=re.M)
    encrypted = re.findall(r'^Encrypted:[ \t]*(yes|no)\b', info, flags=re.M)
    if len(pages) != 1 or encrypted != ['no'] or not 1 <= int(pages[0]) <= MAX_PAGES:
        raise ValueError('PDF criptografado, metadados inválidos ou acima de 30 páginas.')
    return int(pages[0])

def validate_words(words, width, height):
    if not isinstance(words, list) or len(words) > 5000:
        raise ValueError('Resultado OCR inválido ou excessivo.')
    output = []
    for word in words:
        text, confidence, box = word['text'], word['confidence'], word['box']
        if (not isinstance(text, str) or not text.strip() or len(text) > 512
                or not isinstance(confidence, (int, float)) or isinstance(confidence, bool)
                or not math.isfinite(confidence) or not 0 <= confidence <= 100
                or not isinstance(box, (tuple, list)) or len(box) != 4
                or any(type(x) is not int for x in box)):
            raise ValueError('Palavra OCR incompatível.')
        x0, y0, x1, y1 = box
        if not (0 <= x0 < x1 <= width and 0 <= y0 < y1 <= height):
            raise ValueError('Caixa OCR fora da página rasterizada.')
        output.append({'text': text, 'confidence': confidence, 'box_px': list(box),
                       'requires_review': True})
    return output

def extract(pdf, page, ocrota_dir, lang='por+eng', preview=False):
    if type(page) is not int or not 1 <= page <= MAX_PAGES or lang not in ('por', 'eng', 'por+eng'):
        raise ValueError('Página ou idioma inválido.')
    source = Path(pdf)
    if not source.is_file():
        raise ValueError('Selecione um arquivo PDF regular.')
    with source.open('rb') as handle:
        data = handle.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES or not data.startswith(b'%PDF-'):
        raise ValueError('PDF inválido ou acima de 10 MiB.')
    recognize = load_recognizer(ocrota_dir)
    from PIL import Image
    digest = hashlib.sha256(data).hexdigest()
    with tempfile.TemporaryDirectory(prefix='pregao-ocrota-') as temporary:
        tmp = Path(temporary)
        local_pdf = tmp / 'document.pdf'
        local_pdf.write_bytes(data)
        count = page_count(run_command(['pdfinfo', str(local_pdf)]))
        if page > count:
            raise ValueError('Página não existe.')
        prefix = tmp / 'page'
        run_command(['pdftoppm', '-f', str(page), '-l', str(page), '-singlefile',
                     '-scale-to', str(MAX_SIDE), '-png', str(local_pdf), str(prefix)])
        with Image.open(prefix.with_suffix('.png')) as image:
            w, h = image.size
            if not (0 < w <= MAX_SIDE and 0 < h <= MAX_SIDE):
                raise ValueError('Rasterização fora dos limites.')
            words = validate_words(recognize(image, lang=lang, psm=6), w, h)
            visual = None
            if preview:
                buf = io.BytesIO()
                image.convert('RGB').save(buf, format='JPEG', quality=85)
                data_jpeg = buf.getvalue()
                if len(data_jpeg) > 2 * 1024 * 1024:
                    raise ValueError('Prévia JPEG acima de 2 MiB.')
                visual = {'mime': 'image/jpeg', 'base64': base64.b64encode(data_jpeg).decode('ascii'),
                          'sha256': hashlib.sha256(data_jpeg).hexdigest(), 'bytes': len(data_jpeg)}
    result = {'schema': 'pregao-ocrota-page-v1', 'document_sha256': digest,
            'page': page, 'page_count': count, 'raster_size_px': [w, h],
            'ocrota_commit': OCROTA_COMMIT, 'ocrota_module_blob': OCROTA_BLOB,
            'language': lang, 'words': words, 'ocr_performed': True,
            'status': 'texto_ocr_nao_revisado' if words else 'sem_palavras_reconhecidas',
            'requires_review': True, 'approved': False, 'real_money': False}
    if visual is not None:
        result['preview'] = visual
    return result

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pdf')
    parser.add_argument('--page', type=int, required=True)
    parser.add_argument('--ocrota-dir', default=os.environ.get('PREGAO_OCROTA_DIR'))
    parser.add_argument('--lang', choices=['por', 'eng', 'por+eng'], default='por+eng')
    parser.add_argument('--preview', action='store_true', help='Inclui JPEG da rasterização para revisão visual.')
    args = parser.parse_args()
    if not args.ocrota_dir:
        parser.error('Informe --ocrota-dir ou PREGAO_OCROTA_DIR.')
    try:
        print(json.dumps(extract(args.pdf, args.page, args.ocrota_dir, args.lang, args.preview),
                         ensure_ascii=True, allow_nan=False, indent=2))
    except Exception as exc:
        parser.exit(1, 'Falha OCR: ' + str(exc) + '\n')

if __name__ == '__main__':
    main()
