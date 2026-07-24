import { describe, it, expect } from 'vitest';
import { saveSpecInputSchema, querySpecsInputSchema } from '../src/domain/spec.js';

const base = {
  project_id: 'p',
  anchored: true,
  commit_sha: 'abc123',
  title: 'Titulo',
  decision: 'Decisao',
  rationale: 'Racional',
  body_md: 'corpo',
};

describe('saveSpecInputSchema', () => {
  it('aceita spec ancorada com commit_sha e aplica defaults', () => {
    const parsed = saveSpecInputSchema.parse(base);
    expect(parsed.tags).toEqual([]);
    expect(parsed.alternatives_rejected).toEqual([]);
  });

  it('rejeita ancorada sem commit_sha', () => {
    expect(() => saveSpecInputSchema.parse({ ...base, commit_sha: undefined })).toThrow();
  });

  it('rejeita nao-ancorada com commit_sha', () => {
    expect(() => saveSpecInputSchema.parse({ ...base, anchored: false })).toThrow();
  });

  it('aceita nao-ancorada com commit_sha null', () => {
    const parsed = saveSpecInputSchema.parse({ ...base, anchored: false, commit_sha: null });
    expect(parsed.anchored).toBe(false);
    expect(parsed.commit_sha).toBeNull();
  });

  it('rejeita quando falta campo obrigatorio', () => {
    const { decision, ...rest } = base;
    expect(() => saveSpecInputSchema.parse(rest)).toThrow();
  });
});

describe('querySpecsInputSchema', () => {
  it('exige project_id e aplica limit default 20', () => {
    const parsed = querySpecsInputSchema.parse({ project_id: 'p' });
    expect(parsed.limit).toBe(20);
  });

  it('rejeita limit acima de 100', () => {
    expect(() => querySpecsInputSchema.parse({ project_id: 'p', limit: 101 })).toThrow();
  });
});
