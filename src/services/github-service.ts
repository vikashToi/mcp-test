import { Octokit } from '@octokit/rest';
import type {
  AssignIssueIntent,
  CommentIssueIntent,
  CreateIssueIntent,
  CreatePullRequestIntent,
  GitHubIntent
} from '../types/intents.js';

export interface GitHubService {
  execute(intent: GitHubIntent): Promise<Record<string, unknown>>;
}

export interface GitHubServiceConfig {
  token: string;
  owner: string;
  repo: string;
}

export class OctokitGitHubService implements GitHubService {
  private readonly octokit: Octokit;
  private readonly owner: string;
  private readonly repo: string;

  constructor(config: GitHubServiceConfig) {
    this.octokit = new Octokit({ auth: config.token });
    this.owner = config.owner;
    this.repo = config.repo;
  }

  async execute(intent: GitHubIntent): Promise<Record<string, unknown>> {
    switch (intent.type) {
      case 'create_issue':
        return this.createIssue(intent);
      case 'comment_issue':
        return this.commentIssue(intent);
      case 'assign_issue':
        return this.assignIssue(intent);
      case 'create_pull_request':
        return this.createPullRequest(intent);
      default: {
        const exhaustiveCheck: never = intent;
        throw new Error(`Unsupported intent ${(exhaustiveCheck as { type: string }).type}`);
      }
    }
  }

  private async createIssue(intent: CreateIssueIntent): Promise<Record<string, unknown>> {
    const response = await this.octokit.issues.create({
      owner: this.owner,
      repo: this.repo,
      title: intent.title,
      body: intent.body,
      labels: intent.labels
    });

    return {
      action: 'create_issue',
      issueNumber: response.data.number,
      url: response.data.html_url,
      title: response.data.title
    };
  }

  private async commentIssue(intent: CommentIssueIntent): Promise<Record<string, unknown>> {
    const response = await this.octokit.issues.createComment({
      owner: this.owner,
      repo: this.repo,
      issue_number: intent.issueNumber,
      body: intent.comment
    });

    return {
      action: 'comment_issue',
      issueNumber: intent.issueNumber,
      commentId: response.data.id,
      url: response.data.html_url
    };
  }

  private async assignIssue(intent: AssignIssueIntent): Promise<Record<string, unknown>> {
    const response = await this.octokit.issues.addAssignees({
      owner: this.owner,
      repo: this.repo,
      issue_number: intent.issueNumber,
      assignees: [intent.assignee]
    });

    return {
      action: 'assign_issue',
      issueNumber: intent.issueNumber,
      assignees: response.data.assignees?.map((assignee) => assignee.login) ?? []
    };
  }

  private async createPullRequest(intent: CreatePullRequestIntent): Promise<Record<string, unknown>> {
    const response = await this.octokit.pulls.create({
      owner: this.owner,
      repo: this.repo,
      head: intent.head,
      base: intent.base,
      title: intent.title ?? `Merge ${intent.head} into ${intent.base}`,
      body: intent.body
    });

    return {
      action: 'create_pull_request',
      pullNumber: response.data.number,
      url: response.data.html_url,
      title: response.data.title
    };
  }
}
