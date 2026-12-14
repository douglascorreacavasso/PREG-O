# Integração PREGÃO — BOLSA DE VALORES

Autor: Douglas Corrêa Cavasso. Base 0.0.22 — 14/12/2026.

BOLSA-DE-VALORES é o projeto agregador e acervo histórico. PREG-O é o repositório canônico da ferramenta operacional PREGÃO, executável independentemente. Não criar dois motores concorrentes. Origem preservada: https://github.com/douglascorreacavasso/BOLSA-DE-VALORES/tree/2a56cb50ce8b4c01823afe290c1d188f490dde77.

## Fluxograma proposto para o agregador

```mermaid
flowchart TD
 A[Bolsa de Valores: agregador] -->|lançamento local futuro| S[Supervisor PREGÃO]
 S --> P[Plenário 47950]
 S --> T[Atalaia 47951]
 S --> L[Lente 47952]
 S --> V[Provador 47953]
 S --> R[Sentinela 47954]
 P --> T
 P --> L
 P --> V
 P --> R
 V --> T
 V --> R
 P --> E[Estudos e evidências não homologadas]
 E -. integração futura .-> A
```

Serviços, portas e APIs locais v1 já existem. A chamada pelo agregador e o retorno automático ainda não estão implementados. Supervisor cria tokens efêmeros separados; serviços escutam em loopback. Não exponha tokens ou APIs à internet. O agregador deverá controlar uma instância, saúde, encerramento e versão do contrato. Dados existentes em ~/.pregao/data e IndexedDB permanecem no mesmo local/origem. Não executar as duas cópias simultaneamente.

Migração: 56 arquivos operacionais idênticos por SHA Git. Documentação, protótipo e inventário copiados; acervo bruto e capturas anteriores ficam na origem. Scanner de acervo preservado; CI só executa inventário se ZIPs estiverem presentes. CI original Linux/Windows passou, macOS cancelado. CI nova pendente. Nenhum arquivo removido da origem. Rollback por histórico Git, sem modificar bancos pessoais.
