# O que o agente de bolsa de valores terá (lista detalhada)

> **Atualização de 07/12/2026:** o conjunto passou a se chamar **PREGÃO** e os programas BV_MESA, BV_DADOS, BV_LEITOR, BV_LAB e BV_GUARDA agora são **Plenário, Atalaia, Lente, Provador e Sentinela** (nomes novos, sem repetir nenhum já usado). O doug confirmou **cinco programas**. Veja `DECISAO\DECISOES_DO_DOUG_E_FRONTEIRAS.md` e `DECISAO\FICHAS_DOS_5_PROGRAMAS.md`. O texto abaixo usa os nomes novos; onde ainda aparece "Mesa/Guarda/Laboratório/Leitor/Dados" como papel ou tela, é o nome da função.


*Escrito pelo Claude em 06/12/2026 a pedido do doug. É **proposta de projeto**: nada disto está programado ainda (só o protótipo de tela em `PROTOTIPO\`). Infraestrutura minha, não aprendizado do Nerael.*
*Base: `PESQUISA\PESQUISA_PROFUNDA.md`. Cada item tem a marca **[P1]** (primeira versão), **[P2]** (depois) ou **[P3]** (só se o doug quiser).*

## 0. Regras que valem para tudo

1. **Nenhum dinheiro real.** O agente **não envia ordens** a corretora nenhuma. Ele analisa, simula em **carteira de papel**, explica e avisa. Não existe botão de comprar de verdade, nem chave de corretora guardada. (Se um dia o doug quiser operar, é outra decisão dele, com outra conversa, e passa pelo Guarda.)
2. **Não é consultoria.** Mostra números, cenários e probabilidades; **nunca** escreve "compre X". A saída fala "a hipótese tem estas evidências a favor e estas contra".
3. **Prova antes de confiança.** Toda estratégia mostra: período de teste, custos e impostos incluídos, número de tentativas feitas até achá-la, e resultado **fora da amostra** e **ao vivo em papel**.
4. **Honestidade de números.** Cada número na tela tem origem, data de chegada e licença (botão "de onde veio?").
5. **Multimodal de verdade:** texto, tabela, gráfico (imagem), PDF/escaneado, áudio e vídeo entram como evidência e são medidos contra o que um humano marcou.
6. **Aprende por baixo em grafo GEP** (`E:\NERAEL_GEP\bolsa_*.gep.sqlite`), com a origem correta (`uso_programa`, `douglas_feedback`, `simulacao_propria`). Modelo de fora (FinBERT, FinGPT) só como **gabarito de imitação**; nunca vira conhecimento.
7. Tudo em **português**; visual escuro suave, sem piscar; padrão comum dos programas (splash, tela inicial, tutorial com balões, modo aula, balão ao passar o mouse, manual).

---

## 1. Os papéis do agente (a "mesa")

Inspirada em TradingAgents, mas cada papel é um módulo com **grafo próprio** e **explicação do porquê**.

| # | Papel | O que faz | Entrada | Saída | Fase |
|---|---|---|---|---|---|
| 1 | **Analista de números** (fundamentalista) | lê balanço, DRE, fluxo de caixa; calcula múltiplos (P/L, EV/EBITDA, ROE, dívida/EBITDA, dividend yield); compara com o setor e com o próprio histórico | CVM (DFP/ITR/FRE), cotações | ficha da empresa com semáforo por critério e "por que" | P1 |
| 2 | **Analista de gráfico** (técnico) | indicadores (médias, IFR/RSI, MACD, bandas, volume), suportes e resistências, padrões de candle | OHLCV | leitura do gráfico com os níveis marcados | P1 |
| 3 | **Analista de gráfico por imagem** | **lê um print de gráfico** (de qualquer plataforma) e extrai os candles, os eixos e os padrões; confere com os dados reais quando existirem | imagem | série reconstruída + padrões achados + nota de confiança | P2 |
| 4 | **Analista de notícias e sentimento** | lê notícias em português e inglês, separa fato de opinião, marca o ativo, mede tom; **liga a notícia ao movimento do preço** só depois do fato | notícias via Pesquisador | linha do tempo com tom e fonte | P1 |
| 5 | **Leitor de documentos** | lê fato relevante, balanço em PDF (digital ou escaneado), release, apresentação de resultados | PDF/imagem (Ocrota) | resumo com tabelas extraídas e citação da página | P1 |
| 6 | **Ouvinte de teleconferência** | transcreve a teleconferência de resultados e marca o que a diretoria disse de guia (guidance), tom, evasivas | áudio/vídeo | transcrição com marcação por tema e tempo | P2 |
| 7 | **Analista de macro** | Selic, IPCA, câmbio, curva de juros, fluxo de estrangeiros, calendário de decisões | Banco Central, B3 | painel de cenário macro e o que muda para cada setor | P1 |
| 8 | **Pesquisador touro** e **Pesquisador urso** | cada um monta o **melhor argumento a favor** e o **melhor argumento contra**; debatem em rodadas curtas e o debate fica gravado | relatórios 1 a 7 | duas teses lado a lado + pontos de choque | P1 |
| 9 | **Estrategista** | transforma a tese em **regra testável** (entrada, saída, tamanho, tempo) | tese + dados | regra escrita em formato que o Laboratório executa | P1 |
| 10 | **Gestor de risco** | calcula perda máxima aceitável, tamanho de posição, correlação entre ativos, concentração, liquidez; propõe teto de risco | carteira de papel | limites e alertas | P1 |
| 11 | **Contador** | calcula IR (swing 15%, day trade 20%, isenção de R$ 20 mil/mês), custos (corretagem, emolumentos), prejuízo a compensar; gera o resumo para a declaração | operações de papel | DARF simulado e planilha | P2 |
| 12 | **Árbitro** | junta tudo, **confere se cada afirmação tem fonte**, descarta o que não tem, e escreve o parecer final com grau de confiança | todos | parecer em uma página | P1 |
| 13 | **Diário** | grava cada decisão **antes** do resultado, com data, motivo e dados usados; depois compara com o que aconteceu | decisões | histórico imutável e nota de acerto | P1 |

## 2. Ferramentas (o que o doug pode usar na tela)

### 2.1 Dados
- Busca de ativo por código ou nome (ações, FIIs, ETFs, BDRs, índices, câmbio, juros). **P1**
- Ficha do ativo: cotação, histórico, dividendos, balanço, indicadores. **P1**
- Comparador de ativos (até 5) e comparador com setor e índice. **P1**
- Triagem ("filtro"): ex. ROE > 15%, dívida/EBITDA < 3, dividend yield > 6%, liquidez mínima. **P1**
- Agenda de resultados, dividendos, assembleias e decisões do Copom. **P2**
- Qualidade dos dados: aviso de ajuste por split/dividendo, lacuna, dado atrasado, fonte caiu. **P1**

### 2.2 Análise
- Gráfico interativo (candle, linha, volume, indicadores empilhados) com **notas de voz e pinos** do doug sobre pontos do gráfico. **P1**
- Leitura automática do gráfico em texto simples ("tendência de alta de médio prazo, resistência em R$ x, volume caindo"). **P1**
- Análise fundamentalista com **gráfico de cada indicador ao longo dos anos** e média do setor. **P1**
- Mapa de calor do mercado (setor × variação) e de correlações. **P2**
- Leitor de **imagem de gráfico** e de **tabela em PDF**. **P2**
- Análise de sentimento por ativo e linha do tempo "notícia → preço". **P1**
- **Padrões com o MCR** (programa de padrões do doug): procura regularidades nos dados, mede se ficam acima do acaso e **diz quando não ficam**. **P2**

### 2.3 Estratégia e prova (Laboratório)
- Editor de regra em português ("comprar quando a média de 9 cruzar a de 21 para cima e o volume > média de 20") convertido em regra executável. **P1**
- **Backtest honesto:** custos, impostos, deslizamento, dividendos, desdobramentos; dados com data de chegada. **P1**
- **Walk-forward** (treina numa janela, testa na seguinte, repete) e **teste fora da amostra**. **P1**
- **Contador de tentativas:** a nota da estratégia é **descontada** pelo número de variações testadas. **P1**
- Teste de robustez: mexe nos parâmetros ±20% e mostra se a estratégia quebra. **P1**
- Simulação de Monte Carlo da sequência de resultados (pior sequência provável). **P2**
- **Carteira de papel ao vivo:** a estratégia roda em tempo real **sem dinheiro**, e só depois de N semanas aparece "passou na prova ao vivo". **P1**
- Comparação com linhas de base (comprar e segurar, CDI, Ibovespa). Se a estratégia não vence a linha de base **depois de custos**, a tela diz isso em destaque. **P1**

### 2.4 Carteira e risco
- Carteira de papel com aportes, rebalanceamento sugerido, dividendos recebidos. **P1**
- Risco: queda máxima (drawdown), volatilidade, VaR simples, concentração por ativo e setor, liquidez. **P1**
- "E se?": simulação de choque (Selic +2 pontos, dólar +10%, queda de 15% do índice). **P2**
- Alertas **só de aviso** (preço, indicador, notícia, fato relevante, risco ultrapassado), na tela e no celular. **P1**

### 2.5 Explicação e aprendizado
- Cada conclusão tem o botão **"por quê?"** que abre o caminho no grafo: dado → indicador → regra → conclusão, com a fonte.
- **Modo aula** (estilo jogo): aprender a ler balanço, gráfico, risco, IR, com dados fictícios. **P1**
- **Diário de erros:** o que o agente (e o doug) previram e o que aconteceu; o erro vira peso negativo no grafo ("está errado" não vira fato). **P1**
- Glossário em português simples, com o termo marcado em qualquer tela. **P1**

## 3. Multimodal: o que entra e como é lido

| Tipo | Exemplos | Quem lê | Como se mede |
|---|---|---|---|
| Texto | notícias, fatos relevantes, relatórios | Leitor + Pesquisador | acerto de tom/entidade contra marcação do doug |
| Tabela | balanços, DRE, planilhas | Leitor (CVM em CSV; PDF pelo Ocrota) | número extraído = número do CSV oficial |
| Gráfico (imagem) | print de TradingView/Profit/Tryd | Leitor (visão) | candles reconstruídos × dados reais (erro médio de preço) |
| PDF escaneado | demonstrações antigas | Ocrota | taxa de caractere/número correto |
| Áudio / vídeo | teleconferência, entrevistas | Leitor (transcrição local) | erro de palavras (WER) em trecho marcado + temas achados |
| Voz do doug | pedidos e comentários | já existe (componente 🎤 de feedback) | texto confirmado pelo doug |
| Tela do doug | plataforma de corretora aberta | OTA (observador de tela) | **só observar e explicar**, nunca clicar em ordem |

Régua externa de comparação: MultiFinBen, UniFinEval e VisFinEval (benchmarks de 2026). **Não confirmei** que os dados deles são abertos em português; ver risco R7.

## 4. Telas (detalhe em `PROTOTIPO\`)

1. **Início** (Novo, Recentes, Modos) — padrão comum.
2. **Painel do dia** — humor do mercado, macro, agenda, alertas, carteira de papel.
3. **Ativo** — gráfico, indicadores, fundamentos, notícias, tese touro × urso, parecer.
4. **Mesa de agentes** — os 13 papéis trabalhando, o debate, o parecer.
5. **Laboratório** — editor de regra, resultado do teste, prova ao vivo.
6. **Carteira e risco** — papel, risco, "e se?".
7. **Leitor** — arrastar PDF, imagem de gráfico ou áudio e ver o que foi extraído.
8. **Diário** — decisões, resultado, nota de acerto.
9. **Fontes e ajustes** — de onde vêm os dados, chaves, regras de imposto com data, celular.

## 5. O que o agente NÃO faz (e diz na tela)

- Não opera com dinheiro real, não envia ordem, não guarda senha nem chave de corretora.
- Não promete retorno, não dá "dica", não escreve "compre/venda".
- Não opera cripto nem alavancado; **não faz robô de alta frequência**.
- Não usa informação privilegiada nem copia conteúdo pago: só fontes abertas ou licenciadas pelo doug.
- Não diz "passou" sem prova fora da amostra e ao vivo em papel.

## 6. Riscos conhecidos (da pesquisa)

| # | Risco | Resposta no desenho |
|---|---|---|
| R1 | vazamento de futuro por dados | dados com data de chegada; teste só com o que existia |
| R2 | vazamento por memória de modelo externo | o grafo próprio tem data de corte conhecida; modelo de fora só gabarito |
| R3 | excesso de tentativas (sorte vira "estratégia") | contador de tentativas desconta a nota |
| R4 | custo/imposto ignorados | Laboratório inclui custos e IR por padrão |
| R5 | dados com licença restrita (yfinance é uso pessoal) | cada fonte com licença exibida; uso só pessoal; Dados avisa |
| R6 | regras mudam (MP 1.303, CVM) | regras como tabela editável **com data de vigência** |
| R7 | benchmarks multimodais podem não servir em português | montar régua própria com marcações do doug |
| R8 | pessoa se apegar a um "parecer" | aviso fixo, grau de confiança, o contra-argumento sempre ao lado |
| R9 | corretora/dados fora do ar | estado "sem dado" honesto; nunca inventar número |
| R10 | mostrar "confiança" da IA pode aumentar a dependência (estudos: usuários mudam para concordar com sugestão errada, mesmo com a confiança exibida; só ajudou a forma calibrada em frequência, e para novatos) | confiança sempre junto de taxa de acerto medida no Laboratório e do contra-argumento; sem número de confiança se não houver medida; vermelho/verde sempre com sinal (+/−) ou palavra |

## 7. Ordem de construção sugerida

1. **DADOS** (sem dado não há nada; CVM + BCB + brapi/arquivos B3, com data de chegada).
2. **GUARDA** + **LABORATÓRIO** juntos (prova e veto antes de qualquer "inteligência").
3. **MESA** com os papéis 1, 2, 4, 7, 8, 12, 13 (P1).
4. **LEITOR** (documento → tabela → gráfico por imagem → áudio).
5. Celular deitado (padrão comum), manual e modo aula.
