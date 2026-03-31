# GitHub Automation Assistant

Express + TypeScript API and MCP server that interpret natural language requests and execute GitHub actions via Octokit, with optional OpenAI intent resolution.

## Features

- Single HTTP automation endpoint: `POST /api/automate`
- Hybrid intent resolution:
  - OpenAI resolver when API key is available
  - Built-in rule-based resolver fallback (works without OpenAI billing)
- Supported actions:
  - `create_issue`
  - `comment_issue`
  - `assign_issue`
  - `create_pull_request`
  - `create_branch`
  - `delete_issue` (soft delete by closing issue)
- Zod-based request and action validation
- Octokit-backed GitHub service layer
- MCP server support over stdio transport

## Project Structure

- `src/routes`: API route (`/automate`)
- `src/services/openai-intent-resolver.ts`: OpenAI intent resolver
- `src/services`: GitHub execution layer
- `src/types`: intent interfaces + Zod schemas
- `src/mcp-server.ts`: MCP server entrypoint
- `tests`: parser and route tests

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env
```

3. Set required variables in `.env`:
- `PORT`
- `GITHUB_TOKEN`
- `GITHUB_OWNER`
- `GITHUB_REPO`
- `OPENAI_API_KEY` (optional)
- `OPENAI_MODEL` (example: `gpt-4o-mini`)

4. Run HTTP API:

```bash
npm run dev
```

## Single HTTP API

### POST `/api/automate`
Resolves user text to an action, then executes it.
If OpenAI is configured it is used first; otherwise the built-in rule parser is used.

```bash
curl -X POST http://localhost:3000/api/automate \
  -H "Content-Type: application/json" \
  -d '{"text":"create a bug for login is not working"}'
```

Create a branch from `main`:

```bash
curl -X POST http://localhost:3000/api/automate \
  -H "Content-Type: application/json" \
  -d '{"text":"create branch feature/login-fix from main"}'
```

## Health Check

```bash
curl http://localhost:3000/health
```

## MCP Server

Entry point: `src/mcp-server.ts`

Run in watch mode:

```bash
npm run dev:mcp
```

Production start:

```bash
npm run build
npm run start:mcp
```

Available MCP tools:

- `create_issue`
- `comment_issue`
- `assign_issue`
- `create_pull_request`
- `create_branch`
- `delete_issue`
- `parse_intent`
- `interpret_and_execute`

## Scripts

- `npm run dev` - run HTTP API in watch mode
- `npm run dev:http` - run HTTP API in watch mode
- `npm run dev:mcp` - run MCP server in watch mode
- `npm run build` - compile TypeScript
- `npm run start` - run compiled HTTP API
- `npm run start:http` - run compiled HTTP API
- `npm run start:mcp` - run compiled MCP server
- `npm run test` - run tests
- `npm run lint` - typecheck

## Notes

- Do not commit `.env` or tokens.
- OpenAI API usage is billed; if unavailable, leave `OPENAI_API_KEY` unset and use the built-in rule-based resolver.
