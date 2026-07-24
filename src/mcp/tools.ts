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
        'Salva um snapshot historico do intento (decisao, racional, alternativas) ancorado a um commit. Use quando o plano de design/dev fica pronto.',
      inputSchema: saveSpecShape,
    },
    async (args) => {
      const input = saveSpecInputSchema.parse(args);
      const result = await repo.insertSpec(input);
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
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
      const input = querySpecsInputSchema.parse(args);
      const specs = await repo.searchSpecs(input);
      return { content: [{ type: 'text', text: JSON.stringify(specs) }] };
    },
  );
}
