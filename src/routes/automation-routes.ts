import { Router } from 'express';
import { parseRequestSchema, executeRequestSchema, gitHubIntentSchema } from '../types/schemas.js';
import type { IntentParser } from '../parser/intent-parser.js';
import { HttpError } from '../middleware/error-handler.js';
import { IntentExecutor } from '../services/intent-executor.js';

interface AutomationRouterDeps {
  parser: IntentParser;
  executor: IntentExecutor;
}

export const createAutomationRouter = ({ parser, executor }: AutomationRouterDeps): Router => {
  const router = Router();

  router.post('/parse', (req, res, next) => {
    try {
      const { text } = parseRequestSchema.parse(req.body);
      const parseResult = parser.parse(text);

      if (!parseResult.success) {
        throw new HttpError(400, 'Unable to parse intent', parseResult.errors);
      }

      const validatedIntent = gitHubIntentSchema.parse(parseResult.intent);

      return res.json({
        success: true,
        intent: validatedIntent
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/execute', async (req, res, next) => {
    try {
      const parsed = executeRequestSchema.parse(req.body);
      const result = await executor.execute(parsed.intent);

      return res.json({
        success: true,
        result
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/interpret-and-execute', async (req, res, next) => {
    try {
      const { text } = parseRequestSchema.parse(req.body);
      const parseResult = parser.parse(text);

      if (!parseResult.success || !parseResult.intent) {
        throw new HttpError(400, 'Unable to parse intent', parseResult.errors);
      }

      const validatedIntent = gitHubIntentSchema.parse(parseResult.intent);
      const result = await executor.execute(validatedIntent);

      return res.json({
        success: true,
        intent: validatedIntent,
        result
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
};
