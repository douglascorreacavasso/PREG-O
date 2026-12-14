# Decisão: um programa ou vários?

> **Atualização de 07/12/2026:** o conjunto passou a se chamar **PREGÃO** e os programas BV_MESA, BV_DADOS, BV_LEITOR, BV_LAB e BV_GUARDA agora são **Plenário, Atalaia, Lente, Provador e Sentinela** (nomes novos, sem repetir nenhum já usado). O doug confirmou **cinco programas**. Veja `DECISAO\DECISOES_DO_DOUG_E_FRONTEIRAS.md` e `DECISAO\FICHAS_DOS_5_PROGRAMAS.md`. O texto abaixo usa os nomes novos; onde ainda aparece "Mesa/Guarda/Laboratório/Leitor/Dados" como papel ou tela, é o nome da função.


*Escrito pelo Claude em 06/12/2026 a pedido do doug. **Recomendação minha; a decisão final é do doug.** Infraestrutura minha, não aprendizado do Nerael.*

## Resposta curta

**Cinco programas pequenos ligados por API local**, mais três que já existem e ficam como estão (Pesquisador, MCR, Ocrota). Do mesmo jeito que o Vendedor Assistente (VA) fala com o Pesquisador e com o Marketing, e o VA tem os especialistas por dentro.

| # | Programa | Papel | Onde fica | Porta (proposta) | Celular (+1000) |
|---|---|---|---|---|---|
| 1 | **Plenário** (Bolsa · Mesa) | a tela principal do doug; roda os papéis de análise, o debate touro × urso e o parecer; guarda carteira de **papel** | `E:\PROJETOS\BOLSA DE VALORES\Plenário\PROGRAMA_V1` | 47950 | 48950 |
| 2 | **Atalaia** (Bolsa · Dados) | coleta e guarda preços, balanços, macro e notícias **com data de chegada, origem e licença** | `...\Atalaia\PROGRAMA_V1` | 47951 | só leitura |
| 3 | **Lente** (Bolsa · Leitor) | multimodal: PDF, imagem de gráfico, tabela escaneada, áudio e vídeo viram dado | `...\Lente\PROGRAMA_V1` | 47952 | upload de foto/áudio |
| 4 | **Provador** (Bolsa · Laboratório) | transforma tese em regra, faz backtest honesto, walk-forward, contador de tentativas, prova ao vivo em papel | `...\Provador\PROGRAMA_V1` | 47953 | só leitura |
| 5 | **Sentinela** (Bolsa · Guarda) | **veto** (risco, imposto, regras), **diário imutável** de decisões e o botão "nada de dinheiro real" | `...\Sentinela\PROGRAMA_V1` | 47954 | alertas |

Pasta-mãe: `E:\PROJETOS\BOLSA DE VALORES` (pedido do doug). Troca de arquivos entre eles: `...\_TROCA\` (parecer, evidência, extrato; sempre com sha256). Relatórios do Claude: `C:\Users\Douglas\Downloads\RELATORIOS_SAIDA_CLAUDE_douglas.cavasso\06DEZ_bolsa_de_valores\`.
*As portas 47950–47954 estão sem uso **que eu saiba** (a busca no E: foi curta); conferir ao criar. Padrão do celular: `_COMUM\CELULAR` (+1000 e PIN).*

## Por que vários e não um só

Usei as razões que já fizeram o VA e o Marketing serem separados e que aparecem nos outros programas do doug:

1. **Ritmo diferente.** DADOS trabalha de madrugada e em segundo plano; MESA é interativa; LAB passa minutos calculando. Um programa só ficaria travando a tela do doug.
2. **Recurso pesado separado.** LEITOR (visão e transcrição de áudio) e LAB (milhares de simulações) são pesados. Cada um pede a vaga em `FORJA\TRAVA_PROCESSO_PESADO.json` e **só um pesado roda por vez** (regra do doug). Em programas separados isso é natural; num só, seria um nó.
3. **Poder diferente.** O GUARDA tem de poder **dizer não** à MESA e guardar o diário **sem que a MESA possa apagar**. Se estivessem no mesmo programa, "não alterar" seria só promessa; em processo e banco separados é regra de verdade.
4. **Reuso.** DADOS e LEITOR servem a outros programas do doug (o Leitor lê PDF, imagem e áudio para qualquer um; o Escriba e o MCR podem usar). O Pesquisador já é assim.
5. **Falha isolada.** Se o Leitor cair, a Mesa continua com os dados que já tem e mostra "sem leitura nova" em vez de travar.
6. **Entrega por partes.** Dá para entregar DADOS + GUARDA + LAB primeiro (a base honesta) e só depois a Mesa, sem esperar um programão.

## Por que NÃO um por papel (13 programas)

Os 13 papéis de análise (números, gráfico, notícias, macro, touro, urso, estrategista, risco…) **ficam dentro da MESA** como especialistas com grafo próprio (`bolsa_<papel>.gep.sqlite`), igual aos 10 especialistas do VA. Eles trabalham juntos no mesmo debate e trocam rascunho o tempo todo; separar em programas só criaria latência e telas demais.

## Opções que comparei

| Opção | Bom | Ruim | Veredito |
|---|---|---|---|
| A. **Um programa só** | simples de abrir; um banco | vira monolito (o VA já é grande); GUARDA não é independente; pesados travam a tela; tudo ou nada na entrega | **não** |
| B. **Cinco programas** (esta) | cada um com ritmo, poder e entrega próprios; reuso | mais portas e mais contratos de mensagem; precisa de um iniciador que abra todos | **recomendada** |
| C. **Treze programas** (um por papel) | isolamento total | latência, telas demais, o doug teria de gerenciar 13 janelas | **não** |
| D. **Dois** (Mesa + Dados) | meio-termo | Laboratório e Guarda ficam dentro da Mesa e perdem independência (o ponto mais importante da pesquisa: prova e veto) | **só como plano B** se o doug achar cinco demais |

**Quando juntar de volta:** se depois da primeira versão dois programas só forem usados sempre juntos e nunca separados, juntar. Hoje não há esse sinal.

## Como se conectam (e por quê)

Mesmo desenho que o VA já usa com o Pesquisador: **chamada HTTP local** `POST http://127.0.0.1:<porta>/api/<programa>` com `{"acao": "...", ...}`, só em 127.0.0.1, e **cada programa continua útil se o outro estiver fechado** (devolve aviso honesto, nunca inventa).

