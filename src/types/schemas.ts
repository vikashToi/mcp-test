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

export const gitHubIntentSchema = z.discriminatedUnion('type', [
  createIssueIntentSchema,
  commentIssueIntentSchema,
  assignIssueIntentSchema,
  createPullRequestIntentSchema
]);

export const parseRequestSchema = z.object({
  text: z.string().min(1)
});

export const executeRequestSchema = z.object({
  intent: gitHubIntentSchema
});

export type GitHubIntentSchema = z.infer<typeof gitHubIntentSchema>;
