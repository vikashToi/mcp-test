import express from 'express';
import { createAutomationRouter } from './routes/automation-routes.js';
import { createAutomationUiRouter } from './routes/automation-ui-routes.js';
import { createMcpClientRouter } from './routes/mcp-client-routes.js';
import { IntentExecutor } from './services/intent-executor.js';
import { OctokitGitHubService } from './services/github-service.js';
import { errorHandler } from './middleware/error-handler.js';
import type { AppEnv } from './config/env.js';
import { OpenAIIntentResolver } from './services/openai-intent-resolver.js';
import { HybridIntentResolver, RuleBasedIntentResolver } from './services/rule-based-intent-resolver.js';

export const createApp = (env: AppEnv) => {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    return res.json({ success: true, status: 'ok' });
  });

  const fallbackResolver = new RuleBasedIntentResolver();
  const openAiResolver = env.OPENAI_API_KEY
    ? new OpenAIIntentResolver({
        apiKey: env.OPENAI_API_KEY,
        model: env.OPENAI_MODEL
      })
    : undefined;
  const resolver = new HybridIntentResolver(fallbackResolver, openAiResolver);
  const executor = new IntentExecutor(
    new OctokitGitHubService({
      token: env.GITHUB_TOKEN,
      owner: env.GITHUB_OWNER,
      repo: env.GITHUB_REPO
    })
  );

  app.use('/api', createAutomationRouter({ resolver, executor }));
  app.use(createAutomationUiRouter());
  app.use(createMcpClientRouter());
  app.use(errorHandler);

  return app;
};
