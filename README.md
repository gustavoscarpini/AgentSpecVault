# oh-my-spec

Hub de specs geradas por LLM, acessivel via MCP. Guarda snapshots historicos do
intento (decisao/racional/alternativas) ancorados a commits, para arqueologia de
decisao — o codigo continua sendo a fonte da verdade.

## Rodar (MVP local)

```bash
cp .env.example .env      # ajuste MCP_TOKEN
docker compose up -d db   # Postgres local
npm install
npm run dev               # servidor MCP em http://localhost:3000/mcp
```

## Tools MCP

- `save_spec(envelope)` — valida contrato rigido e persiste a spec.
- `query_specs(project_id, { text?, tags?, since?, limit? })` — busca specs (FTS).

## Conectar o agente (Cursor)

Configure um MCP server HTTP apontando para `http://localhost:3000/mcp` com header
`Authorization: Bearer <MCP_TOKEN>`. A skill `skills/save-spec` orienta o agente a
chamar `save_spec` quando um plano fica pronto.

## Testes

```bash
docker compose up -d db
npm test
```

## Escopo / limites do v1

Proof of mechanics com Postgres local e single-tenant. Fora do v1: hub central
hospedado, OAuth/multi-tenant, captura de pivos de execucao, busca semantica.
Ver `docs/superpowers/specs/2026-07-24-mcp-spec-hub-design.md`.
