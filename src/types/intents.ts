export const SUPPORTED_INTENTS = [
  'create_issue',
  'comment_issue',
  'assign_issue',
  'create_pull_request',
  'create_branch'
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

export interface CreateBranchIntent extends BaseIntent {
  type: 'create_branch';
  branch: string;
  from?: string;
}

export type GitHubIntent =
  | CreateIssueIntent
  | CommentIssueIntent
  | AssignIssueIntent
  | CreatePullRequestIntent
  | CreateBranchIntent;

export interface ParseResult {
  success: boolean;
  intent?: GitHubIntent;
  errors?: string[];
}
