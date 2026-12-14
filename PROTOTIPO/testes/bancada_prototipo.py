# -*- coding: utf-8 -*-
"""Bancada do protótipo (Claude, 06/12/2026): abre cada tela, tira print, confere balões do passo a passo, clica nos botões e procura erro no console.
Uso: python -I bancada_prototipo.py (Python 3.14 com Playwright)"""
import json, os, sys
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
AQUI = os.path.dirname(os.path.abspath(__file__))
PROTO = os.path.abspath(os.path.join(AQUI, '..'))
PRINTS = os.path.join(PROTO, 'prints')
os.makedirs(PRINTS, exist_ok=True)
URL = Path(PROTO, 'index.html').resolve().as_uri()
TELAS = ['inicio', 'painel', 'ativo', 'mesa', 'lab', 'carteira', 'leitor', 'diario', 'ajustes', 'programas']
res = {'ok': 0, 'falha': 0, 'falhas': []}
def conf(nome, cond, det=''):
    res['ok' if cond else 'falha'] += 1
    if not cond: res['falhas'].append(nome + ' ' + str(det))
    print(('OK    ' if cond else 'FALHA ') + nome + (f'  [{det}]' if det and not cond else ''))
with sync_playwright() as p:
    b = p.chromium.launch()
    for nome_vp, (w, h) in {'pc': (1440, 900), 'celular_deitado': (844, 390), 'celular_vertical': (390, 844), 'compacto': (320, 568)}.items():
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
        erros = []
        pg.on('console', lambda m: erros.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(300)
        for t in TELAS:
            pg.locator(f'#menu button[data-tela="{t}"]').click(); expect(pg.locator(f'#t-{t}')).to_be_visible()
            vis = pg.evaluate(f"document.getElementById('t-{t}').classList.contains('on')")
            conf(f'[{nome_vp}] tela {t} abre', vis)
            if nome_vp == 'pc':
                pg.screenshot(path=os.path.join(PRINTS, f'{TELAS.index(t)+1:02d}_{t}.png'), full_page=False)
        if nome_vp == 'pc':
            # balões ao passar o mouse
            pg.evaluate("irTela('inicio')")
            pg.hover('#chip-papel'); pg.wait_for_timeout(200)
            conf('balão ao passar o mouse mostra nome e descrição', 'Carteira de papel' in pg.inner_text('#dica') and pg.is_visible('#dica'))
            sem = pg.evaluate("[...document.querySelectorAll('button')].filter(b=>!b.dataset.dica && !b.textContent.trim()).length")
            conf('nenhum botão mudo (sem texto e sem dica)', sem == 0, sem)
            # botões com ação
            pg.evaluate("irTela('ativo')"); pg.click('#bt-porque'); pg.wait_for_timeout(150)
            conf('"Por quê?" abre o caminho do parecer', pg.is_visible('#modal') and 'Árbitro' in pg.inner_text('#mcx'))
            pg.click('#fechar')
            pg.click('#bt-pino'); pg.click('#grafico', position={'x': 200, 'y': 120}); pg.wait_for_timeout(100)
            conf('pino no gráfico', pg.locator('#pinos .pino').count() == 1)
            pg.evaluate("irTela('diario')"); n0 = pg.locator('#tb-diario tr').count(); pg.evaluate("irTela('ativo')"); pg.click('#bt-diario'); pg.wait_for_timeout(150)
            conf('gravar no diário acrescenta linha e vai ao diário', pg.locator('#tb-diario tr').count() == n0 + 1)
            pg.evaluate("irTela('carteira')"); pg.click('#choques button:nth-child(3)')
            conf('"E se?" troca o resultado', 'limite de risco' in pg.inner_text('#eseif-res'))
            pg.evaluate("irTela('leitor')"); pg.click('#exemplos button[data-x=aud]'); conf('leitor troca para áudio', 'Teleconferência' in pg.inner_text('#leitura-res'))
            pg.evaluate("irTela('lab')"); pg.click('#bt-testar'); pg.wait_for_timeout(200); conf('testar mostra aviso e o veredito "não passou"', pg.is_visible('#toast') and 'NÃO passou' in pg.inner_text('#c-veredito'))
            pg.screenshot(path=os.path.join(PRINTS, '05_lab_testado.png'))
            # passo a passo
            pg.reload(); pg.wait_for_timeout(300); pg.click('#bt-tutorial'); pg.wait_for_timeout(500)
            conf('passo a passo abre com balão', pg.locator('.tour-bal').count() >= 1)
            vistos = 0
            total = pg.evaluate("Tour.total()")
            for i in range(total):
                expect(pg.locator('.tour-meta')).to_contain_text(f'passo {i+1} de {total}')
                vistos += 1
                if i in (1, 5, 9, 15): pg.screenshot(path=os.path.join(PRINTS, f'tour_{i:02d}.png'))
                pg.locator('.tour-bal button.principal').click()
            expect(pg.locator('.tour-bal')).to_have_count(0)
            conf('passo a passo percorre todos os 17 passos e encerra', total == 17 and vistos == 17, vistos)
            pg.keyboard.press('Escape')
        conf(f'[{nome_vp}] sem erro no console', not erros, erros[:3])
        pg.close()
    b.close()
json.dump(res, open(os.path.join(PROTO, 'testes', 'RESULTADO_BANCADA.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f"\nRESULTADO: {res['ok']} de {res['ok']+res['falha']} conferências passaram, {res['falha']} falharam")

if res['falha']:
    sys.exit(1)
