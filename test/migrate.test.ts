import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Pool } from 'pg';
import { migrate } from '../src/db/migrate.js';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://oms:oms@localhost:5432/oms';
let pool: Pool;

beforeAll(() => {
  pool = new Pool({ connectionString: url });
});

afterAll(async () => {
  await pool.end();
});

describe('migrate', () => {
  it('cria a tabela specs e e idempotente', async () => {
    const applied = await migrate(pool);
    expect(applied).toContain('0001_init.sql');

    const { rows } = await pool.query(
      "SELECT to_regclass('public.specs') AS t",
    );
    expect(rows[0].t).toBe('specs');

    const second = await migrate(pool);
    expect(second).toEqual([]);
  });
});
