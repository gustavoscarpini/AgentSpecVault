# AgentSpecVault

**Decision archive for LLM agents — intent that outlives the chat.**

AgentSpecVault is an MCP server that persists LLM-generated design and development plans as **immutable historical intent snapshots** (decision, rationale, rejected alternatives), optionally anchored to a git commit. Use it for **decision archaeology** — understanding *why* something was built — while code remains the source of truth.

---

## For AI agents — bootstrap checklist

If you are an LLM agent setting up AgentSpecVault for a human (or yourself), follow these steps **in order**. Do not skip verification.

### 0. Prerequisites

| Requirement | Minimum | Verify with |
|-------------|---------|-------------|
| Node.js | 20+ | `node -v` |
| npm | 9+ | `npm -v` |
| Docker | running daemon | `docker info` |
| Git | any | `git --version` |

### 1. Clone and enter the repo

```bash
git clone git@github.com:gustavoscarpini/AgentSpecVault.git
cd AgentSpecVault
```

If the repo is already on disk, `cd` into its root. All paths below are relative to the repo root.

### 2. Create environment file

```bash
cp .env.example .env
```

Generate a secure token and write it to `.env`:

```bash
TOKEN="$(openssl rand -base64 32 | tr -d '/+=' | head -c 43)"
sed -i.bak "s/troque-este-token/${TOKEN}/" .env && rm -f .env.bak
```

Expected `.env` contents:

```env
DATABASE_URL=postgres://oms:oms@localhost:5432/oms
MCP_TOKEN=<generated-token>
PORT=3000
```

**Port conflict:** if Postgres port `5432` is already in use, change the host port in `docker-compose.yml` (e.g. `"5434:5432"`) and update `DATABASE_URL` accordingly (e.g. `...@localhost:5434/oms`).

### 3. Start Postgres and the MCP server

```bash
docker compose up -d db
npm install
npm run dev
```

Expected log line:

```
oh-my-spec MCP ouvindo em http://localhost:3000/mcp
```

Leave this process running. The server applies DB migrations automatically on startup.

### 4. Verify the server

In a **second terminal**, from the repo root:

```bash
node scripts/test-live-mcp.mjs
```

Expected final line: `Resultado: TODOS OK` (or all checks marked ✅).

If verification fails:
- Confirm `.env` exists and `MCP_TOKEN` is set.
- Confirm Docker Postgres is healthy: `docker compose ps`.
- Confirm nothing else listens on `PORT` (default 3000).

### 5. Configure the MCP client

AgentSpecVault uses **Streamable HTTP** at `http://localhost:3000/mcp` with **Bearer token** auth. Pick the section for your vendor.

#### Cursor

Edit `~/.cursor/mcp.json` (create if missing). Merge into the top-level `mcpServers` object — do not duplicate the key:

```json
{
  "mcpServers": {
    "agentspecvault": {
      "url": "http://localhost:3000/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_MCP_TOKEN_HERE"
      }
    }
  }
}
```

Replace `YOUR_MCP_TOKEN_HERE` with the value of `MCP_TOKEN` from `.env`.

Restart Cursor or reload MCP servers from Settings → MCP.

#### Claude Code

**Option A — project scope (recommended for teams):** create `.mcp.json` in the repo root:

```json
{
  "mcpServers": {
    "agentspecvault": {
      "type": "http",
      "url": "http://localhost:3000/mcp",
      "headers": {
        "Authorization": "Bearer ${MCP_TOKEN}"
      }
    }
  }
}
```

Export the token before starting Claude Code:

```bash
export MCP_TOKEN="$(grep '^MCP_TOKEN=' .env | cut -d= -f2-)"
```

**Option B — CLI:**

```bash
export MCP_TOKEN="$(grep '^MCP_TOKEN=' .env | cut -d= -f2-)"
claude mcp add --scope project agentspecvault --transport http \
  --url http://localhost:3000/mcp \
  --header "Authorization: Bearer ${MCP_TOKEN}"
```

Start a new Claude Code session in this repo. Run `/mcp` to confirm `agentspecvault` is connected with tools `save_spec` and `query_specs`.

#### OpenAI Codex (CLI / IDE extension)

Edit `~/.codex/config.toml` (create if missing). Append:

```toml
[mcp_servers.agentspecvault]
url = "http://localhost:3000/mcp"
bearer_token_env_var = "MCP_TOKEN"
```

Export the token:

```bash
export MCP_TOKEN="$(grep '^MCP_TOKEN=' .env | cut -d= -f2-)"
```

**Option B — CLI:**

```bash
export MCP_TOKEN="$(grep '^MCP_TOKEN=' .env | cut -d= -f2-)"
codex mcp add agentspecvault --url http://localhost:3000/mcp --bearer-token-env-var MCP_TOKEN
```

Start a Codex session and run `/mcp` to verify connectivity.

### 6. Install the `save-spec` skill

The skill teaches agents **when** and **how** to call `save_spec` (trigger: when a design or development plan is ready).

Run from the repo root:

```bash
REPO_ROOT="$(pwd)"
for DIR in "$HOME/.cursor/skills" "$HOME/.claude/skills" "$HOME/.agents/skills"; do
  mkdir -p "$DIR"
  ln -sfn "$REPO_ROOT/skills/save-spec" "$DIR/save-spec"
done
```

| Vendor | Skill path |
|--------|------------|
| Cursor | `~/.cursor/skills/save-spec/SKILL.md` |
| Claude Code | `~/.claude/skills/save-spec/SKILL.md` |
| Codex / agents | `~/.agents/skills/save-spec/SKILL.md` |

