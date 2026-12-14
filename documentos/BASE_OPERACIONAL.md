# Base operacional inicial — PREGÃO

Idealização e desenvolvimento: Douglas Corrêa Cavasso, com apoio de IA.

Biblioteca JavaScript CommonJS sem dependências, escolha incremental para funções puras verificáveis. Não substitui motores dos ZIPs, ainda não extraídos. Nenhum serviço HTTP, instalador, coleta real, OCR, modelo de IA, tributação validada ou integração externa está entregue. Somente dados sintéticos no simulador. Não envia ordens.

| Programa | Implementado nesta etapa | Limite |
|---|---|---|
| Atalaia | OHLCV, origem/licença, revisões e consulta temporal conservadora (conhecido E coletado) | memória, sem persistência/feeds |
| Sentinela | drawdown, custo ilustrativo com vigência exclusiva, veto por padrão | não é auditoria independente; sem tributos/diário |
| Provador | média móvel, posição fictícia fracionária, sinal no fechamento e execução na abertura posterior, custo por evento, marcação a mercado | sem liquidação final, split/dividendo, slippage, holdout ou prova prospectiva; só sintético |
| Lente | contrato de evidência com página/confiança e revisão obrigatória | não lê arquivos |
| Plenário | resumo de estudo, status não homologado | não é mesa de agentes |

## Desenvolvimento / Development

Executar com Node.js: `node testes/core.test.cjs` (ferramenta de desenvolvimento, não instalador de usuário). Os testes são determinísticos e usam dados inventados. The initial pure functions are educational simulation only; no live orders or production approval. Run the same command to reproduce the checks.

Resultado nesta rodada:

```json
{
  "cycles": 100000,
  "checks": 300023,
  "fixed": 23,
  "random_checks": 300000,
  "failures": 0,
  "seed": 20261213,
  "scope": "funções puras; dados sintéticos; sem serviços, navegador ou dinheiro real"
}
```

Execução via JavaScript V8 das funções e do harness publicados; Node CLI, navegador, cinco processos, persistência, performance e multiplataforma NÃO TESTADOS. Próximos gates: inventário interno/licenças dos ZIPs, SQLite, integração Pesquisador e contrato de disponibilidade histórica, Sentinela independente, diário com hash, holdout e custos tributários versionados, UI real e instaladores. Preservar arquitetura original e protótipo.

## Evolução 2 — persistência e correção temporal (13/12/2026)

- Corrigido defeito: a versão revisada no fim do backtest podia mudar retroativamente preços de execução e patrimônio. Agora a série sintética exige versão contemporânea ao fechamento; rejeita lacunas. Não representa cotação observada na abertura real; execução continua em replay sintético, sem tributo ou slippage. Custos exigidos apenas quando há operação fictícia; proteção de faixa numérica.
- Atalaia: adaptador SQLite com chave composta, transações, idempotência, consulta temporal. Sentinela: diário append-only via API, transações, SHA-256 e checkpoint verificável, triggers contra UPDATE/DELETE. Usar arquivos de banco separados. Não é imutabilidade contra administrador do banco; checkpoint deve ser guardado fora do banco. Relógio regressivo recusa append. Verificação completa por append tem custo linear; ainda sem escala homologada.
- Node 22.13+ com node:sqlite é requisito de desenvolvimento do adaptador; ainda sem runtime empacotado. Teste de integração em disco criado, NÃO executado nesta rodada. Sem cinco serviços independentes, integração externa ou extração dos ZIPs.
- Resultados efetivos: regressão anterior 300023 verificações; nova bateria 100000 ciclos e 200009 verificações; zero falhas. Novo teste exercita cadeia com hash de teste NÃO criptográfico, não prova SHA-256 nem persistência. Reproduzir: node testes/core.test.cjs; node testes/journal.test.cjs; node testes/storage.test.cjs (este último ainda pendente de execução).

## Evolução 3 — serviços locais (13/12/2026)

Implementados pontos de entrada independentes para Plenário 47950, Atalaia 47951, Lente 47952, Provador 47953, Sentinela 47954. Contrato /v1, health autenticado, loopback IPv4, token compartilhado de 32 bytes hex, validação de Host/Origin, limites de corpo/resposta, timeout, sem CORS ou rotas de execução real. Token compartilhado não é autorização por papel; não expor na rede nem a processos não confiáveis. Lente aceita evidência textual, não OCR; Provador consome todas as revisões da Atalaia (não só snapshot) e custos ilustrativos da Sentinela, exige veto negativo; Plenário coordena estudo, sem agentes nem UI conectada. Diário disponível separadamente; estudo ainda não é gravado automaticamente. Limite de consulta 2000 registros aplicado após leitura; não é proteção completa contra bancos enormes. Não há instalador, launcher, coleta real nem homologação. 

