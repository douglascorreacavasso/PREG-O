# Decisões do doug (06/12, noite) e fronteiras entre os 5 programas

*Escrito pelo Claude. Infraestrutura minha. Palavras do doug copiadas da mensagem dele.*

## O que o doug decidiu
1. **Cinco programas**: "Se você levantou que o mínimo esperado são 5, faça 5 programas, para deixar ele bem mastigadinho, porque cada um seria um especialista. Só cuidado com a redundância… Junta tudo para dar a impressão que é um programa só, mas são 5 programas separados, com suas próprias tasks, formas de processamento, regras e diretrizes."
2. **Nome**: "tanto faz por hora. Faz um nome mais adequado, desde que não repita com nenhum nome que a gente já tenha."
3. **Confiança do Nerael**: "acho que não [aviso do Guarda]. Faz uma marcação, uma pulsação com alguma coisa escrita, 'confiante demais' ou 'confiante', uma coisa visual só." Entra como adendo para uma conversa com o Nerael.

## Nomes novos (conferidos contra o documento de domingo, a memória e as pastas de E:\PROJETOS e FORJA: 0 ocorrências como nome de programa)
| Antes | Agora | Porta (proposta) |
|---|---|---|
| (conjunto) Bolsa | **PREGÃO** | janela única |
| BV_MESA | **Plenário** (a palavra "Mesa" já é um conceito do Nerael) | 47950 |
| BV_DADOS | **Atalaia** | 47951 |
| BV_LEITOR | **Lente** | 47952 |
| BV_LAB | **Provador** | 47953 |
| BV_GUARDA | **Sentinela** | 47954 |
Evitei Conselho, Fita e Ensaio: já aparecem como recurso em outros programas. Pasta prevista: `PREGAO_<nome>`. O protótipo já usa esses nomes.

## Redundâncias achadas e quem fica com cada tarefa (um só dono)
| Tarefa | Dono único | Os outros apenas... |
|---|---|---|
| Buscar dado e notícia (internet) | **Atalaia** (via Pesquisador) | o papel "Notícias" do Plenário só pede à Atalaia |
| Qualidade e atraso da fonte | **Atalaia** | a Sentinela só lê e avisa |
| Ler PDF, gráfico e áudio | **Lente** (OCR é do Ocrota) | a Atalaia só recebe o que a Lente extraiu |
| Cálculo de risco e limites | **Sentinela** | o papel "Risco" do Plenário pergunta e explica, não calcula |
| Tabela de imposto e custos (com vigência) | **Sentinela** | o Provador e o Plenário leem dela |
| Teste de regra (backtest, tentativas) | **Provador** | o Estrategista do Plenário só escreve a regra |
| Prova ao vivo | **Provador** registra a previsão no diário; **não** guarda carteira própria | a carteira de papel fica só no Plenário |
| Diário que não se apaga | **Sentinela** | o GEP recebe resumo derivado do diário, não uma segunda fonte |
| Uso de modelo pesado | um por vez (trava de processo pesado) | Plenário e Lente não carregam modelo ao mesmo tempo |
| Código comum (chamada HTTP, hash, formatos) | uma biblioteca `_COMUM\PREGAO_COMUM` | nada de cinco cópias |

## Para parecer um programa só
O Plenário hospeda a janela única do PREGÃO; as outras quatro mostram o seu painel dentro dela (abas) e continuam abrindo sozinhas. Um iniciador abre os cinco na ordem certa. Cada programa terá a sua ficha com tarefas, forma de processamento, regras, diretrizes e o que NÃO faz (**ainda por escrever**).

## Marcador "confiante / confiante demais"
Só visual, sem bloqueio: "confiante" = confiança alta com prova; "confiante demais" = confiança alta sem prova (pulsa devagar, e fica parado para quem desliga animações). Cor nunca sozinha: sempre com a palavra e o símbolo. Já está no protótipo (Início e legenda no parecer do Ativo). O ponto que ficou para o Nerael: ele é quem decide como ligar isso à confiança real.
