---
name: save-spec
description: Use quando um plano de design ou desenvolvimento gerado por LLM fica pronto — salva um snapshot historico do intento (decisao, racional, alternativas) no hub de specs via MCP, ancorado ao commit atual.
---

# Salvar Spec no Hub

Quando um plano de design/desenvolvimento fica **pronto**, salve-o no hub de specs
chamando a tool MCP `save_spec`. O hub guarda o *intento historico* — o codigo
continua sendo a fonte da verdade.

## Passos

1. **Obter a ancora de versao** (rode no repo do projeto):
   - `git rev-parse HEAD` → `commit_sha`
   - `git remote get-url origin` → `project_id`
   - Se **nao houver remote**, use o caminho absoluto do projeto como `project_id`.
   - Se **nao for repo git** ou a **arvore estiver suja** (`git status --porcelain` nao vazio),
     defina `anchored=false` e `commit_sha=null`.
   - Caso contrario, `anchored=true` com o `commit_sha` obtido.

2. **Extrair os campos** do contexto atual (voce ja tem o plano fresco em contexto):
   - `title`: titulo curto do que foi decidido.
   - `decision`: o que foi decidido, direto.
   - `rationale`: por que — o raciocinio central.
   - `alternatives_rejected`: lista de alternativas descartadas + o porque de cada uma.
   - `tags`: rotulos curtos (ex.: ["infra", "auth"]).
   - `source_skill`: a skill/fluxo que gerou (ex.: "brainstorming", "grill-me").
   - `body_md`: a spec/plano cru completo em markdown.

3. **Chamar `save_spec`** com o envelope montado.

4. **Se a tool rejeitar** por violacao de contrato, leia os campos apontados no erro,
   corrija e reenvie. Regra importante: `commit_sha` e obrigatorio quando `anchored=true`
   e deve ser nulo quando `anchored=false`.

## Exemplo de chamada

```json
{
  "project_id": "git@github.com:org/repo.git",
  "commit_sha": "a1b2c3d",
  "anchored": true,
  "source_skill": "brainstorming",
  "title": "Fila de eventos com Kafka",
  "decision": "Usar Kafka para o pipeline de eventos",
  "rationale": "Throughput alto e replay de eventos eram requisitos",
  "alternatives_rejected": ["SQS: limite de tamanho de mensagem e sem replay nativo"],
  "tags": ["infra", "eventos"],
  "body_md": "# Plano completo...\n..."
}
```
