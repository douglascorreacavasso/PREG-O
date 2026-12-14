# Relatório: experiência dada ao Pesquisador e erros dele corrigidos (06/12/2026)

*Escrito pelo Claude. Isto é trabalho meu de infraestrutura no Pesquisador; não é aprendizado autônomo do Nerael.*

## O que fiz
Usei o Pesquisador V4 (`E:\PROJETOS\Pesquisador\PROGRAMA_V1`) na pesquisa de bolsa de valores, ao mesmo tempo em que eu pesquisava na web. Rodada 1: 12 consultas (`pesquisador_rodada1.json`). Os achados dele entraram em `PESQUISA_PROFUNDA.md` quando conferi a fonte; o que não conferi está marcado.

## 4 falhas que ele mostrou (e correção)
| # | Falha vista na rodada 1 | Correção | Arquivo |
|---|---|---|---|
| 1 | Frase longa devolvia 0 em Hugging Face, GitLab, StackOverflow (e GitHub em 2 consultas): essas fontes exigem todos os termos. "FinGPT financial large language model" = 0, "FinGPT" = 20. | Se uma fonte dá 0 com consulta de 3+ termos, ele tenta de novo uma versão mais curta (registra em `info['relaxada']`). | `PROGRAMA_V1\pq\motor4.py` |
| 2 | Logos e imagens de capa de site (Zenodo, arXiv, GitHub opengraph, bandeira, logotipo de empresa) contados como imagem do assunto. | Filtro `_imagem_decorativa` descarta logo, og:image, githubassets e gravatar. | `motor4.py` |
| 3 | GDELT respondeu "limite de taxa" em 7 de 12 consultas (intervalo de 2 s). | Intervalo próprio de 5,5 s para `api.gdeltproject.org`. | `V3_AMPLIACAO\camada_busca.py` |
| 4 | Páginas genéricas passavam como relevantes ("mercado de ações inteligência artificial" trouxe 8 páginas gerais de IA da Wikipédia; "B3 brasil cotações" trouxe JBS, Meta, PRIO). | Com 4 ou mais termos fortes, o limiar de relevância sobe de 0,5 para 0,75. | `motor4.py` |

Backups: `.antes_relaxar_06dez`, `.antes_filtros_06dez`, `.antes_gdelt_06dez`. Teste novo: `PROGRAMA_V1\testes\teste_correcoes_06dez.py` (15/15). Testes antigos: camada 46/46, rotas 18/18, motor 25/25 (com Python que tem lxml).

## Conferência de ponta a ponta (rodada 3, instância nova na porta 47911, mesmas 6 consultas)
- **Consultas relaxadas funcionaram:** HF, GitLab e StackOverflow voltaram a achar algo ("FinGPT": 3 fontes recuperadas). "trading agents…": programas 8 → 11. "candlestick…": programas 2 → 3 (apareceu um modelo YOLO no Hugging Face que a rodada 1 não tinha).
- **Imagens decorativas e texto genérico saíram (conferido olhando a lista de achados):** nas consultas "B3 brasil…", "mercado de ações IA" e "candlestick…" as imagens de logo/bandeira e as páginas de JBS, Meta e IA geral sumiram. O artigo relevante de candlestick (Zenodo) continua, agora como "referência".
- **GDELT:** ainda pediu calma em 4 das 6 consultas (antes 5 de 6). Melhorou pouco, não resolveu (a instância também já tinha batido no GDELT na rodada anterior, o que pode ter pesado). O ideal seria espaçar mais ou cachear.
- **Preço da correção:** consultas levaram um pouco mais de tempo (mais tentativas): 54,7 s contra 53,9 s, 81,8 s contra 64,4 s (a maior alta foi a "B3 brasil…", que fez 5 tentativas relaxadas).
- **Risco novo que aceito mas deixo anotado:** o limiar 0,75 pode cortar achados válidos de consultas curtas em português. Na amostra de 6 consultas só saiu o que era claramente fora do assunto, mas 6 consultas é pouco. Vale uma bancada com gabarito.

## Erros meus nesta conferência (honesto)
- A rodada 2 (`pesquisador_rodada2_SEM_efeito_instancia_antiga.json`) caiu numa instância antiga do Pesquisador (iniciada às 14:16, código antigo) porque o Windows deixou dois servidores na porta 47910. Por isso "não mudou nada". Não fechei essas instâncias (não eram minhas); refiz numa instância minha na porta 47911 e a encerrei depois.
- Com o Python do próprio Pesquisador (`_NUCLEO_ROBOS\.venv`), `testes_motor.py` dá 15/25 porque falta `lxml`; com um Python que tem lxml dá 25/25. É questão de ambiente, não do código. Meus testes **sobrescreveram** o JSON de resultado antigo (22/11).

## Tarefas para o Pesquisador (o que ficou sem pesquisar)
1. Fundamentus, Trademap, Clear, XP, Rico, Nubank, Warren: o que cada um mostra e quais dados expõem.
2. Profit, Tryd, TradingView, Nelogica: recursos de gráfico e API.
3. Kensho, Holly AI, Interactive Brokers: ferramentas e limites.
4. brapi: preços e limites do plano grátis.
5. CVM: "fatos relevantes" em CSV e texto oficial sobre robôs de investimento.
6. Espaçar as chamadas ao GDELT ou guardar resposta em cache.
7. Bancada com gabarito para medir se o limiar 0,75 corta achado bom.
