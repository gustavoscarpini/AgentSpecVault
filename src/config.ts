export interface Config {
  databaseUrl: string;
  mcpToken: string;
  port: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const databaseUrl = env.DATABASE_URL;
  const mcpToken = env.MCP_TOKEN;
  if (!databaseUrl) throw new Error('DATABASE_URL is required');
  if (!mcpToken) throw new Error('MCP_TOKEN is required');
  return {
    databaseUrl,
    mcpToken,
    port: Number(env.PORT ?? 3000),
  };
}
