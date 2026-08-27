#!/usr/bin/env bash
# Per-boot startup for AgentSpecVault: bring up PostgreSQL and ensure the
# application role/database exist. Idempotent and safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."

# Start the PostgreSQL 16 cluster (no-op if already running).
sudo pg_ctlcluster 16 main start 2>/dev/null || true

# Wait until Postgres accepts connections.
for _ in $(seq 1 30); do
  if sudo -u postgres pg_isready -q; then
    break
  fi
  sleep 1
done

# Ensure the application role and database exist (matches docker-compose.yml).
sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='oms'" | grep -q 1 \
  || sudo -u postgres psql -c "CREATE ROLE oms LOGIN PASSWORD 'oms'"
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='oms'" | grep -q 1 \
  || sudo -u postgres createdb -O oms oms

echo "start.sh complete: PostgreSQL ready on localhost:5432 (db=oms)"