Verify:

```bash
test -f ~/.cursor/skills/save-spec/SKILL.md && echo "Cursor skill OK"
test -f ~/.claude/skills/save-spec/SKILL.md && echo "Claude skill OK"
test -f ~/.agents/skills/save-spec/SKILL.md && echo "Agents skill OK"
```

### 7. Confirm end-to-end setup

After MCP client restart, the agent should be able to:

1. **List tools** — `save_spec`, `query_specs` visible in MCP panel.
2. **Save a spec** — call `save_spec` with a test payload (see [Tool reference](#mcp-tool-reference)).
3. **Query it back** — call `query_specs` with the same `project_id`.

Setup is complete when all three succeed.

---

## What problem this solves

During LLM-assisted development, design plans and specs are generated in chat or as local `.md` files. They rarely get committed, formats vary, and context is lost within days.

AgentSpecVault stores a **normalized envelope** in Postgres, accessible via MCP, so any developer (or agent) can later ask *"why was this done this way?"*

**What it is:** historical intent memory, optionally git-anchored.  
**What it is not:** live spec sync, code generation, or a replacement for the repository.

---

## Architecture

```
Agent (Cursor / Claude / Codex)
        │  HTTP + Bearer
        ▼
  AgentSpecVault MCP server  (:3000/mcp)
        │  SQL
        ▼
  Postgres  (docker-compose)
```

**MCP tools:** `save_spec` (write), `query_specs` (search).  
**Skill:** `save-spec` — triggers save when a plan is ready.

---

## MCP tool reference

### `save_spec`

Persists an intent snapshot. Called when a design/dev plan is **ready**.

| Field | Required | Notes |
|-------|----------|-------|
| `project_id` | yes | `git remote get-url origin`, or absolute project path if no remote |
| `anchored` | yes | `true` if tied to a clean git tree |
| `commit_sha` | conditional | **required** when `anchored=true`; **must be null** when `anchored=false` |
| `title` | yes | Short summary (max 300 chars) |
| `decision` | yes | What was decided |
| `rationale` | yes | Why |
| `body_md` | yes | Full raw spec/plan in markdown |
| `source_skill` | no | e.g. `brainstorming`, `grill-me` |
| `alternatives_rejected` | no | string array, default `[]` |
| `tags` | no | string array, default `[]` |

**Anchor rules** (enforced by schema):

```bash
git rev-parse HEAD          # → commit_sha
git remote get-url origin   # → project_id (fallback: absolute path)
git status --porcelain      # non-empty → anchored=false, commit_sha=null
```

**Example:**

```json
{
  "project_id": "git@github.com:org/repo.git",
  "commit_sha": "a1b2c3d4e5f6",
  "anchored": true,
  "source_skill": "brainstorming",
  "title": "Event pipeline with Kafka",
  "decision": "Use Kafka for the event pipeline",
  "rationale": "High throughput and native replay were requirements",
  "alternatives_rejected": ["SQS: message size limits, no native replay"],
  "tags": ["infra", "events"],
  "body_md": "# Full plan markdown here..."
}
```

On validation failure the tool returns structured errors (`validation_failed` + `issues`) — read them, fix fields, retry.

### `query_specs`

Search historical specs for decision archaeology.

| Field | Required | Notes |
|-------|----------|-------|
| `project_id` | yes | Same identity used in `save_spec` |
| `text` | no | Full-text search (Postgres FTS) |
| `tags` | no | Filter by tag intersection |
| `since` | no | ISO 8601 datetime |
| `limit` | no | Default 20, max 100 |

**Example:**

```json
{
  "project_id": "git@github.com:org/repo.git",
  "text": "Kafka",
  "tags": ["infra"],
  "limit": 10
}
```

Returns a JSON array of specs (empty array = no matches, not an error).

---

## Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | yes | — | Postgres connection string |
| `MCP_TOKEN` | yes | — | Bearer token for `/mcp` |
| `PORT` | no | `3000` | HTTP listen port |

---

## Development commands

```bash
# Development (hot reload)
npm run dev

# Production build
npm run build
npm start

# Tests (requires Postgres)
docker compose up -d db
npm test

# Live MCP smoke test (server must be running)
node scripts/test-live-mcp.mjs
```

---

## v1 scope and limits

This release is a **local proof of mechanics**:

- Single-tenant, static Bearer token (no OAuth)
- Local Postgres via Docker (not a hosted central hub)
- Trigger: plan ready (no capture of mid-execution pivots)
- Full-text search only (no semantic / vector search)
- `project_id` = git remote or path (no alias table on rename)

Future: hosted hub, multi-tenant auth, execution pivot capture, remote aliases.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `Streamable HTTP error: Failed to open SSE stream: Not Found` | Server not running or wrong URL | Start `npm run dev`; URL must be `http://localhost:3000/mcp` |
| HTTP 401 on MCP calls | Wrong or missing Bearer token | Match `MCP_TOKEN` in client config with `.env` |
| Postgres connection refused | Docker not running or port conflict | `docker compose up -d db`; check port in `DATABASE_URL` |
| `save_spec` validation error | Anchor rule violated | `anchored=true` requires `commit_sha`; dirty tree → `anchored=false`, `commit_sha=null` |
| MCP tools not visible | Client not restarted after config change | Restart Cursor / new Claude session / reload Codex MCP |

---

## License

MIT (or as specified in the repository).
