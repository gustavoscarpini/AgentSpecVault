import 'dotenv/config';
import { Pool } from 'pg';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { loadConfig } from './config.js';
import { migrate } from './db/migrate.js';
import { createSpecRepository } from './db/repository.js';
import { registerTools } from './mcp/tools.js';
import { createHttpApp } from './transport/http.js';

async function main(): Promise<void> {
  const config = loadConfig();
  const pool = new Pool({ connectionString: config.databaseUrl });
  await migrate(pool);
  const repo = createSpecRepository(pool);

  const app = createHttpApp(() => {
    const server = new McpServer({ name: 'oh-my-spec', version: '0.1.0' });
    registerTools(server, repo);
    return server;
  }, config.mcpToken);

  app.listen(config.port, () => {
    console.log(`oh-my-spec MCP ouvindo em http://localhost:${config.port}/mcp`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
