# PREGÃO: ficha de cada um dos 5 programas (tarefas, processamento, regras, diretrizes)

*Escrito pelo Claude em 07/12/2026. Infraestrutura minha, não aprendizado do Nerael. Nada foi construído ainda: isto é o contrato de cada programa. Complementa `DECISOES_DO_DOUG_E_FRONTEIRAS.md` (quem é dono de cada tarefa). Regra geral: nenhum programa opera com dinheiro real nem escreve "compre/venda".*

## 1. Plenário (porta 47950) — a mesa de análise e a janela única
- **Tarefas:** receber o pedido do doug; chamar os papéis de análise (números, gráfico, notícias, macro, touro, urso, estrategista, risco, Árbitro…); montar o debate e o parecer com fonte em cada frase; mostrar a carteira de **papel**; hospedar a janela única do PREGÃO (abas com os painéis dos outros quatro).
- **Processamento:** interativo, em primeiro plano, leve. Os papéis são especialistas dentro dele, cada um com o seu grafo (`pregao_<papel>.gep.sqlite`). Não carrega modelo pesado ao mesmo tempo que a Lente.
- **Regras:** só mostra "aprovado" com o ok da Sentinela; nada sem fonte (o Árbitro descarta); dado só vem da Atalaia; risco e imposto só vêm da Sentinela; teste de regra só vem do Provador.
- **Diretrizes:** parecer em hipóteses a favor, contra e o que falta saber; marcador visual "confiante / confiante demais" ao lado do parecer (só aviso).
- **Não faz:** buscar dado, ler PDF, fazer backtest, calcular risco, gravar diário.

## 2. Atalaia (porta 47951) — dados
- **Tarefas:** coletar preços, balanços, macro, fatos relevantes e notícias; guardar cada número com **origem, licença e data de chegada**; responder "como estava em" uma data; medir a qualidade e o atraso de cada fonte.
- **Processamento:** em segundo plano e de madrugada, em fila; só leitura para quem pede. Lê a internet **só pelo Pesquisador** (regras de robots, taxa e quarentena dele); fontes oficiais antes (CVM dados abertos, BCB SGS, brapi com limite declarado).
- **Regras:** nunca inventa nem preenche número ausente (mostra "sem dado"); guarda a licença (ex.: uso só pessoal) e mostra; não revende nem exporta o que tem licença restrita.
- **Diretrizes:** dado novo não apaga o antigo (versão com data); a qualidade da fonte é calculada aqui e só lida pelos outros.
- **Não faz:** opinar sobre o ativo, calcular indicador de decisão, ler documento escaneado (isso é da Lente).

## 3. Lente (porta 47952) — leitura multimodal
- **Tarefas:** ler PDF, balanço, imagem de gráfico, tabela escaneada, áudio e vídeo; extrair tabela com página e confiança; descrever padrões vistos no gráfico; transcrever teleconferência.
- **Processamento:** pesado; pede a vaga em `FORJA\TRAVA_PROCESSO_PESADO.json` e roda um por vez; OCR é do Ocrota (não recria); só observa tela de corretora pelo OTA, nunca clica.
- **Regras:** tudo o que extrai vai para a Atalaia com origem "Lente", página e confiança; leitura com confiança baixa é marcada, nunca arredondada; medida contra marcações do próprio doug (régua própria, não confia só em benchmark em inglês).
- **Diretrizes:** se a Lente cair, o Plenário continua e mostra "sem leitura nova".
- **Não faz:** guardar dado definitivo (quem guarda é a Atalaia), opinar, testar regra.

## 4. Provador (porta 47953) — prova de regras
- **Tarefas:** transformar a tese do Estrategista em regra testável; backtest com custos e imposto; teste fora da amostra e walk-forward; **contador de tentativas** que desconta a nota; pedir ao MCR "isto passa do acaso?"; registrar previsões de prova ao vivo no diário.
- **Processamento:** pesado (milhares de simulações); pede a vaga pesada; só vê o que existia na data (`como_estava_em` da Atalaia) para não vazar o futuro.
- **Regras:** nada de "passou" sem teste fora da amostra; custos e imposto vêm da tabela da Sentinela; não guarda carteira própria (a carteira de papel é do Plenário); veredito final precisa do ok da Sentinela.
- **Diretrizes:** resultado "não passou" é um resultado normal e aparece sem enfeite; mostrar quantas tentativas foram feitas antes de achar.
- **Não faz:** buscar dado, ler documento, calcular risco da carteira.

## 5. Sentinela (porta 47954) — veto e diário
- **Tarefas:** calcular risco e limites; manter a tabela de **imposto e regras com data de vigência** (IR, CVM); dar o **veto** (veredito) a pareceres e regras; guardar o **diário** que só acrescenta (nada se edita nem se apaga, com hash); manter o cadeado "sem dinheiro real"; avisar quando uma fonte ou regra venceu.
- **Processamento:** leve e contínuo; banco próprio, em processo separado, para o Plenário não poder alterá-lo.
- **Regras:** o veto não depende de quem pede; regra de imposto sem data de vigência é recusada; o cadeado não se desliga; **não** alerta sobre "confiança do Nerael" (decisão do doug: isso é só o marcador visual do Plenário).
- **Diretrizes:** o diário grava a decisão **antes** do resultado e depois compara.
- **Não faz:** buscar dado, calcular indicador, testar regra, aconselhar compra ou venda.

## Para parecerem um programa só
- Um iniciador `INICIAR_PREGAO.bat` abre os cinco na ordem Sentinela → Atalaia → Plenário → Provador → Lente e abre a janela do Plenário.
- Visual único (mesmas cores, fontes, passo a passo F1, rodapé de status com os cinco pontos verde/vermelho).
- Código comum em uma biblioteca só (`_COMUM\PREGAO_COMUM`): chamada HTTP local, hash, formatos. Nada duplicado em cinco cópias.
- Cada um continua abrindo sozinho e responde com aviso honesto se outro estiver fechado.
