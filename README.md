# GitHub Automation Assistant

Express + TypeScript API that interprets natural language requests and executes GitHub actions via Octokit.

## Features

- Supports intents:
  - `create_issue`
  - `comment_issue`
  - `assign_issue`
  - `create_pull_request`
- Rule-based intent parser with a clean parser interface for later LLM replacement
- Zod-based request and intent validation
- Octokit-backed GitHub service layer
- Structured JSON responses
- Unit/integration tests with Vitest + Supertest

## Project Structure

- `src/parser`: intent parser interface and rule-based parser
- `src/services`: GitHub execution layer
- `src/routes`: API routes (`/parse`, `/execute`, `/interpret-and-execute`)
- `src/types`: intent interfaces + Zod schemas
- `src/middleware`: centralized error handling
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

4. Run dev server:

```bash
npm run dev
```

## API Endpoints

### POST `/api/parse`
Parses natural language into a validated structured intent.

Example:

```bash
curl -X POST http://localhost:3000/api/parse \
  -H "Content-Type: application/json" \
  -d '{"text":"Assign issue 42 to vikash"}'
```

### POST `/api/execute`
Executes a structured intent directly.

```bash
curl -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -d '{
    "intent": {
      "type": "comment_issue",
      "issueNumber": 18,
      "comment": "QA has reproduced it"
    }
  }'
```

### POST `/api/interpret-and-execute`
Parses natural language and executes it in one call.

```bash
curl -X POST http://localhost:3000/api/interpret-and-execute \
  -H "Content-Type: application/json" \
  -d '{"text":"Open a PR from feature/login-fix to main"}'
```

## Parser Examples

- `Create a bug for mobile login failure`
- `Assign issue 42 to vikash`
- `Comment on issue 18 that QA has reproduced it`
- `Open a PR from feature/login-fix to main`

## Scripts

- `npm run dev` - run in watch mode
- `npm run build` - compile TypeScript
- `npm run start` - run compiled server
- `npm run test` - run tests
- `npm run lint` - typecheck

## Notes

- Do not commit `.env` or tokens.
- The parser is intentionally modular via the `IntentParser` interface so it can be swapped with an LLM-backed parser later.
