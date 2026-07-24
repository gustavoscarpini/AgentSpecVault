import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Pool } from 'pg';
import { migrate } from '../src/db/migrate.js';
import { createSpecRepository } from '../src/db/repository.js';
import type { SaveSpecInput } from '../src/domain/spec.js';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://oms:oms@localhost:5432/oms';
let pool: Pool;

const kafka: SaveSpecInput = {
  project_id: 'proj-a',
  anchored: true,
  commit_sha: 'sha-kafka',
  source_skill: 'grill-me',
  title: 'Fila de eventos',
  decision: 'Usar Kafka',
  rationale: 'throughput alto',
  alternatives_rejected: ['SQS: limite de tamanho'],
  tags: ['infra'],
  body_md: 'corpo kafka',
};

const auth: SaveSpecInput = {
  project_id: 'proj-a',
  anchored: false,
  commit_sha: null,
  source_skill: null,
  title: 'Autenticacao',
  decision: 'Usar JWT',
  rationale: 'stateless',
  alternatives_rejected: [],
  tags: ['seguranca'],
  body_md: 'corpo auth',
};

beforeAll(async () => {
  pool = new Pool({ connectionString: url });
  await migrate(pool);
  await pool.query('TRUNCATE specs');
});

afterAll(async () => {
  await pool.end();
});

describe('SpecRepository', () => {
  it('insere e retorna id + created_at', async () => {
    const repo = createSpecRepository(pool);
    const res = await repo.insertSpec(kafka);
    expect(res.id).toMatch(/[0-9a-f-]{36}/);
    expect(typeof res.created_at).toBe('string');
  });

  it('encontra por texto via FTS', async () => {
    const repo = createSpecRepository(pool);
    const results = await repo.searchSpecs({ project_id: 'proj-a', text: 'Kafka', limit: 20 });
    expect(results).toHaveLength(1);
    expect(results[0].decision).toBe('Usar Kafka');
    expect(results[0].tags).toEqual(['infra']);
    expect(results[0].alternatives_rejected).toEqual(['SQS: limite de tamanho']);
  });

  it('filtra por tags', async () => {
    const repo = createSpecRepository(pool);
    await repo.insertSpec(auth);
    const results = await repo.searchSpecs({ project_id: 'proj-a', tags: ['seguranca'], limit: 20 });
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Autenticacao');
    expect(results[0].commit_sha).toBeNull();
  });

  it('sem texto ordena por created_at desc e respeita limit', async () => {
    const repo = createSpecRepository(pool);
    const results = await repo.searchSpecs({ project_id: 'proj-a', limit: 1 });
    expect(results).toHaveLength(1);
  });

  it('retorna lista vazia para projeto sem specs', async () => {
    const repo = createSpecRepository(pool);
    const results = await repo.searchSpecs({ project_id: 'inexistente', limit: 20 });
    expect(results).toEqual([]);
  });
});
