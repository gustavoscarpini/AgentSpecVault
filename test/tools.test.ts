import { describe, it, expect, vi } from 'vitest';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerTools } from '../src/mcp/tools.js';
import type { SpecRepository } from '../src/db/repository.js';

function fakeRepo(overrides: Partial<SpecRepository> = {}): SpecRepository {
  return {
    insertSpec: vi.fn(async () => ({ id: 'id-1', created_at: '2026-07-24T00:00:00.000Z' })),
    searchSpecs: vi.fn(async () => []),
    ...overrides,
  };
}

async function callTool(server: McpServer, name: string, args: unknown) {
  // Acessa o handler registrado internamente pelo McpServer.
  const registered = (server as unknown as {
    _registeredTools: Record<string, { handler: (a: unknown) => Promise<unknown> }>;
  })._registeredTools;
  return registered[name].handler(args);
}

describe('registerTools', () => {
  it('save_spec valida e persiste, retornando o resultado', async () => {
    const repo = fakeRepo();
    const server = new McpServer({ name: 't', version: '0.0.0' });
    registerTools(server, repo);

    const res: any = await callTool(server, 'save_spec', {
      project_id: 'p',
      anchored: false,
      commit_sha: null,
      title: 'T',
      decision: 'D',
      rationale: 'R',
      body_md: 'B',
    });

    expect(repo.insertSpec).toHaveBeenCalledOnce();
    expect(res.content[0].text).toContain('id-1');
  });

  it('save_spec rejeita payload que viola a ancora', async () => {
    const repo = fakeRepo();
    const server = new McpServer({ name: 't', version: '0.0.0' });
    registerTools(server, repo);

    const res: any = await callTool(server, 'save_spec', {
      project_id: 'p',
      anchored: true,
      title: 'T',
      decision: 'D',
      rationale: 'R',
      body_md: 'B',
    });
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toMatch(/commit_sha/);
    expect(repo.insertSpec).not.toHaveBeenCalled();
  });

  it('query_specs retorna as specs do repo como JSON', async () => {
    const repo = fakeRepo({
      searchSpecs: vi.fn(async () => [
        {
          id: 'x', project_id: 'p', commit_sha: null, anchored: false, source_skill: null,
          title: 'T', decision: 'D', rationale: 'R', alternatives_rejected: [], tags: [],
          body_md: 'B', created_at: '2026-07-24T00:00:00.000Z',
        },
      ]),
    });
    const server = new McpServer({ name: 't', version: '0.0.0' });
    registerTools(server, repo);

    const res: any = await callTool(server, 'query_specs', { project_id: 'p' });
    const parsed = JSON.parse(res.content[0].text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].id).toBe('x');
  });
});
