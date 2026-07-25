import { describe, it, expect } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('carrega env valido', () => {
    const cfg = loadConfig({ DATABASE_URL: 'postgres://x', MCP_TOKEN: 't', PORT: '4000' });
    expect(cfg).toEqual({ databaseUrl: 'postgres://x', mcpToken: 't', port: 4000 });
  });

  it('usa porta default 3000', () => {
    const cfg = loadConfig({ DATABASE_URL: 'postgres://x', MCP_TOKEN: 't' });
    expect(cfg.port).toBe(3000);
  });

  it('lanca sem DATABASE_URL', () => {
    expect(() => loadConfig({ MCP_TOKEN: 't' })).toThrow(/DATABASE_URL/);
  });

  it('lanca sem MCP_TOKEN', () => {
    expect(() => loadConfig({ DATABASE_URL: 'postgres://x' })).toThrow(/MCP_TOKEN/);
  });

  it('lanca com PORT invalido', () => {
    expect(() =>
      loadConfig({ DATABASE_URL: 'postgres://x', MCP_TOKEN: 't', PORT: 'abc' }),
    ).toThrow(/PORT must be a valid number/);
  });
});
