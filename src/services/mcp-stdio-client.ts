import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export interface McpServerCommand {
  command: string;
  args: string[];
}

const parseArgsFromEnv = (): string[] => {
  const raw = process.env.MCP_SERVER_ARGS?.trim();
  if (!raw) {
    return [];
  }
  return raw.split(/\s+/).filter(Boolean);
};

const getMcpServerCommand = (): McpServerCommand => {
  const envCommand = process.env.MCP_SERVER_COMMAND?.trim();
  if (envCommand) {
    return {
      command: envCommand,
      args: parseArgsFromEnv()
    };
  }

  const builtServerPath = resolve(process.cwd(), 'dist/mcp-server.js');
  if (existsSync(builtServerPath)) {
    return {
      command: process.execPath,
      args: [builtServerPath]
    };
  }

  return {
    command: 'tsx',
    args: ['src/mcp-server.ts']
  };
};

const getSafeEnv = (): Record<string, string> => {
  const entries = Object.entries(process.env).filter((entry): entry is [string, string] => {
    return typeof entry[1] === 'string';
  });
  return Object.fromEntries(entries);
};

export class McpStdioClient {
  private readonly serverCommand: McpServerCommand;

  constructor(serverCommand?: McpServerCommand) {
    this.serverCommand = serverCommand ?? getMcpServerCommand();
  }

  async listTools() {
    return this.withClient(async (client) => {
      const tools = await client.listTools();
      return tools.tools;
    });
  }

  async callTool(name: string, args: Record<string, unknown>) {
    return this.withClient(async (client) => {
      return client.callTool({
        name,
        arguments: args
      });
    });
  }

  private async withClient<T>(run: (client: Client) => Promise<T>): Promise<T> {
    const transport = new StdioClientTransport({
      command: this.serverCommand.command,
      args: this.serverCommand.args,
      env: getSafeEnv(),
      stderr: 'inherit'
    });

    const client = new Client({
      name: 'github-automation-stdio-client',
      version: '1.0.0'
    });

    try {
      await client.connect(transport);
      return await run(client);
    } finally {
      await client.close();
    }
  }
}
