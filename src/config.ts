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
  let port = 3000;
  if (env.PORT !== undefined) {
    port = Number(env.PORT);
    if (!Number.isFinite(port)) throw new Error('PORT must be a valid number');
  }
  return {
    databaseUrl,
    mcpToken,
    port,
  };
}
