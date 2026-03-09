import { describe, expect, it } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { createAutomationRouter } from '../src/routes/automation-routes.js';
import { RuleBasedIntentParser } from '../src/parser/intent-parser.js';
import { IntentExecutor } from '../src/services/intent-executor.js';

class FakeGitHubService {
  async execute(intent: { type: string }): Promise<Record<string, unknown>> {
    return { action: intent.type, ok: true };
  }
}

type RouteHandler = (req: Request, res: Response, next: NextFunction) => unknown;

const getRouteHandler = (path: string, method: string): RouteHandler => {
  const router = createAutomationRouter({
    parser: new RuleBasedIntentParser(),
    executor: new IntentExecutor(new FakeGitHubService())
  });

  const routeLayer = router.stack.find((layer) => layer.route?.path === path);
  if (!routeLayer) {
    throw new Error(`Route not found for path ${path}`);
  }

  const handlerLayer = routeLayer.route.stack.find(
    (layer: { method?: string }) => layer.method === method.toLowerCase()
  );

  if (!handlerLayer?.handle) {
    throw new Error(`Handler not found for ${method} ${path}`);
  }

  return handlerLayer.handle as RouteHandler;
};

const createMockResponse = () => {
  const payload: { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: undefined
  };

  const res = {
    status(code: number) {
      payload.statusCode = code;
      return this;
    },
    json(data: unknown) {
      payload.body = data;
      return this;
    }
  } as unknown as Response;

  return { res, payload };
};

describe('automation routes', () => {
  it('parses valid text', async () => {
    const handler = getRouteHandler('/parse', 'post');
    const req = { body: { text: 'Assign issue 42 to vikash' } } as Request;
    const { res, payload } = createMockResponse();

    await handler(req, res, (error?: unknown) => {
      throw error;
    });

    expect(payload.statusCode).toBe(200);
    expect(payload.body).toEqual({
      success: true,
      intent: {
        type: 'assign_issue',
        issueNumber: 42,
        assignee: 'vikash'
      }
    });
  });

  it('bubbles validation errors for invalid parse payload', async () => {
    const handler = getRouteHandler('/parse', 'post');
    const req = { body: {} } as Request;
    const { res, payload } = createMockResponse();

    let nextError: unknown;
    await handler(req, res, (error?: unknown) => {
      nextError = error;
    });

    expect(nextError).toBeDefined();
    expect(payload.body).toBeUndefined();
  });

  it('interprets and executes', async () => {
    const handler = getRouteHandler('/interpret-and-execute', 'post');
    const req = { body: { text: 'Open a PR from feature/login-fix to main' } } as Request;
    const { res, payload } = createMockResponse();

    await handler(req, res, (error?: unknown) => {
      throw error;
    });

    expect(payload.statusCode).toBe(200);
    expect(payload.body).toEqual({
      success: true,
      intent: {
        type: 'create_pull_request',
        head: 'feature/login-fix',
        base: 'main',
        title: 'Merge feature/login-fix into main'
      },
      result: {
        action: 'create_pull_request',
        ok: true
      }
    });
  });

  it('executes structured intent', async () => {
    const handler = getRouteHandler('/execute', 'post');
    const req = {
      body: {
        intent: {
          type: 'comment_issue',
          issueNumber: 18,
          comment: 'QA has reproduced it'
        }
      }
    } as Request;
    const { res, payload } = createMockResponse();

    await handler(req, res, (error?: unknown) => {
      throw error;
    });

    expect(payload.statusCode).toBe(200);
    expect(payload.body).toEqual({
      success: true,
      result: {
        action: 'comment_issue',
        ok: true
      }
    });
  });
});
