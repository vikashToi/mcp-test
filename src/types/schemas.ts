import { z } from 'zod';

const createIssueIntentSchema = z.object({
  type: z.literal('create_issue'),
  title: z.string().min(1),
  body: z.string().optional(),
  labels: z.array(z.string().min(1)).optional()
});

const commentIssueIntentSchema = z.object({
  type: z.literal('comment_issue'),
  issueNumber: z.number().int().positive(),
  comment: z.string().min(1)
});

const assignIssueIntentSchema = z.object({
  type: z.literal('assign_issue'),
  issueNumber: z.number().int().positive(),
  assignee: z.string().min(1)
});

const createPullRequestIntentSchema = z.object({
  type: z.literal('create_pull_request'),
  head: z.string().min(1),
  base: z.string().min(1),
  title: z.string().min(1).optional(),
  body: z.string().optional()
});

const createBranchIntentSchema = z.object({
  type: z.literal('create_branch'),
  branch: z.string().min(1),
  from: z.string().min(1).optional()
});

const deleteIssueIntentSchema = z.object({
  type: z.literal('delete_issue'),
  issueNumber: z.number().int().positive()
});

export const gitHubIntentSchema = z.discriminatedUnion('type', [
  createIssueIntentSchema,
  commentIssueIntentSchema,
  assignIssueIntentSchema,
  createPullRequestIntentSchema,
  createBranchIntentSchema
]);

export const automationActionSchema = z.discriminatedUnion('type', [
  createIssueIntentSchema,
  commentIssueIntentSchema,
  assignIssueIntentSchema,
  createPullRequestIntentSchema,
  createBranchIntentSchema,
  deleteIssueIntentSchema
]);

export const parseRequestSchema = z.object({
  text: z.string().min(1)
});

export const automateRequestSchema = parseRequestSchema;

export const executeRequestSchema = z.object({
  intent: gitHubIntentSchema
});

export type GitHubIntentSchema = z.infer<typeof gitHubIntentSchema>;
export type AutomationActionSchema = z.infer<typeof automationActionSchema>;