Desenvolvimento: Node >=22.13, configurar PREGAO_TOKEN (64 hex aleatórios, não publicar) e PREGAO_DATA_DIR (diretório privado), executar em cinco terminais `node src/server.cjs sentinela`, `node src/server.cjs atalaia`, `node src/server.cjs plenario`, `node src/server.cjs provador`, `node src/server.cjs lente`. A mesma configuração deve ser usada em todos. Não executar em ambiente de produção.

Resultados: 100000 ciclos de roteamento puro, 200005 verificações, mais 500032 verificações de regressão. Sem falhas no escopo executado em V8; sockets, SQLite e processos não executados nesta rodada. Testes reproduzíveis: node testes/routes.test.cjs; node testes/http.test.cjs (integração ainda NÃO TESTADA). Próximo gate: execução real Node/SQLite e teste multiprocesso, UI e autenticação por papel.

## Evolução 4 — iniciador, integração contínua e limites (13/12/2026)

- Iniciador central em src/supervisor.cjs: cinco processos via fork, ordem original, token aleatório de sessão em memória/ambiente dos filhos, verificação autenticada de prontidão, monitoramento de health e encerramento coordenado quando um serviço cai. Não há reinício automático ilimitado nem UI conectada. Scripts INICIAR_PREGAO.bat e iniciar_pregao.sh são para desenvolvimento, não instaladores; exigem Node >=22.13.
- Corrigida validação do cabeçalho Bearer antes de timingSafeEqual (evita erro por byte length divergente); recusa antecipada de Content-Length excessivo. Limite SQL de 2001 para detectar consulta acima de 2000 sem materializar todo o histórico; ainda não limita custo de varredura do banco.
- Adicionada bancada real multiprocesso e workflow de CI Windows/Linux/macOS (Node 22.16.0) com os testes puros, SQLite, HTTP e cinco processos. A execução real depende do runner; não declarar aprovação sem evidência. O teste de autorização em V8 usa comparador simulado e testa apenas rejeição antes da comparação criptográfica.
- Execução verificada nesta rodada: 700037 verificações de regressão (300.000 ciclos), 100000 entradas Bearer malformadas rejeitadas, 4 módulos compilados sintaticamente. Zero falhas nesses escopos. O clone local foi impedido por DNS; integração real não executada localmente. Consultar Actions no commit para resultado independente.
- Uso de desenvolvimento: npm start (ou scripts), npm test, npm run test:integration. Diretório padrão ~/.pregao/data, pode ser alterado por PREGAO_DATA_DIR. Preservar bancos e arquivos originais. Sem ordens reais, tributação validada, instaladores ou homologação.

## Evolução 5 — painel operacional local (13/12/2026)

Evidência da versão anterior d891c7c: GitHub Actions run 49153640608 concluído com sucesso em Windows, Ubuntu e macOS (npm test e npm run test:integration). Logs Linux confirmam SQLite, HTTP, cinco PIDs e encerramento após perda de Sentinela. Isto homologa somente as bancadas executadas daquele commit, não o produto inteiro.

Novo painel experimental em UI/ servido pelo Plenário. O iniciador exibe um link privado local com token separado da API, no fragmento; JS o retira da barra de endereço, mantém em memória e não o grava. Não compartilhar o link nem logs do terminal. O servidor aceita a rota demo somente com Origin local exato e token próprio; não libera API interna para navegador. Assets estáticos não contêm segredo; política CSP restritiva. O painel carrega 60 barras inventadas e executa estudo por Atalaia/Plenário/Provador/Sentinela, exibindo patrimônio, retorno, drawdown, custos, curva, operações e veto. A Lente continua separada. Protótipo original preservado. Sem dados reais, impostos, recomendação ou ordens.

Escolha temporária: painel de desenvolvimento em navegador local, NÃO desktop final, instalador ou versão pública. O usuário pode executar npm start e abrir o link impresso. Atualizar a página exige reabrir o link original. Não expor porta na rede. Testes de UI HTTP adicionados ao multiprocesso; teste visual de navegador e integração do novo commit ainda pendentes até confirmação. Sem login persistente, sem funções de carteira real.

Teste puro nesta rodada: 100.000 ciclos de configuração válida/inválida, 200002 verificações sem falhas, 5 scripts compilados sintaticamente. Fluxo demo com dependências em memória. Não equivale a teste HTTP/visual.

## Evolução 6 — indicadores e comparação (13/12/2026)

Provador: SMA, RSI 14 (suavização de Wilder, constante=50), média/volatilidade amostral por barra, referência de manter posição fictícia desde a primeira abertura elegível, mesmo custo de entrada, marcação a mercado e sem tributos. A referência usa o mesmo histórico contemporâneo da estratégia e não é Ibovespa/CDI. A comparação é descritiva, não valida estratégia. Reamostragem IID dos retornos patrimoniais sintéticos (500 trajetórias, 20 barras, semente fixa), quantis e fração de trajetórias negativas; não é projeção nem probabilidade real. Séries em UI/ exibem resumo de indicadores, referência e cenários. Não há seleção automática da melhor estratégia, holdout ou prova prospectiva. As funções puras ficam no módulo analytics.cjs; integração da Sentinela permanece com veto negativo.

