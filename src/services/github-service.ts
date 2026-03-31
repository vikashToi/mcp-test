import { Octokit } from '@octokit/rest';
import type {
  AssignIssueIntent,
  CommentIssueIntent,
  CreateBranchIntent,
  CreateIssueIntent,
  CreatePullRequestIntent,
  GitHubIntent
} from '../types/intents.js';

export interface GitHubService {
  execute(intent: GitHubIntent): Promise<Record<string, unknown>>;
  deleteIssue(issueNumber: number): Promise<Record<string, unknown>>;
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
      case 'create_branch':
        return this.createBranch(intent);
      default: {
        const exhaustiveCheck: never = intent;
        throw new Error(`Unsupported intent ${(exhaustiveCheck as { type: string }).type}`);
      }
    }
  }

  async deleteIssue(issueNumber: number): Promise<Record<string, unknown>> {
    const response = await this.octokit.issues.update({
      owner: this.owner,
      repo: this.repo,
      issue_number: issueNumber,
      state: 'closed'
    });

    return {
      action: 'delete_issue',
      issueNumber: response.data.number,
      state: response.data.state,
      url: response.data.html_url,
      note: 'GitHub REST API does not hard-delete issues; this endpoint closes the issue.'
    };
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

  private async createBranch(intent: CreateBranchIntent): Promise<Record<string, unknown>> {
    const sourceBranch = intent.from ?? 'main';
    const sourceRef = await this.octokit.git.getRef({
      owner: this.owner,
      repo: this.repo,
      ref: `heads/${sourceBranch}`
    });

    const createdRef = await this.octokit.git.createRef({
      owner: this.owner,
      repo: this.repo,
      ref: `refs/heads/${intent.branch}`,
      sha: sourceRef.data.object.sha
    });

    return {
      action: 'create_branch',
      branch: intent.branch,
      from: sourceBranch,
      ref: createdRef.data.ref,
      sha: createdRef.data.object.sha,
      url: createdRef.data.url
    };
  }
}
