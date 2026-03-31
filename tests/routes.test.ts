import { describe, expect, it } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { createAutomationRouter } from '../src/routes/automation-routes.js';
import { IntentExecutor } from '../src/services/intent-executor.js';
import { createApp } from '../src/app.js';

class FakeGitHubService {
  async execute(intent: { type: string }): Promise<Record<string, unknown>> {
    return { action: intent.type, ok: true };
  }

  async deleteIssue(issueNumber: number): Promise<Record<string, unknown>> {
    return {
      action: 'delete_issue',
      issueNumber,
      state: 'closed'
    };
  }
}

class FakeIntentResolver {
  async resolve(text: string): Promise<Record<string, unknown>> {
    if (text.toLowerCase().includes('delete')) {
      return { type: 'delete_issue', issueNumber: 42 };
    }
    if (text.toLowerCase().includes('branch')) {
      return { type: 'create_branch', branch: 'feature/login-fix', from: 'main' };
    }

    return {
      type: 'assign_issue',
      issueNumber: 42,
      assignee: 'vikash'
    };
  }
}

type RouteHandler = (req: Request, res: Response, next: NextFunction) => unknown;

const getRouteHandler = (path: string, method: string): RouteHandler => {
  const router = createAutomationRouter({
    resolver: new FakeIntentResolver(),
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
  it('returns health status', async () => {
    const app = createApp({
      PORT: 3000,
      GITHUB_TOKEN: 'test-token',
      GITHUB_OWNER: 'owner',
      GITHUB_REPO: 'repo',
      OPENAI_API_KEY: 'test-openai-key',
      OPENAI_MODEL: 'gpt-4o-mini'
    });

    const routeLayer = app.router.stack.find(
      (layer: { route?: { path?: string } }) => layer.route?.path === '/health'
    );

    if (!routeLayer) {
      throw new Error('Health route not found');
    }

    const handler = routeLayer.route.stack[0].handle as RouteHandler;
    const req = {} as Request;
    const { res, payload } = createMockResponse();

    await handler(req, res, (error?: unknown) => {
      throw error;
    });

    expect(payload.statusCode).toBe(200);
    expect(payload.body).toEqual({ success: true, status: 'ok' });
  });

  it('executes action resolved by OpenAI resolver', async () => {
    const handler = getRouteHandler('/automate', 'post');
    const req = { body: { text: 'Assign issue 42 to vikash' } } as Request;
    const { res, payload } = createMockResponse();

    await handler(req, res, (error?: unknown) => {
      throw error;
    });

    expect(payload.statusCode).toBe(200);
    expect(payload.body).toEqual({
      success: true,
      action: {
        type: 'assign_issue',
        issueNumber: 42,
        assignee: 'vikash'
      },
      result: {
        action: 'assign_issue',
        ok: true
      }
    });
  });

  it('routes delete action to deleteIssue', async () => {
    const handler = getRouteHandler('/automate', 'post');
    const req = { body: { text: 'Delete issue 42' } } as Request;
    const { res, payload } = createMockResponse();

    await handler(req, res, (error?: unknown) => {
      throw error;
    });

    expect(payload.statusCode).toBe(200);
    expect(payload.body).toEqual({
      success: true,
      action: {
        type: 'delete_issue',
        issueNumber: 42
      },
      result: {
        action: 'delete_issue',
        issueNumber: 42,
        state: 'closed'
      }
    });
  });

  it('routes create branch action to execute', async () => {
    const handler = getRouteHandler('/automate', 'post');
    const req = { body: { text: 'Create branch feature/login-fix from main' } } as Request;
    const { res, payload } = createMockResponse();

    await handler(req, res, (error?: unknown) => {
      throw error;
    });

    expect(payload.statusCode).toBe(200);
    expect(payload.body).toEqual({
      success: true,
      action: {
        type: 'create_branch',
        branch: 'feature/login-fix',
        from: 'main'
      },
      result: {
        action: 'create_branch',
        ok: true
      }
    });
  });

  it('bubbles validation error for missing text', async () => {
    const handler = getRouteHandler('/automate', 'post');
    const req = { body: {} } as Request;
    const { res, payload } = createMockResponse();

    let nextError: unknown;
    await handler(req, res, (error?: unknown) => {
      nextError = error;
    });

    expect(nextError).toBeDefined();
    expect(payload.body).toBeUndefined();
  });
});
