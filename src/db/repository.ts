import type { Pool } from 'pg';
import type { QuerySpecsInput, SaveSpecInput, Spec } from '../domain/spec.js';

export interface SpecRepository {
  insertSpec(input: SaveSpecInput): Promise<{ id: string; created_at: string }>;
  searchSpecs(input: QuerySpecsInput): Promise<Spec[]>;
}

interface SpecRow {
  id: string;
  project_id: string;
  commit_sha: string | null;
  anchored: boolean;
  source_skill: string | null;
  title: string;
  decision: string;
  rationale: string;
  alternatives_rejected: string[] | null;
  tags: string[] | null;
  body_md: string;
  created_at: Date;
}

function mapRow(row: SpecRow): Spec {
  return {
    id: row.id,
    project_id: row.project_id,
    commit_sha: row.commit_sha,
    anchored: row.anchored,
    source_skill: row.source_skill,
    title: row.title,
    decision: row.decision,
    rationale: row.rationale,
    alternatives_rejected: row.alternatives_rejected ?? [],
    tags: row.tags ?? [],
    body_md: row.body_md,
    created_at: row.created_at.toISOString(),
  };
}

export function createSpecRepository(pool: Pool): SpecRepository {
  return {
    async insertSpec(input) {
      const { rows } = await pool.query<{ id: string; created_at: Date }>(
        `INSERT INTO specs
           (project_id, commit_sha, anchored, source_skill, title, decision,
            rationale, alternatives_rejected, tags, body_md)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
         RETURNING id, created_at`,
        [
          input.project_id,
          input.commit_sha ?? null,
          input.anchored,
          input.source_skill ?? null,
          input.title,
          input.decision,
          input.rationale,
          JSON.stringify(input.alternatives_rejected ?? []),
          input.tags ?? [],
          input.body_md,
        ],
      );
      return { id: rows[0].id, created_at: rows[0].created_at.toISOString() };
    },

    async searchSpecs(input) {
      const clauses: string[] = ['project_id = $1'];
      const params: unknown[] = [input.project_id];
      let i = 2;

      if (input.text) {
        clauses.push(`search_tsv @@ plainto_tsquery('simple', $${i})`);
        params.push(input.text);
        i++;
      }
      if (input.tags && input.tags.length > 0) {
        clauses.push(`tags && $${i}`);
        params.push(input.tags);
        i++;
      }
      if (input.since) {
        clauses.push(`created_at >= $${i}`);
        params.push(input.since);
        i++;
      }

      const orderBy = input.text
        ? `ORDER BY ts_rank(search_tsv, plainto_tsquery('simple', $2)) DESC, created_at DESC`
        : `ORDER BY created_at DESC`;

      params.push(input.limit);
      const limitPlaceholder = `$${i}`;

      const { rows } = await pool.query<SpecRow>(
        `SELECT id, project_id, commit_sha, anchored, source_skill, title, decision,
                rationale, alternatives_rejected, tags, body_md, created_at
         FROM specs
         WHERE ${clauses.join(' AND ')}
         ${orderBy}
         LIMIT ${limitPlaceholder}`,
        params,
      );
      return rows.map(mapRow);
    },
  };
}
