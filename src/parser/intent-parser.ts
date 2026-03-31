import { ParseResult, type GitHubIntent } from '../types/intents.js';

export interface IntentParser {
  parse(input: string): ParseResult;
}

const normalizeInput = (text: string): string =>
  text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .toLowerCase();

const cleanQuoted = (value: string): string =>
  value.replace(/^['"]|['"]$/g, '').trim();

export class RuleBasedIntentParser implements IntentParser {
  parse(input: string): ParseResult {
    const original = input.trim();
    const normalized = normalizeInput(input);

    const createIssue = this.matchCreateIssue(normalized, original);
    if (createIssue) {
      return { success: true, intent: createIssue };
    }

    const assignIssue = this.matchAssignIssue(normalized, original);
    if (assignIssue) {
      return { success: true, intent: assignIssue };
    }

    const commentIssue = this.matchCommentIssue(normalized, original);
    if (commentIssue) {
      return { success: true, intent: commentIssue };
    }

    const createPullRequest = this.matchCreatePullRequest(normalized, original);
    if (createPullRequest) {
      return { success: true, intent: createPullRequest };
    }

    const createBranch = this.matchCreateBranch(normalized, original);
    if (createBranch) {
      return { success: true, intent: createBranch };
    }

    return {
      success: false,
      errors: [
        'Unable to parse intent from text. Supported intents: create_issue, comment_issue, assign_issue, create_pull_request, create_branch.'
      ]
    };
  }

  private matchCreateIssue(normalized: string, original: string): GitHubIntent | null {
    const pattern = /^(?:create|open) (?:a )?(?:bug|issue)(?: titled)?(?: for)? (.+)$/i;
    const match = pattern.exec(original);
    if (!match) {
      return null;
    }

    const title = cleanQuoted(match[1]);
    if (!title) {
      return null;
    }

    const labels = /\bbug\b/.test(normalized) ? ['bug'] : undefined;

    return {
      type: 'create_issue',
      title,
      labels
    };
  }

  private matchAssignIssue(normalized: string, original: string): GitHubIntent | null {
    const pattern = /^(?:assign|set) issue\s*#?(\d+)\s*(?:to)?\s*([a-zA-Z0-9-]+)$/i;
    const match = pattern.exec(original);
    if (!match) {
      return null;
    }

    return {
      type: 'assign_issue',
      issueNumber: Number(match[1]),
      assignee: match[2]
    };
  }

  private matchCommentIssue(normalized: string, original: string): GitHubIntent | null {
    const pattern =
      /^(?:comment on|add comment to|comment issue|comment) issue\s*#?(\d+)\s*(?:that|saying|with)?\s*(.+)$/i;
    const match = pattern.exec(original);
    if (!match) {
      return null;
    }

    const comment = cleanQuoted(match[2]);
    if (!comment) {
      return null;
    }

    return {
      type: 'comment_issue',
      issueNumber: Number(match[1]),
      comment
    };
  }

  private matchCreatePullRequest(normalized: string, original: string): GitHubIntent | null {
    const pattern =
      /^(?:open|create) (?:a )?(?:pr|pull request) from\s+([^\s]+)\s+to\s+([^\s]+)(?:\s+titled\s+(.+))?$/i;
    const match = pattern.exec(original);
    if (!match) {
      return null;
    }

    const head = cleanQuoted(match[1]);
    const base = cleanQuoted(match[2]);
    const parsedTitle = match[3] ? cleanQuoted(match[3]) : undefined;

    return {
      type: 'create_pull_request',
      head,
      base,
      title: parsedTitle ?? `Merge ${head} into ${base}`
    };
  }

  private matchCreateBranch(normalized: string, original: string): GitHubIntent | null {
    const pattern =
      /^(?:create|open)\s+(?:a\s+)?branch\s+([^\s]+)(?:\s+from\s+([^\s]+))?$/i;
    const match = pattern.exec(original);
    if (!match) {
      return null;
    }

    const branch = cleanQuoted(match[1]);
    const from = match[2] ? cleanQuoted(match[2]) : undefined;

    return {
      type: 'create_branch',
      branch,
      from
    };
  }
}