Resultados V8: 100000 ciclos de indicadores, 300008 verificações novas, 700037 verificações de regressão; nenhuma falha. Testes de rede e UI visual da versão nova ainda dependem de CI. A execução anterior 49154144654 ainda constava na fila na primeira consulta desta rodada. Preservados protótipo, origens e cinco serviços. Próximos gates: teste fora da amostra, registro de tentativas, Lente/Pesquisador e interface desktop.

## Evolução 7 — walk-forward e diário (13/12/2026)

CI das versões 0.0.5 (49154144654) e 0.0.6 (49154327672) concluído com sucesso, conforme consulta ao GitHub. Nova validação temporal experimental: três janelas de teste consecutivas, treino expansivo, candidatos fixos 3/5/9/14, início comum no treino, seleção pelo retorno de treino com desempate pelo menor período, capital reiniciado em cada janela. Execução simulada só dentro da janela de avaliação, com aquecimento anterior. Manifesto registrado na Sentinela antes da avaliação, 12 resultados de treino e 3 de teste registrados juntos depois, referência por sequência e hash; interrupção tenta registrar observação. Tentativas interrompidas antes do resultado não têm métricas parciais. Não é holdout final intocado, prova prospectiva, significância estatística ou aprovação. A mesma fixture pode ser estudada repetidamente; não há bloqueio de reutilização. Não há assinatura independente da origem nem tributação. Interface permite ativar/desativar walk-forward, exibe janelas e identificadores do diário. 

Testes V8: 100000 ciclos de plano (1953 tamanhos distintos repetidos), 200009 verificações novas incluindo dois walk-forwards completos e teste de alteração do futuro; 1000045 regressões, zero falhas. Teste multiprocesso expandido, nova CI e renderização visual pendentes. Preservados arquivos anteriores. Próximo gate: holdout independente, manifesto de dados por hash, limite de tentativas persistente e análise dos materiais de origem.

## Evolução 8 — rastreabilidade e sensibilidade (13/12/2026)

A CI da versão 0.0.7, run 49158464325, confirmou sucesso das bancadas npm test e test:integration em Windows, Ubuntu e macOS. Novo protocolo walk_forward_v2: SHA-256 de todas as revisões canônicas do recorte, independente da ordem de leitura, identidade de estudo separada (configuração, custos, candidatos e fatores). Hash identifica conteúdo, não certifica origem. A Sentinela conta manifestos anteriores em transação SQLite, por conjunto e por série; mostra reutilização e avaliações previamente planejadas, inclusive manifestos interrompidos. Contagem começa nesta versão: não inclui legados v1 nem estudos comuns; não impede reutilização e não é contagem global de todas as pesquisas. Sensibilidade: 6 avaliações adicionais de custos relativos ±20% (2 por janela, período escolhido no treino congelado); 15 base + 6 sensibilidade. Registra resultados no diário e exibe na interface. Não confundir com variação de preço, teste de parâmetro ±20%, holdout intocado, significância estatística ou prova prospectiva. Veto permanece negativo; sem dados reais ou tributos.

Verificações nesta rodada: 200015 novas e 200009 de regressão walk-forward, zero falhas em V8. Os 100.000 ciclos repetem duas configurações de contagem; identidade exercitada com hash de teste e sensibilidade em um conjunto sintético. SHA-256 real, contagem SQLite e repetição HTTP cobertos por testes Node acrescentados, pendentes de CI. Sem teste visual nem instalador. Preservados materiais originais e protótipo.

## Evolução 9 — acervo original e candles (13/12/2026)

CI 0.0.8, execução 49159658182, retornou sucesso. Inventário dos 43 ZIPs (38 blobs distintos) em PESQUISA/INVENTARIO_ORIGENS.json. Sete ZIPs abertos diretamente pelo conector e diretórios centrais inspecionados; README, licenças e trechos de código legíveis revisados. Não foram executados scripts, extraídos arquivos em disco ou avaliadas células dos notebooks. MIT identificada no Financas-master; texto GPL v3 no SINACOR-PARSER; cinco sem arquivo de licença no diretório. Ausência não concede permissão. Sem copiar código de terceiros nem retirar materiais. Revisão de licenças ainda não concluída.

