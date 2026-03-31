import type { GitHubIntent } from '../types/intents.js';
import type { GitHubService } from './github-service.js';

export class IntentExecutor {
  constructor(private readonly gitHubService: GitHubService) {}

  execute(intent: GitHubIntent): Promise<Record<string, unknown>> {
    return this.gitHubService.execute(intent);
  }

  deleteIssue(issueNumber: number): Promise<Record<string, unknown>> {
    return this.gitHubService.deleteIssue(issueNumber);
  }
}