| De → Para | Ação | Por quê |
|---|---|---|
| MESA → DADOS | `dado_pedir` (ativo, período, "como estava em"), `dado_qualidade` | a Mesa nunca busca dado por conta própria: tudo vem com data de chegada |
| DADOS → Pesquisador | `pesquisa_rapida` (notícias, fatos relevantes, páginas) | a leitura da internet é do Pesquisador (regras de robots, taxa, quarentena já existem) |
| MESA → LEITOR | `documento_ler`, `grafico_ler`, `audio_ler` | PDF, print e áudio ficam no programa pesado |
| LEITOR → Ocrota | OCR de PDF escaneado | o Ocrota já existe e é do doug; não recriar |
| LEITOR → DADOS | `dado_gravar` (tabela extraída, com página e confiança) | o que o Leitor extrai vira dado com origem "Leitor" |
| MESA → LAB | `estrategia_testar` (regra escrita pelo Estrategista) | prova é do Laboratório, não da Mesa |
| LAB → MCR | `padrao_procurar` | o MCR é o programa de padrões e mede contra o acaso |
| LAB → DADOS | `dado_pedir` com `como_estava_em` | backtest só vê o que existia |
| MESA e LAB → GUARDA | `veredito_pedir` (parecer ou regra) | veto de risco, imposto e regra; **sem o "ok" do Guarda a Mesa não mostra "aprovado"** |
| MESA → GUARDA | `diario_gravar` | o diário é só de acrescentar (nada se edita, nada se apaga) |
| GUARDA → MESA | `alerta` (limite ultrapassado, fonte caída, regra vencida) | o Guarda vigia; a Mesa mostra |
| todos → grafo GEP | episódios | cada programa tem o seu `bolsa_<x>.gep.sqlite`; a MESA grava o resumo no `bolsa.gep.sqlite` (gerente) |

**Regra de ouro das ligações:** a mensagem leva **evidência** (fonte, data, hash), nunca só uma conclusão. O Árbitro da Mesa descarta afirmação sem fonte.

## Ligações com o que já existe

| Existe | Como entra |
|---|---|
| **Pesquisador** (47910) | única porta de leitura da internet; a Bolsa **dá experiência** a ele (esta pesquisa foi a primeira) |
| **MCR / MCRF** | procura de padrões (P2), sempre com a pergunta "isto passa do acaso?" |
| **Ocrota** | OCR de PDF e imagem |
| **OTA** | só observar e explicar a tela da corretora; nunca clicar em ordem |
| **BIM** (o Jarvis) | pode pedir o painel do dia por voz; sem poder de operar |
| **Escriba** | gera o relatório mensal/IR em documento (P2) |
| **VA e Marketing** | **não** se ligam (assuntos diferentes) |
| **Triângulo** (Supervisor, Vigia, Forja) | o Vigia testa os cinco com atacantes (cenários de dado ruim e de vazamento de futuro) |

## Onde isso vira o Nerael

Cada programa grava o aprendizado no formato GEP; no cérebro eles entram como regiões `regiao:bolsa_*` pelo importador GEP. O que o Nerael ganha com a Bolsa: **raciocínio sob incerteza com prova** (separar acaso de padrão), leitura multimodal de documento/gráfico/áudio e uma região de finanças em português. Isso é o que se mede no Nerael, não a rentabilidade.

## Pendências de decisão para o doug

1. Pode ser **cinco** (recomendado) ou **dois** (plano B)?
2. Os nomes `BV_*` servem, ou prefere nomes próprios (como VA, OTA, MCR)?
3. Quer que o Guarda também mostre aviso quando o **Nerael** estiver "confiante demais" (confiança alta sem prova)? Proponho que sim.
