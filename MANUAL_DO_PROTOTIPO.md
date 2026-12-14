# Manual curto do protótipo da Bolsa

*Escrito pelo Claude em 06/12/2026. Vale para o protótipo `PROTOTIPO\index.html` (dois cliques abrem no navegador). O programa de verdade ainda **não existe**; este manual é do desenho.*

## Antes de tudo

- Os ativos (ABCD3, MODL4, EXMP11…) são **inventados**. Onde aparece **X** (por exemplo `+X,X%`), o número ainda não existe: só o desenho é real.
- **Nada opera com dinheiro real.** O cadeado "sem dinheiro real" no topo não se desliga.
- Não há "compre" nem "venda": o agente mostra evidência a favor, contra e o que falta.

## Passo a passo com balões

Clique em **❔ Passo a passo** (ou aperte **F1**). São 17 balões que apontam cada parte da tela, na ordem de uso. **Setas** andam, **Enter** avança, **Esc** sai.

## Ordem de uso (o caminho do doug)

1. **Início**: clique em **＋ Novo estudo** (ou escolha um dos Recentes).
2. **Busca**: digite o ativo no topo.
3. **Ativo**: leia o gráfico (botão **📍 Marcar** põe um pino onde você quiser falar ou escrever); veja o semáforo dos indicadores.
4. **Tese a favor e contra**: o touro e o urso. Cada frase tem fonte.
5. **❓ Por quê?**: o caminho do parecer (dado → indicador → regra → conclusão).
6. **📓 Gravar no diário**: grava a hipótese **antes** do resultado.
7. **Mesa de agentes**: veja os papéis trabalhando, o debate e a conferência de fontes do Árbitro.
8. **Laboratório**: escreva a ideia em português e clique **▶ Testar com prova honesta**. O exemplo termina em **"NÃO passou"** de propósito.
9. **Carteira e risco**: carteira de papel e o **"E se…?"**.
10. **Leitor**: escolha PDF, gráfico em imagem ou áudio e veja o que foi extraído e o quanto o Leitor confia.
11. **Fontes e ajustes**: de onde vem cada número; regras de imposto com data de vigência.
12. **Programas ligados**: o mapa dos cinco programas.

## Balão ao passar o mouse

Todo botão e cartão tem **nome + descrição curta** ao passar o mouse.

## O que o protótipo NÃO faz ainda

Não busca dado real, não lê arquivo de verdade (o botão "escolher arquivo" só avisa), não roda teste de verdade, não grava o diário em disco e não tem modo aula nem celular. Tudo isso está em `LISTA_DO_AGENTE.md` com a fase (P1, P2, P3).

## Onde está cada coisa

| O quê | Onde |
|---|---|
| Pesquisa profunda | `PESQUISA\PESQUISA_PROFUNDA.md` |
| O que o Pesquisador achou e o que foi corrigido | `PESQUISA\RELATORIO_DO_PESQUISADOR.md` |
| Lista do agente | `LISTA_DO_AGENTE.md` |
| Decisão (um ou vários programas) | `DECISAO\DECISAO_UM_OU_VARIOS.md` |
| Protótipo e prints | `PROTOTIPO\` |
| Testes do protótipo | `PROTOTIPO\testes\bancada_prototipo.py` (32 conferências) |
| Grafo GEP | `E:\NERAEL_GEP\bolsa.gep.sqlite` (gerado por `GEP\gravar_grafo_bolsa.py`) |
