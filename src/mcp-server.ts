import 'dotenv/config';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { getEnv } from './config/env.js';
import { RuleBasedIntentParser } from './parser/intent-parser.js';
import { OctokitGitHubService } from './services/github-service.js';
import { IntentExecutor } from './services/intent-executor.js';


//test

const jsonToolResult = (payload: unknown) => ({
  content: [
    {
      type: 'text' as const,
      text: JSON.stringify(payload, null, 2)
    }
  ]
});

const createMcpServer = () => {
  const env = getEnv();
  const parser = new RuleBasedIntentParser();
  const executor = new IntentExecutor(
    new OctokitGitHubService({
      token: env.GITHUB_TOKEN,
      owner: env.GITHUB_OWNER,
      repo: env.GITHUB_REPO
    })
  );

  const server = new McpServer({
    name: 'github-automation-assistant',
    version: '1.0.0'
  });

  server.tool(
    'create_issue',
    'Create a GitHub issue in the configured repository.',
    {
      title: z.string().min(1),
      body: z.string().optional(),
      labels: z.array(z.string().min(1)).optional()
    },
    async ({ title, body, labels }) => {
      const result = await executor.execute({ type: 'create_issue', title, body, labels });
      return jsonToolResult({ success: true, result });
    }
  );

  server.tool(
    'comment_issue',
    'Add a comment to a GitHub issue.',
    {
      issueNumber: z.number().int().positive(),
      comment: z.string().min(1)
    },
    async ({ issueNumber, comment }) => {
      const result = await executor.execute({
        type: 'comment_issue',
        issueNumber,
        comment
      });
      return jsonToolResult({ success: true, result });
    }
  );

  server.tool(
    'assign_issue',
    'Assign a GitHub issue to a user.',
    {
      issueNumber: z.number().int().positive(),
      assignee: z.string().min(1)
    },
    async ({ issueNumber, assignee }) => {
      const result = await executor.execute({
        type: 'assign_issue',
        issueNumber,
        assignee
      });
      return jsonToolResult({ success: true, result });
    }
  );

  server.tool(
    'create_pull_request',
    'Create a pull request in the configured repository.',
    {
      head: z.string().min(1),
      base: z.string().min(1),
      title: z.string().min(1).optional(),
      body: z.string().optional()
    },
    async ({ head, base, title, body }) => {
      const result = await executor.execute({
        type: 'create_pull_request',
        head,
        base,
        title,
        body
      });
      return jsonToolResult({ success: true, result });
    }
  );

  server.tool(
    'create_branch',
    'Create a branch in the configured repository.',
    {
      branch: z.string().min(1),
      from: z.string().min(1).optional()
    },
    async ({ branch, from }) => {
      const result = await executor.execute({
        type: 'create_branch',
        branch,
        from
      });
      return jsonToolResult({ success: true, result });
    }
  );

  server.tool(
    'delete_issue',
    'Soft-delete an issue by closing it.',
    {
      issueNumber: z.number().int().positive()
    },
    async ({ issueNumber }) => {
      const result = await executor.deleteIssue(issueNumber);
      return jsonToolResult({ success: true, result });
    }
  );

  server.tool(
    'parse_intent',
    'Parse a natural language GitHub automation request into structured intent JSON.',
    {
      text: z.string().min(1)
    },
    async ({ text }) => {
      const parsed = parser.parse(text);
      return jsonToolResult(parsed);
    }
  );

  server.tool(
    'interpret_and_execute',
    'Parse a natural language request and execute it against GitHub in one step.',
    {
      text: z.string().min(1)
    },
    async ({ text }) => {
      const parsed = parser.parse(text);

      if (!parsed.success || !parsed.intent) {
        return jsonToolResult({
          success: false,
          errors: parsed.errors ?? ['Unable to parse intent']
        });
      }

      const result = await executor.execute(parsed.intent);
      return jsonToolResult({ success: true, intent: parsed.intent, result });
    }
  );

  return server;
};

const start = async () => {
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
};

start().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start MCP server', error);
  process.exit(1);
});
