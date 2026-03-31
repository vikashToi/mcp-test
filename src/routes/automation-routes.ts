import { Router } from 'express';
import { automateRequestSchema } from '../types/schemas.js';
import { IntentExecutor } from '../services/intent-executor.js';
import type { IntentResolver } from '../services/openai-intent-resolver.js';
import { HttpError } from '../middleware/error-handler.js';

interface AutomationRouterDeps {
  resolver: IntentResolver;
  executor: IntentExecutor;
}

export const createAutomationRouter = ({ resolver, executor }: AutomationRouterDeps): Router => {
  const router = Router();

  router.post('/automate', async (req, res, next) => {
    try {
      const { text } = automateRequestSchema.parse(req.body);
      const action = await resolver.resolve(text);

      const result =
        action.type === 'delete_issue'
          ? await executor.deleteIssue(action.issueNumber)
          : await executor.execute(action);

      return res.json({
        success: true,
        action,
        result
      });
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('OpenAI request failed')) {
        return next(new HttpError(502, error.message));
      }
      return next(error);
    }
  });

  return router;
};