Correção baseada na análise do acervo: Financas-master agrega OHLC do fechamento; novo src/candles.cjs usa abertura da primeira barra, máxima das máximas, mínima das mínimas, fechamento da última e soma do volume, por semana UTC de segunda-feira. Usa barras sintéticas contemporâneas do simulador, mostra resumo na interface; não é calendário B3. Scanner de ZIP clássico em src/archive-inventory.cjs, somente inventário central sem extração; detecta caminhos suspeitos, links, duplicidades, expansão e candidatos de licença. Não valida CRC, conteúdo comprimido ou malware; não autoriza execução. ZIP64/multidisco recusados. Comando npm run inventory:origins, CI Linux salva relatório em artefato; inventário completo do conteúdo central em CI ainda pendente.

Testes executados em V8: 100000 ciclos de entradas sintéticas (duas famílias de nomes), 200008 verificações novas e 300023 regressões; zero falhas. Scanner também exercitado nos sete ZIPs reais durante a revisão. Nova integração e interface visual pendentes. Próximos gates: ler relatório completo, rever licenças e dependências, integrar adaptadores autorizados; não executar acervo automaticamente.

## Evolução 10 — gráficos operacionais (13/12/2026)

CI 0.0.9 (run 49161469861) concluída com sucesso em Windows/Linux/macOS. Artefato inventory-origins (16695883290) baixado e lido: 43 arquivos, 38 hashes SHA-256 distintos, 1887 entradas de diretório central (inclui diretórios e cópias), zero erros reportados pelo scanner; 14 ZIPs com candidatos de licença, 29 sem candidato. Isso não é inspeção de conteúdo, segurança ou autorização de reutilização. Priorizar revisão das licenças e dependências de analise-de-ativos-b3, dfp_analyser, investimentosbolsa e price-checker; não executar acervo automaticamente.

Novo gráfico SVG local sem dependências, barras originais e agregação semanal, volumes, inspeção de OHLCV e ajuda contextual. Pivôs clássicos P=(H+L+C)/3, R1/S1=2P-L/H, R2/S2=P±(H-L), usando exclusivamente a barra anterior; ATR 14 (Wilder, primeira amplitude high-low), disponível após aquecimento. Séries do simulador, não do navegador; dados inventados. Não é suporte/resistência validado nem sinal de compra/venda. Semanas UTC podem ser parciais. Visual não homologado; teste de geometria não equivale a navegador.

Nesta rodada 100000 ciclos geométricos sintéticos, 200007 novas verificações e 300023 regressões do núcleo, zero falhas. Teste multiprocesso ampliado para dados de gráfico e asset; CI atual pendente. Preservados os cinco motores, protótipo e acervo. 

## Evolução 11 — carteira sintética multiativos (13/12/2026)

CI 0.0.10 concluída com sucesso (run 49173142675). Novo módulo Sentinela de carteira estática com 2–5 ativos na API; interface opcional de 3 ativos fictícios, pesos manuais totalizando 100%. Atalaia fornece revisões, Sentinela valida mesma fonte/recorte e timestamps de abertura e fechamento idênticos; rejeita séries desalinhadas ou reais. Compra fictícia na primeira abertura, custos ilustrativos de entrada, quantidades fixas, marcação a mercado e sem imposto ou rebalanceamento. Correlação Pearson de retornos fechamento-a-fechamento, indefinida para série constante; HHI, peso máximo, posições efetivas; choques simultâneos -10/-20/-30% e isolados -20% sobre posições finais, sem probabilidade. As três séries demo são derivadas de uma mesma base, não evidência de diversificação real. Não há recomendação, otimização de carteira nem ordem financeira. Plenário coordena e exibe; veto negativo da Sentinela.

Testes V8: 100000 ciclos novos de pesos/correlação, 200011 verificações; 500028 regressões de núcleo e rotas; 700039 total, zero falhas. Teste multiprocesso atualizado para carteira, CI nova e teste visual ainda pendentes. Sem homologação financeira, integradores externos ou instaladores. Nenhum arquivo original removido.

## Evolução 12 — rebalanceamento e mapa de correlação (14/12/2026)

CI 0.0.11 run 49192696970 concluída com sucesso. Carteira estática preservada; opção de comparar rebalanceamento a cada 5, 10 ou 20 barras, nas aberturas sintéticas, pesos-alvo fixos. Solução por bisseção do patrimônio líquido após custos proporcionais de compras e vendas, sem aporte externo. Gráfico comparativo e registro de eventos na interface; matriz com cores e números, correlação indefinida separada. Não é recomendação, não inclui tributos, lotes, liquidez, slippage ou calendário oficial. Testes em V8: 300006 novas verificações e 200011 de regressão, zero falhas. Nova CI multiprocesso pendente; renderização visual não testada. Preservados acervo e protótipo.

## Evolução 13 — análise fundamentalista e Lente (14/12/2026)

