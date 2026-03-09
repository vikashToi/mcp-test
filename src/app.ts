import express from 'express';
import { createAutomationRouter } from './routes/automation-routes.js';
import { RuleBasedIntentParser } from './parser/intent-parser.js';
import { IntentExecutor } from './services/intent-executor.js';
import { OctokitGitHubService } from './services/github-service.js';
import { errorHandler } from './middleware/error-handler.js';
import type { AppEnv } from './config/env.js';

export const createApp = (env: AppEnv) => {
  const app = express();
  app.use(express.json());

  const parser = new RuleBasedIntentParser();
  const executor = new IntentExecutor(
    new OctokitGitHubService({
      token: env.GITHUB_TOKEN,
      owner: env.GITHUB_OWNER,
      repo: env.GITHUB_REPO
    })
  );

  app.use('/api', createAutomationRouter({ parser, executor }));
  app.use(errorHandler);

  return app;
};
