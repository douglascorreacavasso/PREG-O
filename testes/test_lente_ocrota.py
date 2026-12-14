"""Testes do contrato e OCR real com o OCROTA fixado (sem serviço remoto)."""
import hashlib
import os
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'src'))
import lente_ocrota as ocr

class Contract(unittest.TestCase):
    def test_count(self):
        self.assertEqual(ocr.page_count('Pages: 2\nEncrypted: no\n'), 2)
        for s in ('Pages: 31\nEncrypted: no\n', 'Pages: 2\nEncrypted: yes\n',
                  'Pages: 2\nPages: 3\nEncrypted: no\n'):
            with self.assertRaises(ValueError):
                ocr.page_count(s)

    def test_word_bounds(self):
        word = {'text': '1000', 'confidence': 96.5, 'box': [1, 2, 20, 30]}
        self.assertEqual(ocr.validate_words([word], 50, 50)[0]['box_px'], word['box'])
        for change in ({'box': [1, 2, 51, 30]}, {'confidence': float('nan')},
                       {'confidence': 101}, {'text': ''}):
            with self.assertRaises(ValueError):
                ocr.validate_words([{**word, **change}], 50, 50)

    def test_unreviewed_module(self):
        with tempfile.TemporaryDirectory() as tmp:
            Path(tmp, 'ocr_camadas.py').write_text('raise RuntimeError("executed")', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Versão OCROTA'):
                ocr.load_recognizer(tmp)

class RealOCR(unittest.TestCase):
    @unittest.skipUnless(os.environ.get('PREGAO_OCROTA_DIR'), 'OCROTA local não configurado')
    def test_scanned_pdf(self):
        from PIL import Image, ImageDraw, ImageFont
        with tempfile.TemporaryDirectory() as tmp:
            image = Image.new('RGB', (1500, 900), 'white')
            draw = ImageDraw.Draw(image)
            font = ImageFont.truetype('DejaVuSans.ttf', 82)
            draw.text((80, 160), 'RECEITA 1000', fill='black', font=font)
            draw.text((80, 340), 'LUCRO 250', fill='black', font=font)
            pdf = Path(tmp, 'scan.pdf')
            image.save(pdf, 'PDF', resolution=150)
            result = ocr.extract(pdf, 1, os.environ['PREGAO_OCROTA_DIR'], 'eng')
            self.assertEqual(result['document_sha256'], hashlib.sha256(pdf.read_bytes()).hexdigest())
            self.assertEqual(result['page'], 1)
            self.assertEqual(result['page_count'], 1)
            text = ' '.join(w['text'] for w in result['words']).upper()
            for token in ('RECEITA', '1000', 'LUCRO', '250'):
                self.assertIn(token, text)
            self.assertTrue(all(w['requires_review'] for w in result['words']))
            self.assertFalse(result['approved'])
            self.assertFalse(result['real_money'])
            with self.assertRaises(ValueError):
                ocr.extract(pdf, 2, os.environ['PREGAO_OCROTA_DIR'], 'eng')

if __name__ == '__main__':
    unittest.main()