CI 0.0.12 run 49202746193 concluída com sucesso. Novo formato de texto didático PREGAO-BALANCO-V1, moeda BRL em unidades e escopo consolidado; Lente valida campos e rastreia linha/documento, Atalaia persiste documento bruto por SHA-256 em tabela adicional SQLite e verifica hash na leitura, Plenário compara 2–5 empresas com período igual e coleta anterior ao corte, Sentinela mantém veto. Interface opcional com três empresas inventadas, seis razões e dívida líquida calculada no motor, evidências expansíveis. Balanço confere ativo = passivo + PL, limites circulantes e dívida; dados ausentes NA não viram zero. ROE usa PL médio inicial/final positivo, EBITDA e lucro do período, sem anualização. Não há OCR/PDF real, DFP oficial, auditoria humana, ranking ou recomendação. Identidade de conteúdo não certifica autenticidade. Tabela nova sem apagar dados anteriores.

V8: 100000 ciclos e 200010 verificações sem falhas; quatro scripts compilados sintaticamente. Teste multiprocesso ampliado para percurso da Lente/Atalaia e comparação. Nova CI, persistência real e renderização visual pendentes. Próximos gates: adaptador documental autorizado, revisão de evidências, modo aula, desktop e instaladores.

## Evolução 14 — histórico de balanços e republicações (14/12/2026)

CI 0.0.13 run 49203292434 concluída com sucesso. Histórico anual sintético por empresa e fonte, consulta SQLite por corte de coleta, verificação do SHA-256 na leitura, seleção da publicação mais recente disponível no corte (desempate por coleta), rejeição de versões distintas simultâneas, preservação do original. Somente exercício civil completo; crescimento entre anos consecutivos, margem e ROE em diferenças absolutas, crescimento indisponível com base não positiva ou valor atual negativo. UI exibe receitas, lucros, crescimento, margem e número de versões, origem por tooltip. Fixtures 2024 e 2025, futuras republicações testadas em memória. Sem OCR/PDF real, CVM/DFP, auditoria humana, ranking ou recomendações. A consulta limita retorno a 2000 registros mas pode varrer tabela; nenhuma migração destrutiva.

V8: 200010 novas verificações e 200010 regressões do fundamentalista; zero falhas. Quatro scripts compilados sintaticamente. Testes Node de SQLite/reabertura e multiprocesso ampliados, CI nova e visual pendentes. Preservados acervo, protótipo e motores anteriores.

## Evolução 15 — leitura local de PDF digital (14/12/2026)

CI 0.0.14 run 49210409577 retornou sucesso. Lente ganhou um adaptador local de linha de comando usando Poppler (pdfinfo/pdftotext disponíveis no PATH). Executar `npm run lente:pdf -- "caminho/arquivo.pdf"` ou `node src/lente-pdf.cjs "caminho/arquivo.pdf"`. A saída JSON contém hash SHA-256 dos bytes efetivamente lidos, páginas numeradas, texto de layout aproximado e sinalização sem texto extraível. Não converte valores financeiros automaticamente nem envia documentos à rede. Documentos originais não modificados. Limites: 10 MiB, 30 páginas, 1 MiB por saída de subprocesso, 15 segundos por subprocesso, rejeição de PDF criptografado ou inválido; chamada sem shell e cópia temporária removida ao final. Não é sandbox: usar Poppler atualizado e somente documentos confiáveis. JSON pode conter informação privada, guardar localmente. O adaptador não integra ainda a interface, SQLite, trava pesada compartilhada ou OCR/Ocrota; páginas vazias não provam que sejam digitalizações. Revisão humana e licença/origem permanecem necessárias.

Teste local real Linux/Node/Poppler: 12 asserções passaram sobre PDF de teste genuíno de 3 páginas (duas textuais e uma vazia), hash, repetição, arquivo inválido e diretório. Sem alegação de 100 mil testes nem de leitura de balanço corporativo real. Adicionado teste CI Linux com Poppler do repositório do sistema, ainda pendente para este commit. Windows/macOS dependem de instalação opcional do Poppler e não foram testados para o adaptador. Sem instalador definitivo. Mantidas rotas, cinco motores e dados anteriores.

## Evolução 16 — leitor PDF na interface (14/12/2026)

CI 0.0.15 (49214616925) confirmou sucesso dos testes comuns em Windows/Linux/macOS e teste Poppler em Linux (PDF específico ignorado nos outros SOs). Nova interface de seleção de arquivo, páginas numeradas, hash e texto não revisado; botão limpar e interrupção da espera do navegador. Fluxo binário autenticado Plenário → Lente em loopback, sem caminho ou URL arbitrária, conteúdo PDF obrigatório, máximo 10 MiB, sessão separada, uma leitura simultânea por serviço, limite de resposta e tempo, extração assíncrona via subprocessos Poppler; CLI síncrona preservada. Limpar a interface não cancela necessariamente subprocesso já iniciado. Sem armazenamento definitivo de PDF/texto, sem importação automática para o motor sintético, sem OCR e sem sandbox. Usar arquivos confiáveis e Poppler atualizado. Teste HTTP real preparado para CI Linux com autenticação, hash, páginas, tipo de conteúdo, tamanho, recuperação e saúde; cinco scripts passaram compilação sintática em V8, nova CI e teste visual pendentes. Não há trava pesada global compartilhada com outros programas.

