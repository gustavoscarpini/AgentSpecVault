import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import { Pool } from 'pg';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { migrate } from '../src/db/migrate.js';
import { createSpecRepository } from '../src/db/repository.js';
import { registerTools } from '../src/mcp/tools.js';
import { createHttpApp } from '../src/transport/http.js';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://oms:oms@localhost:5432/oms';
const token = 'test-token';
let pool: Pool;
let httpServer: Server;
let baseUrl: URL;

beforeAll(async () => {
  pool = new Pool({ connectionString: url });
  await migrate(pool);
  await pool.query('TRUNCATE specs');
  const repo = createSpecRepository(pool);
  const app = createHttpApp(() => {
    const server = new McpServer({ name: 'oh-my-spec-test', version: '0.0.0' });
    registerTools(server, repo);
    return server;
  }, token);
  await new Promise<void>((resolve) => {
    httpServer = app.listen(0, resolve);
  });
  const addr = httpServer.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  baseUrl = new URL(`http://127.0.0.1:${port}/mcp`);
});

afterAll(async () => {
  httpServer.close();
  await pool.end();
});

function connectedClient(bearer?: string) {
  const transport = new StreamableHTTPClientTransport(baseUrl, {
    requestInit: bearer ? { headers: { Authorization: `Bearer ${bearer}` } } : undefined,
  });
  const client = new Client({ name: 'test-client', version: '0.0.0' });
  return { client, transport };
}

describe('MCP HTTP e2e', () => {
  it('save_spec seguido de query_specs encontra a spec', async () => {
    const { client, transport } = connectedClient(token);
    await client.connect(transport);

    const save: any = await client.callTool({
      name: 'save_spec',
      arguments: {
        project_id: 'e2e',
        anchored: false,
        commit_sha: null,
        title: 'Escolha de fila',
        decision: 'Escolhemos Kafka',
        rationale: 'volume',
        body_md: 'corpo',
      },
    });
    expect(save.isError).toBeFalsy();

    const query: any = await client.callTool({
      name: 'query_specs',
      arguments: { project_id: 'e2e', text: 'Kafka' },
    });
    const specs = JSON.parse(query.content[0].text);
    expect(specs).toHaveLength(1);
    expect(specs[0].decision).toBe('Escolhemos Kafka');

    await client.close();
  });

  it('save_spec com anchored=true sem commit_sha retorna erro estruturado', async () => {
    const { client, transport } = connectedClient(token);
    await client.connect(transport);

    const result: any = await client.callTool({
      name: 'save_spec',
      arguments: {
        project_id: 'e2e',
        anchored: true,
        title: 'Spec invalida',
        decision: 'Teste',
        rationale: 'Teste',
        body_md: 'corpo',
      },
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toMatch(/commit_sha/);

    await client.close();
  });

  it('responde 401 sem Bearer token', async () => {
    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {},
      }),
    });
    expect(res.status).toBe(401);
  });
});
