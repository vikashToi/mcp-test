import { RuleBasedIntentParser } from '../parser/intent-parser.js';
import { automationActionSchema, type AutomationActionSchema } from '../types/schemas.js';
import type { IntentResolver } from './openai-intent-resolver.js';

const deleteIssuePattern = /^(?:delete|remove|close)\s+issue\s*#?(\d+)$/i;

export class RuleBasedIntentResolver implements IntentResolver {
  private readonly parser = new RuleBasedIntentParser();

  async resolve(text: string): Promise<AutomationActionSchema> {
    const deleteMatch = deleteIssuePattern.exec(text.trim());
    if (deleteMatch) {
      return automationActionSchema.parse({
        type: 'delete_issue',
        issueNumber: Number(deleteMatch[1])
      });
    }

    const parsed = this.parser.parse(text);
    if (!parsed.success || !parsed.intent) {
      throw new Error(
        'Unable to resolve action from text. Try phrases like: "create issue ...", "assign issue 42 to user", "comment on issue 18 ...", "open PR from branch to main", "create branch feature-x from main", or "delete issue 42".'
      );
    }

    return automationActionSchema.parse(parsed.intent);
  }
}

export class HybridIntentResolver implements IntentResolver {
  constructor(
    private readonly fallbackResolver: IntentResolver,
    private readonly primaryResolver?: IntentResolver
  ) {}

  async resolve(text: string): Promise<AutomationActionSchema> {
    if (!this.primaryResolver) {
      return this.fallbackResolver.resolve(text);
    }

    try {
      return await this.primaryResolver.resolve(text);
    } catch {
      return this.fallbackResolver.resolve(text);
    }
  }
}