## Evolução 17 — candidatos tabulares de PDF (14/12/2026)

CI 0.0.16 (49229457222) concluída com sucesso; teste PDF/HTTP em Linux. Lente agora identifica linhas de layout com rótulo textual e colunas numéricas separadas por espaços múltiplos ou tabulação, preserva texto, página, linha e posição (caracteres no texto extraído). Números interpretados como strings decimais exatas nas convenções PT-BR/EN-US, negativos e parênteses, porcentagem sem conversão de escala, marcadores de ausência sem virar zero, ambiguidades explícitas. Não identifica contas, moeda, unidade, escala, período, cabeçalho, OCR ou tabela comprovada. Limites: 100 linhas por página, 300 por documento, linha até 512 caracteres, 12 colunas; sinalização de truncamento para limites de linhas/tamanho. Plenário verifica novamente candidatos e SHA-256 dos bytes enviados, exibe resultados com revisão obrigatória. Texto e candidatos não persistidos nem enviados ao motor financeiro. Nenhum dado real convertido em dado sintético.

V8: 100000 ciclos de normalização de números sintéticos, 200012 verificações sem falhas; quatro scripts adicionais compilados. Teste HTTP Poppler ampliado com PDF genuíno de fixture e colunas posicionadas; CI nova e renderização visual pendentes. Preservados os motores e originais. Próximo passo: revisão manual estruturada de células, origem e unidades explícitas, OCR autorizado.

## Evolução 18 — revisão manual de evidências PDF (14/12/2026)

CI 0.0.17 (49273894187) concluída com sucesso. Nova bancada local de revisão por página/linha/coluna: escolha explícita PT-BR/EN-US, correção decimal exata, manutenção de ausência ou rejeição; justificativa obrigatória para correção, ausência e rejeição. Valores numéricos exigem conta, período, unidade, moeda e escala declarados; escala não é aplicada; percentuais não usam escala/moeda. Original preservado, contagem de pendências, desfazer, JSON para copiar manualmente e guardar localmente. Não há assinatura de revisor, auditoria contábil, persistência automática, reimportação, OCR ou aprovação; revisão de usuário continua não homologada e não altera dados sintéticos. Contexto de moeda UI limitado a BRL/USD/EUR/NA. Abrir outro documento ou limpar perde decisões não exportadas. Exportação contém dados privados: guardar com cuidado.

V8: 100000 ciclos sintéticos de correções, 200012 verificações, zero falhas. Quatro scripts compilados sintaticamente; teste multiprocesso cobre entrega do novo asset e formulário, nova CI e interação visual ainda pendentes. Nenhum arquivo original removido.

## Evolução 19 — salvar e recuperar revisões PDF (14/12/2026)

CI 0.0.18 (49276748522) concluída com sucesso. Revisões agora podem ser baixadas como JSON local via navegador e recuperadas após reabrir o mesmo PDF. Recuperação exige SHA-256 igual, mesmas células e evidências originais, sem duplicidades, mesmos metadados e contagens; decisões reconstruídas pelas regras existentes em estado separado, substituição somente após validação completa e confirmação. Limite de importação 12 MiB. Corrigido vazamento de referências mutáveis no snapshot; confirmação antes de limpar/abrir outro PDF com decisões. Não há autosave, banco permanente de revisões, assinatura/autenticidade criptográfica de decisões, OCR ou homologação. O arquivo JSON contém dados privados e não deve ser publicado. A confirmação do download é do navegador; o programa não verifica se usuário gravou o arquivo. Nenhum arquivo original removido.

V8: 100000 ciclos novos, 200011 verificações de restauração; 100000 ciclos de regressão, 200012 verificações; total 400023, zero falhas. Script de UI compilado; CI nova e interação de download/importação em navegador ainda pendentes.

## Evolução 20 — biblioteca local de revisões (14/12/2026)

CI 0.0.19 (49281444102) concluída com sucesso. Biblioteca IndexedDB no perfil do navegador e origem local do Plenário; salvar explicitamente após confirmação, nome da revisão, versões independentes, listagem, recuperação vinculada ao mesmo PDF e verificação integral via restore, exclusão individual confirmada. Transações de metadados e conteúdo atômicas, limite de 10 versões por PDF, 100 no total, 64 MiB de JSON e 12 MiB por versão; sem descarte automático. Sem armazenamento de PDF integral, criptografia adicional ou autosave; cópias JSON continuam disponíveis e são necessárias para backup. Limpeza de dados do navegador, mudança de perfil/origem ou indisponibilidade de IndexedDB podem impedir recuperação. Não é o SQLite do Atalaia e não alimenta simulações. Testes V8: 4 verificações de capacidade e cinco compilações sintáticas. Novo teste Chromium real de IndexedDB preparado para CI Linux, execução ainda pendente. Sem validação visual completa.

