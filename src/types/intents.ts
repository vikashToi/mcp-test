export const SUPPORTED_INTENTS = [
  'create_issue',
  'comment_issue',
  'assign_issue',
  'create_pull_request'
] as const;

export type IntentType = (typeof SUPPORTED_INTENTS)[number];

interface BaseIntent {
  type: IntentType;
}

export interface CreateIssueIntent extends BaseIntent {
  type: 'create_issue';
  title: string;
  body?: string;
  labels?: string[];
}

export interface CommentIssueIntent extends BaseIntent {
  type: 'comment_issue';
  issueNumber: number;
  comment: string;
}

export interface AssignIssueIntent extends BaseIntent {
  type: 'assign_issue';
  issueNumber: number;
  assignee: string;
}

export interface CreatePullRequestIntent extends BaseIntent {
  type: 'create_pull_request';
  head: string;
  base: string;
  title?: string;
  body?: string;
}

export type GitHubIntent =
  | CreateIssueIntent
  | CommentIssueIntent
  | AssignIssueIntent
  | CreatePullRequestIntent;

export interface ParseResult {
  success: boolean;
  intent?: GitHubIntent;
  errors?: string[];
}
