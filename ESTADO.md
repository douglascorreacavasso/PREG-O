# BOLSA DE VALORES

## Contexto e histórico (06/12/2026)

*Escrito pelo Claude em 06/12/2026 (pedido do doug, 06/12 16:36: começar um programa/agente multimodal para bolsa de valores). Infraestrutura minha, não aprendizado do Nerael.*

- **Item da lista de domingo:** novo (seção acrescentada no documento em 06/12; ver o histórico abaixo).
- **Estado:** pesquisa + lista + protótipo de tela + decisão **escritos**. **Nenhum programa construído ainda.**
- **Decisão recomendada:** 5 programas pequenos (BV_MESA, BV_DADOS, BV_LEITOR, BV_LAB, BV_GUARDA) ligados por API local; aguarda o aval do doug.
- **Relatórios:** `C:\Users\Douglas\Downloads\RELATORIOS_SAIDA_CLAUDE_douglas.cavasso\06DEZ_bolsa_de_valores\`
- **Aval do doug:** página em `Downloads\Feedbacks - Bolsa de Valores PREGÃO (ajustes aplicados 07.12)` (4 itens: pedido inicial, 5 programas sem redundância, nomes novos, marcador "confiante demais"); fonte: `Feedbacks\_montar\entregasjustesolsa.json`. Aguarda o feedback dele.

### Histórico (mais novo em cima)
- 15/12: v0.0.32, VaR/ES histórico em carteiras estática e rebalanceada, correção de correlação constante; 200014 verificações sintéticas; CI v0.0.31 aprovada.
- 15/12: v0.0.31, comparação ordinal de texto digital × OCR por página/hash, originais preservados; 200015 verificações sintéticas; CI v0.0.30 aprovada.
- 15/12: v0.0.30, cinco verificações aritméticas de evidências OCR com decimais exatos; 200013 verificações sintéticas; CI v0.0.29 aprovada.
- 14/12: v0.0.29, sugestões explícitas de moeda/escala por bloco, sem conversão de valores; 200013 verificações sintéticas; CI v0.0.28 aprovada.
- 14/12: v0.0.28, sugestões contábeis por aliases exatos e alertas de duplicidade/confiança; 200011 verificações sintéticas, CI v0.0.27 aprovada.
- 14/12: v0.0.27, blocos tabulares OCR com colunas e cabeçalhos independentes; 400019 verificações sintéticas incluindo regressão, CI/visual pendentes.
- 14/12: v0.0.26, cabeçalhos anuais candidatos com evidências espaciais; 400021 verificações sintéticas incluindo regressão; CI v0.0.25 aprovada.
- 14/12: v0.0.25, colunas OCR alinhadas por borda direita, células ausentes sem deslocamento; 400020 verificações sintéticas incluindo regressão; CI/visual pendentes.
- 14/12: v0.0.24, linhas tabulares OCR com evidência espacial e localização, correção da limpeza Chromium; 200011 verificações sintéticas sem falhas; nova CI pendente.
- 14/12: v0.0.23, prévia da rasterização OCR, sobreposição de caixas, limiar e seleção de palavra; quatro scripts compilados, nova CI/visual pendentes.
- 14/12: migração da base operacional v0.0.22 para PREG-O, ferramenta especializada de BOLSA-DE-VALORES. Acervo original preservado na origem; nova CI pendente.
- 14/12: v0.0.22, OCR pela interface, validação de contrato e teste HTTP; 200006 verificações sintéticas sem falhas; CI 0.0.21 aprovada, 0.0.20 teve timeout Chromium.
- 14/12: v0.0.21, adaptador OCR por página ligado ao reconhecedor OCROTA existente, testes de contrato e OCR real preparados para CI Linux; CI anterior ainda em fila.
- 14/12: v0.0.20, biblioteca IndexedDB de revisões com versões, recuperação e exclusão explícita; CI 0.0.19 aprovada, teste Chromium novo pendente.
- 14/12: v0.0.19, arquivo local de revisão, recuperação validada e proteção de decisões; 400023 verificações puras sem falhas; CI 0.0.18 aprovada, nova CI pendente.
- 14/12: v0.0.18, revisão manual de células PDF com contexto, desfazer e JSON local; 200012 verificações puras sem falhas; CI 0.0.17 aprovada; nova CI pendente.
- 14/12: v0.0.17, candidatos tabulares de PDF com alternativas numéricas e rastreabilidade; 200012 verificações puras sem falhas; CI 0.0.16 aprovada; nova CI pendente.
- 14/12: v0.0.16, leitura PDF via interface e serviço Lente, canal binário autenticado; cinco scripts compilados; CI 0.0.15 aprovada, novos testes HTTP pendentes.
- 14/12: v0.0.15, adaptador local PDF digital, extração por página e hash; 12 asserções reais Linux/Poppler aprovadas. CI anterior aprovada; adaptador ainda sem OCR ou UI.
- 14/12: v0.0.14, histórico anual de balanços, republicações e corte temporal; 400020 verificações puras sem falhas; CI 0.0.13 aprovada, nova CI pendente.
- 14/12: v0.0.13, análise fundamentalista sintética, Lente/Atalaia e origem por linha/hash; 200010 verificações puras sem falhas. CI 0.0.12 aprovada; nova CI pendente.
- 14/12: v0.0.12, rebalanceamento comparativo e mapa de correlação; 500017 verificações puras sem falhas; CI 0.0.11 aprovada, nova CI pendente.
- 13/12: v0.0.11 carteira fictícia, correlação, concentração e choques; 700039 verificações puras sem falhas; CI anterior aprovada, nova CI pendente.
- 13/12: v0.0.10, candles visuais, volume, pivôs anteriores e ATR; 500030 verificações puras sem falhas. CI 0.0.9 aprovada; relatório completo de metadados ZIP lido; CI atual pendente.
- 13/12: inventário de 43 ZIPs, sete abertos/revisados parcialmente, scanner conservador e agregação semanal OHLC; 500031 verificações puras sem falhas. CI 0.0.8 aprovada; nova CI pendente.
- 13/12: identidade SHA-256, contagem persistente de manifestos v2 e sensibilidade de custos; 400024 verificações puras sem falhas. CI 0.0.7 aprovada nos três SOs; integração nova pendente.
- 13/12: walk-forward sintético, manifesto e resultados no diário, 15 tentativas por estudo; 1200054 verificações puras sem falhas. CI anterior 0.0.5/0.0.6 concluída com sucesso.
- 13/12: indicadores, benchmark fictício e reamostragem IID; 1000045 verificações puras sem falhas; integração nova pendente.
- 13/12: CI anterior d891c7c aprovado nos 3 SOs (run 49153640608); painel operacional experimental com estudo sintético e token de interface separado; 200002 verificações puras sem falhas. Nova integração/visual pendentes.
- 13/12: iniciador dos cinco processos, limites de segurança, bancada multiprocesso e CI multiplataforma; 800037 verificações puras sem falhas, integração real pendente de resultado.
- 13/12: serviços locais v1 dos cinco domínios, contratos e proteção de API; 700037 verificações puras sem falhas; integração HTTP/SQLite não executada. Ver documentação.
- 13/12: corrigido uso retroativo de preços revisados; adaptadores SQLite e diário da Sentinela; 500032 verificações puras sem falhas. SQLite não executado nesta rodada; ver documentos/BASE_OPERACIONAL.md.
- 13/12: base operacional incremental: funções puras dos cinco domínios em src/pregao-core.cjs; 100000 ciclos sintéticos, 300023 verificações sem falhas; escopo e limitações em documentos/BASE_OPERACIONAL.md. Sem serviços ou homologação.
- 13/12: rodada adversarial de 100.000 cenários pareados do tour, correções de interface e da bancada, inventário de origem e pesquisa de riscos. Ver homologação parcial abaixo.
- 13/12: pesquisa cruzada complementar de plataformas, motores, dispositivos, fontes oficiais e critérios de aceitação registrada em `PESQUISA/PESQUISA_PROFUNDA.md`, seção 10 (commit fa12428). Somente documentação; nenhum motor novo implementado ou homologado.
- 07/12: decisões do doug aplicadas: 5 programas confirmados, nomes novos (PREGÃO = Plenário 47950, Atalaia 47951, Lente 47952, Provador 47953, Sentinela 47954), fichas dos 5 (`DECISAO\FICHAS_DOS_5_PROGRAMAS.md`), quadro de redundâncias, marcador visual "confiante/confiante demais" no protótipo (32/32), seção 42 parte 2 no documento de domingo (backup `E:\BACKUPS_CLAUDE\LISTA_DOMINGO_antes_bolsa_parte2_07dez.docx`), página de Feedbacks refeita no formato novo.
- 06/12 (fim): seção **42** acrescentada no documento de domingo (backup em `E:\BACKUPS_CLAUDE\LISTA_DOMINGO_antes_bolsa_06dez.docx`); correções do Pesquisador conferidas numa instância nova (rodada 3); R10 e pesquisa de tela acrescentados.
- 06/12: pesquisa online (17 buscas + 12 consultas no Pesquisador V4), lista do agente (13 papéis), protótipo HTML (10 telas, passo a passo de 17 balões, 32 conferências passaram), decisão de 5 programas, grafo GEP de estrutura (`E:\NERAEL_GEP\bolsa.gep.sqlite`, validador PASSOU) e página de avaliação em Feedbacks. Dei experiência ao Pesquisador e corrigi 4 erros dele (ver `PESQUISA\RELATORIO_DO_PESQUISADOR.md`).

## Regras do projeto
- Nenhum dinheiro real, nenhuma ordem a corretora, nenhum "compre/venda".
- Um processo pesado por vez (`FORJA\TRAVA_PROCESSO_PESADO.json`); Leitor e Laboratório pedem a vaga.
- Dados sempre com origem, licença e data de chegada.

Quem mexer neste projeto: acrescente uma linha no histórico acima (data + o que fez + onde ficou).

## Homologação parcial — rodada adversarial de 13/12/2026

Base 7836c1a, alterações incrementais, protótipo preservado. **Não homologado para produção.**
- 100.000 cenários sintéticos determinísticos pareados (semente 20261213) sobre a função real posicionar() do tour, extraída de tour.js, com objetos simulados de viewport/balão e dimensões CSS modeladas. Total 200.000 avaliações (100.000 antes + 100.000 depois): 19.395 falhas geométricas antes, 0 depois; 100.000 aprovações após ajuste neste critério exclusivo. Não são 100.000 testes de navegador, agentes ou auditorias completas. Reprodução: node PROTOTIPO/testes/bancada_tour_100k.cjs (requer histórico Git).
- 32574d4: limites CSS de altura e largura, scroll no balão, clamp, corrida entre sessões assíncronas, índices inválidos, verificação de passos sem alvo e resize sem repetir preparador de tela. 30e5283: bancada sintética reproduzível.
- d30c9e4: reflow em telas estreitas, menu horizontal, cartões de uma coluna, dicas de teclado e conteúdo de tooltip via textContent, chip de fontes como botão e rejeição de rota inválida. Inspeção sintática: 1 script inline válido, 17 alvos do tour encontrados, 0 IDs HTML repetidos por extração estática. Não mede DOM/renderização.
- 06ed997: bancada Playwright exige exatamente 17 etapas e encerramento, remove falsa conferência, usa URL de arquivo portátil, testa quatro viewports, código de saída 1 em falhas. NÃO EXECUTADA nesta rodada.
- Inventário remoto: 48 arquivos de origem, 43 ZIPs, 4 MP4, 1 SRT, 191.869.202 bytes registrados; cinco pares ZIP com SHA Git idêntico (Analise-de-acoes-com-Python, Ciencia-de-dados-projetos, bolsa, introducao-analise-de-dados, minicurso-analise-descritiva-dados-abertos). Nenhum excluído; conteúdo binário não extraído nem executado. Verificar licenças, procedência, integridade e limites de extração antes de reutilizar.

### Superfícies de risco e próximos gates
| Área | Achado ou risco | Estado |
|---|---|---|
| Tutorial | clipping geométrico corrigido e validado sinteticamente; sessão/resize corrigidos por inspeção | teste de geometria APROVADO; navegador NÃO TESTADO |
| Interface | reflow, teclado, tooltip, navegação alterados | NÃO TESTADO visualmente; foco modal e toque ainda exigem avaliação |
| Testes | bancada antiga aceitava 16 etapas, não sinalizava falhas com exit code, chamava telas diretamente | código corrigido; execução NÃO TESTADA |
| GEP | nomes BV antigos, caminhos Windows absolutos, dependência externa, regra de risco ligada à afirmação com fonte em vez de regra de vigência | pendente; não executar/migrar banco sem contrato GEP |
| Atalaia | revisão temporal, deslistados, splits, unidade, licenças e ausência de dados | motores não construídos; NÃO TESTADO |
| Lente | injeção por texto oculto, arquivos malformados, OCR e valores em milhares/milhões | motores não construídos; NÃO TESTADO |
| Provador | vazamento temporal e do modelo, sobreajuste, custos, liquidez e ambiguidade intrabar | motores não construídos; NÃO TESTADO |
| Sentinela | veto fail-closed, integridade do diário, regra tributária por vigência | motores não construídos; NÃO TESTADO |
| APIs | autenticação localhost, limites de recurso, timeouts, fila, isolamento de credenciais | motores não construídos; NÃO TESTADO |
| Distribuição | raiz sem index/README completos, ausência de Releases e instaladores | pendente; NÃO TESTADO |

Fontes de engenharia cruzadas: W3C WCAG reflow https://www.w3.org/WAI/WCAG22/Understanding/reflow ; W3C APG modal https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ ; Playwright https://playwright.dev/docs/test-assertions ; QuantConnect https://www.quantconnect.com/docs/v2/writing-algorithms/key-concepts/research-guide ; OWASP https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html e https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/ ; Python https://docs.python.org/3/library/zipfile.html .
Próximos gates: teste de navegador real e regressão do protótipo; inventário interno dos ZIPs com extração segura; motor comum e contratos dos cinco serviços; testes de integração e dados históricos sem futuro; empacotamento e homologação. Manter proibição de dinheiro real e nenhuma ordem a corretora.