## Evolução 21 — OCR de página com OCROTA (14/12/2026)

Consultado o repositório OCROTA no commit 3199d908faea114f4d661224f3417d84523038f3: o módulo ocr_camadas.py disponibiliza recognize(image, lang, psm), que usa Tesseract local e retorna texto, confiança e caixa de cada palavra. Novo adaptador CLI da Lente usa essa função existente, sem executar o pipeline 3D nem inventar profundidade. Execução: `python src/lente_ocrota.py "arquivo.pdf" --page 1 --ocrota-dir "caminho/OCROTA" --lang por+eng`. Requisitos: Python 3.10–3.12, NumPy, Pillow, Poppler (pdfinfo/pdftoppm), Tesseract e idiomas correspondentes. Checkout do OCROTA no commit indicado; conferência do Git blob do módulo antes de executá-lo. Em Windows com checkout CRLF, use arquivo original LF (git -c core.autocrlf=false clone ...). Não copia código externo para o PREGÃO. Rasterização explícita de uma página, até 2200 px por lado, PDF até 10 MiB e 30 páginas, rejeição de criptografia, temporários removidos. Resultado JSON com SHA-256 do PDF, página, dimensões, caixas em pixels da rasterização, confiança do motor (não probabilidade calibrada), revisão obrigatória. Não integra automaticamente células/contas nem OCR à UI, não usa trava global FORJA, não é sandbox; somente PDFs confiáveis e componentes locais atualizados. CI Linux preparada para OCR real sobre PDF sintético de imagem e testes de contrato. CI 0.0.20 ainda em fila na consulta; não afirmar aprovação. Nenhum arquivo original removido.

## Evolução 22 — OCR pela interface (14/12/2026)

CI 0.0.21 (49291907458) concluída com sucesso nos três SOs; OCR real e IndexedDB testados no Linux. CI 0.0.20 (49289697913) falhou por timeout de Chromium, macOS cancelado; o teste Chromium passou na execução seguinte, causa da instabilidade não determinada. Nova rota binária autenticada Plenário → Lente para OCR da página selecionada, idioma explícito, sem aceitar caminhos do navegador. Configurar PREGAO_OCROTA_DIR e opcionalmente PREGAO_PYTHON antes de iniciar o supervisor, com o OCROTA fixado e dependências da evolução 21. Mantém arquivo selecionado em memória na sessão; valida SHA-256, página, idioma, versão, caixas e confiança, mostra palavras e coordenadas separadamente; não mescla OCR a tabelas ou revisões digitais. Uma leitura por vez no serviço; interrupção da espera não garante cancelamento do subprocesso. Limites anteriores de PDF preservados, tempo de subprocesso limitado. Sem imagem original sobreposta, OCR automático de todas as páginas, trava FORJA, instalador ou sandbox. V8: 100000 ciclos sintéticos de contrato, 200006 verificações sem falhas; quatro scripts compilados. Teste HTTP real com PDF imagem adicionado à CI Linux; nova CI e interação visual ainda pendentes.

## Evolução 23 — conferência visual OCR (14/12/2026)

Primeira evolução no repositório especializado PREG-O após migração. O adaptador OCROTA pode retornar opcionalmente uma prévia JPEG (qualidade 85, máximo 2 MiB) da mesma rasterização usada no reconhecimento. CLI sem --preview mantém o formato anterior. A rota HTTP solicita a prévia e verifica tamanho, base64 canônico, assinatura JPEG e SHA-256 nas duas pontas. Canvas do Plenário confere dimensões decodificadas, desenha caixas nas coordenadas nativas, permite mostrar/ocultar caixas, escolher limiar de confiança 50/70/90, selecionar palavra e alternar ajuste à largura/pixels originais. Verde/laranja sinalizam confiança heurística; azul destaca palavra selecionada, não aprovação. A prévia é JPEG com perdas, não substitui original; nenhuma alteração automática dos valores ou tabelas. Cache limitado às quatro últimas prévias, evidências textuais das demais páginas mantidas; limpar PDF limpa o cache. Sem envio externo, sem persistência das imagens, sem reconstrução de tabelas digitalizadas.

Verificação efetivamente realizada: quatro scripts JS compilados sintaticamente. Teste HTTP real ampliado de 10 para 15 asserções (inclui hash e rejeição de prévia adulterada), ainda não confirmado para esta versão. CI da migração consultada: queued/pendente. Não houve teste visual em navegador nem nova homologação Windows/macOS. Código publicado em f00447adcd5c79961ccb3a54a90f9f7988f0707d. Instaladores e integração automática com agregador continuam pendentes.

