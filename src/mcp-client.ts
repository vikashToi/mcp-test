import { McpStdioClient } from './services/mcp-stdio-client.js';

type ParsedCliArgs =
  | { mode: 'list' }
  | { mode: 'call'; tool: string; toolArgs: Record<string, unknown> };

const usage = [
  'Usage:',
  '  npm run dev:mcp-client -- list',
  `  npm run dev:mcp-client -- call <tool-name> '<json-args>'`,
  '',
  'Examples:',
  '  npm run dev:mcp-client -- list',
  `  npm run dev:mcp-client -- call create_issue '{"title":"Bug report","body":"Steps to reproduce"}'`
].join('\n');

const parseJsonArgs = (input: string): Record<string, unknown> => {
  const parsed = JSON.parse(input) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Tool arguments must be a JSON object.');
  }
  return parsed as Record<string, unknown>;
};

const parseCliArgs = (argv: string[]): ParsedCliArgs => {
  const [mode, tool, jsonArgs] = argv;

  if (mode === 'list') {
    return { mode: 'list' };
  }

  if (mode === 'call') {
    if (!tool) {
      throw new Error('Missing tool name for "call" mode.');
    }
    if (!jsonArgs) {
      throw new Error('Missing JSON arguments for "call" mode.');
    }
    return { mode: 'call', tool, toolArgs: parseJsonArgs(jsonArgs) };
  }

  throw new Error(`Unknown mode "${mode ?? ''}".`);
};

const main = async () => {
  let parsed: ParsedCliArgs;
  try {
    parsed = parseCliArgs(process.argv.slice(2));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error instanceof Error ? error.message : String(error));
    // eslint-disable-next-line no-console
    console.error(`\n${usage}`);
    process.exitCode = 1;
    return;
  }

  const mcpClient = new McpStdioClient();
  if (parsed.mode === 'list') {
    const tools = await mcpClient.listTools();
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(tools, null, 2));
    return;
  }

  const result = await mcpClient.callTool(parsed.tool, parsed.toolArgs);
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(result, null, 2));
};

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
