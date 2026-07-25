import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  saveSpecShape,
  saveSpecInputSchema,
  querySpecsShape,
  querySpecsInputSchema,
} from '../domain/spec.js';
import type { SpecRepository } from '../db/repository.js';

export function registerTools(server: McpServer, repo: SpecRepository): void {
  server.registerTool(
    'save_spec',
    {
      title: 'Save Spec',
      description:
        'Salva um snapshot historico do intento (decisao, racional, alternativas) ancorado a um commit. Use quando o plano de design/dev fica pronto. commit_sha is REQUIRED when anchored=true and MUST be null when anchored=false.',
      inputSchema: saveSpecShape,
    },
    async (args) => {
      const result = saveSpecInputSchema.safeParse(args);
      if (!result.success) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'validation_failed', issues: result.error.issues }),
            },
          ],
        };
      }
      const saved = await repo.insertSpec(result.data);
      return { content: [{ type: 'text', text: JSON.stringify(saved) }] };
    },
  );

  server.registerTool(
    'query_specs',
    {
      title: 'Query Specs',
      description:
        'Busca specs historicas de um projeto para arqueologia de decisao (por que algo foi feito assim).',
      inputSchema: querySpecsShape,
    },
    async (args) => {
      const result = querySpecsInputSchema.safeParse(args);
      if (!result.success) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: 'validation_failed', issues: result.error.issues }),
            },
          ],
        };
      }
      const specs = await repo.searchSpecs(result.data);
      return { content: [{ type: 'text', text: JSON.stringify(specs) }] };
    },
  );
}