## Evolução 24 — linhas tabulares OCR e estabilidade da bancada (14/12/2026)

O novo módulo src/ocr-tables.cjs agrupa palavras por sobreposição vertical e distância de centros, com âncora fixa; ordena horizontalmente e procura prefixo textual e sufixo numérico separado por lacunas. Recusa caixas sobrepostas, cabeçalhos exclusivamente numéricos e prefixos com números isolados. Preserva texto original, alternativas PT-BR/EN-US, ausência, ambiguidades, índices das palavras, caixas em pixels e confiança. Limites: 100 linhas, 12 células por linha; sinaliza truncamento. Lente calcula as candidatas e Plenário reconfirma a reconstrução. Interface apresenta linhas/células e botão Localizar que destaca a palavra na prévia. Não reconhece cabeçalhos de exercício, moeda, conta contábil ou escala, não une sinais/números fragmentados, não garante alinhamento global de colunas e não alimenta automaticamente estudos ou revisões digitais. Pode confundir texto corrido com tabela. Revisão humana obrigatória.

Falha CI da migração 49329568625: Windows/macOS passaram; Linux passou os testes operacionais e 11 asserções IndexedDB, mas falhou com ENOTEMPTY na limpeza do perfil Chromium. Correção: grupo de subprocessos isolado no Linux, SIGTERM seguido de SIGKILL para o grupo, remoção assíncrona com novas tentativas e captura de diagnóstico. Não ocultar falhas de limpeza. Correção ainda precisa de execução CI. Testes realizados em V8: 100000 ciclos sintéticos de geometria, 200011 verificações (11 fixas), zero falhas; quatro scripts adicionais compilados. Teste HTTP ampliado para 18 asserções, ainda não executado nesta rodada. Não equivale a medir acurácia OCR real; homologação visual, nova CI e instaladores pendentes. Commit operacional 508edce65ba07ed6ee4898d172f6fe1a251c5d6e.

## Evolução 25 — alinhamento conservador de colunas OCR (14/12/2026)

Novo módulo src/ocr-columns.cjs: agrupa bordas direitas por tolerância derivada da altura mediana dos caracteres (3–20 pixels), com âncora fixa, suporte mínimo de duas linhas distintas e rejeição de grupos com duplicidade numa linha ou fronteiras ambíguas. Máximo de 12 colunas; excesso invalida as associações. A célula ausente não desloca as restantes; valores isolados permanecem sem associação, não são preenchidos com zero. Preserva caixas, texto, confiança e interpretação numérica da evolução anterior. Interface exibe identificador de coluna candidata e total de células sem associação. Não separa automaticamente tabelas diferentes na mesma página, não reconhece exercício, conta, unidade ou moeda e não alimenta simulações. Alinhamento à esquerda/centralizado pode ficar sem associação; revisão humana obrigatória.

Teste V8 executado: 100000 ciclos novos, 200009 verificações; regressão de linhas OCR com 100000 ciclos, 200011 verificações. Total 400020 verificações sintéticas, zero falhas; script UI compilado sintaticamente. CI da versão 0.0.23 (49331024551) passou Windows/Linux, macOS cancelado; CI 0.0.24 e 0.0.25: 49332918256 queued/pendente; 49334823741 queued/pendente. Não é homologação visual nem teste de acurácia em balanços reais. Commit operacional d52a489c8268984c1b8fb8d0f4a35152c9d7f1ca.

## Evolução 26 — cabeçalhos anuais candidatos (14/12/2026)

Novo módulo src/ocr-year-headers.cjs: procura linha exclusiva de anos explícitos (1900–2099), acima da primeira linha tabular candidata, com confiança mínima 70, proximidade vertical e alinhamento único da borda direita com cada coluna. Exige dois ou mais anos distintos e correspondência completa. Rejeita cabeçalhos concorrentes, datas completas, anos duplicados, baixa confiança e desalinhamento. Preserva índices, caixas e confiança. Interface apresenta ano candidato por célula, sem alterar o valor original. Associação é hipótese geométrica da página inteira: não comprova exercício contábil, não distingue tabelas distintas, não resolve cabeçalhos centralizados ou mistos, nem alimenta simulações. Não usar como período validado.

Verificação V8 realizada: 100000 ciclos de cabeçalhos sintéticos, 200010 verificações; regressão de linhas OCR, 100000 ciclos e 200011 verificações; total 400021, zero falhas. Script UI compilado sintaticamente. CI v0.0.25 (49334823741) concluída com sucesso; nova CI 49338504658 queued/pendente. Não houve medição de acurácia em demonstrativos reais nem homologação visual da nova interface. Commit operacional fb976fd45507fdb0ebb9ea7e89d9c4fc24c8cdb1.
