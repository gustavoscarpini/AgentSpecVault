#!/usr/bin/env bash
# Idempotent environment bootstrap for AgentSpecVault (oh-my-spec MCP server).
# Runs after the repository is checked out. Safe to run repeatedly.
set -euo pipefail
cd "$(dirname "$0")/.."

# --- System dependency: PostgreSQL ------------------------------------------
# The repo ships a docker-compose.yml for Postgres, but the Cloud Agent VM has
# no Docker daemon, so we install PostgreSQL natively via apt instead.
if ! command -v pg_ctlcluster >/dev/null 2>&1; then
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq \
    postgresql postgresql-contrib
fi

# --- Node dependencies ------------------------------------------------------
npm ci

# --- Local configuration ----------------------------------------------------
# Create .env from the example and inject a generated MCP bearer token.
if [ ! -f .env ]; then
  cp .env.example .env
  TOKEN="$(openssl rand -base64 32 | tr -d '/+=' | head -c 43)"
  sed -i "s/troque-este-token/${TOKEN}/" .env
fi

echo "install.sh complete"
