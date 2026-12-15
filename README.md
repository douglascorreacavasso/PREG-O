# PREGÃO — laboratório financeiro local

![Logotipo](assets/pregao.svg)

**Idealização e desenvolvimento: Douglas Corrêa Cavasso.**

## Português (Brasil)

Ferramenta especializada do ecossistema [BOLSA DE VALORES](https://github.com/douglascorreacavasso/BOLSA-DE-VALORES). Cinco motores locais: Plenário (interface), Atalaia (dados e origem), Lente (PDF/OCR), Provador (simulações e validação temporal) e Sentinela (risco, custos e diário). Inclui VaR/ES histórico sintético de carteiras, comparação local de texto digital e OCR, conferência aritmética de evidências OCR, sugestões de moeda/escala e contas contábeis, blocos tabulares independentes, cabeçalhos anuais candidatos e reconstrução heurística de linhas e colunas tabulares OCR, conferência visual com caixas de palavras, candles, análise fundamentalista sintética, carteira multiativos, cenários e revisão documental. Não realiza operações reais nem recomendações de investimento. Evidências extraídas exigem revisão humana.

**Versão experimental 0.0.32.** [Baixar código-fonte ZIP](https://github.com/douglascorreacavasso/PREG-O/archive/refs/heads/main.zip). Extraia e execute INICIAR_PREGAO.bat (Windows) ou sh iniciar_pregao.sh (Linux/macOS) com Node.js 22.13+ instalado. Abra a URL privada de sessão exibida pelo terminal; Ctrl+C encerra os serviços. PDF digital requer Poppler. OCR opcional requer OCROTA fixado, Python, Pillow, NumPy, Poppler e Tesseract; veja o manual operacional. Dados ficam locais. Não execute a cópia antiga e a nova simultaneamente.

- [Manual operacional e histórico](documentos/BASE_OPERACIONAL.md)
- [Integração com Bolsa de Valores](documentos/INTEGRACAO_BOLSA.md)
- [Protótipo didático anterior](PROTOTIPO/index.html) e [capturas históricas](https://github.com/douglascorreacavasso/BOLSA-DE-VALORES/tree/2a56cb50ce8b4c01823afe290c1d188f490dde77/PROTOTIPO/prints)
- [Testes automatizados](https://github.com/douglascorreacavasso/PREG-O/actions)
- [Acervo original](https://github.com/douglascorreacavasso/BOLSA-DE-VALORES/tree/2a56cb50ce8b4c01823afe290c1d188f490dde77): permanece no agregador, sem redistribuição de arquivos de terceiros em quarentena.

Pacote de desenvolvimento, não instalador autossuficiente. Executável desktop, instaladores, traduções completas, capturas atuais e homologação definitiva ainda pendentes. A página index é somente vitrine. Base migrada do commit 2a56cb50ce8b4c01823afe290c1d188f490dde77; os 56 arquivos operacionais, de interface, testes e inicialização foram comparados por hash Git, todos idênticos. CI original v0.0.22 passou Linux e Windows; macOS cancelado. CI da migração passou Windows/macOS; Linux falhou na limpeza do perfil Chromium após 11 asserções IndexedDB aprovadas. Correção aplicada na v0.0.24; CI v0.0.25 aprovada. CI v0.0.27 aprovada; CI v0.0.28 aprovada; CI v0.0.29 aprovada; CI v0.0.30 aprovada; CI v0.0.31 aprovada; CI v0.0.32 ainda não confirmada. Não há licença de redistribuição declarada. Suporte: issues.

## English

PREGÃO is an experimental local financial research and simulation tool within the BOLSA DE VALORES ecosystem. Five services handle dashboard, provenance, document evidence, strategy testing and risk/audit. No real-money trading or investment recommendations. Download the source ZIP, use Node.js 22.13+ and run the Windows BAT or Linux/macOS shell launcher. Optional PDF/OCR dependencies are documented in the manual. No production installers yet. Original research archives remain in BOLSA-DE-VALORES. This repository is now the canonical home of the PREGÃO operational code.
