import { z } from 'zod';
import { automationActionSchema, type AutomationActionSchema } from '../types/schemas.js';

export interface IntentResolver {
  resolve(text: string): Promise<AutomationActionSchema>;
}

interface OpenAIIntentResolverConfig {
  apiKey: string;
  model: string;
}

const chatCompletionResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().min(1)
        })
      })
    )
    .min(1)
});

export class OpenAIIntentResolver implements IntentResolver {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(config: OpenAIIntentResolverConfig) {
    this.apiKey = config.apiKey;
    this.model = config.model;
  }

  async resolve(text: string): Promise<AutomationActionSchema> {
    let response: Response;
    try {
      response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0,
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'automation_action',
              strict: true,
              schema: {
                type: 'object',
                oneOf: [
                  {
                    type: 'object',
                    properties: {
                      type: { const: 'create_issue' },
                      title: { type: 'string' },
                      body: { type: 'string' },
                      labels: {
                        type: 'array',
                        items: { type: 'string' }
                      }
                    },
                    required: ['type', 'title'],
                    additionalProperties: false
                  },
                  {
                    type: 'object',
                    properties: {
                      type: { const: 'comment_issue' },
                      issueNumber: { type: 'integer', minimum: 1 },
                      comment: { type: 'string' }
                    },
                    required: ['type', 'issueNumber', 'comment'],
                    additionalProperties: false
                  },
                  {
                    type: 'object',
                    properties: {
                      type: { const: 'assign_issue' },
                      issueNumber: { type: 'integer', minimum: 1 },
                      assignee: { type: 'string' }
                    },
                    required: ['type', 'issueNumber', 'assignee'],
                    additionalProperties: false
                  },
                  {
                    type: 'object',
                    properties: {
                      type: { const: 'create_pull_request' },
                      head: { type: 'string' },
                      base: { type: 'string' },
                      title: { type: 'string' },
                      body: { type: 'string' }
                    },
                    required: ['type', 'head', 'base'],
                    additionalProperties: false
                  },
                  {
                    type: 'object',
                    properties: {
                      type: { const: 'create_branch' },
                      branch: { type: 'string' },
                      from: { type: 'string' }
                    },
                    required: ['type', 'branch'],
                    additionalProperties: false
                  },
                  {
                    type: 'object',
                    properties: {
                      type: { const: 'delete_issue' },
                      issueNumber: { type: 'integer', minimum: 1 }
                    },
                    required: ['type', 'issueNumber'],
                    additionalProperties: false
                  }
                ]
              }
            }
          },
          messages: [
            {
              role: 'system',
              content:
                'You map user text to exactly one GitHub automation action. Use only the provided schema and never include extra fields.'
            },
            {
              role: 'user',
              content: text
            }
          ]
        })
      });
    } catch (error) {
      const causeCode = error instanceof Error ? (error as { cause?: { code?: string } }).cause?.code : undefined;
      if (causeCode === 'SELF_SIGNED_CERT_IN_CHAIN') {
        throw new Error(
          'OpenAI TLS handshake failed (SELF_SIGNED_CERT_IN_CHAIN). Trust your network root CA and run with NODE_EXTRA_CA_CERTS=/path/to/corporate-ca.pem.'
        );
      }
      throw error;
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI request failed (${response.status}): ${errorText}`);
    }

    const json = await response.json();
    const parsedCompletion = chatCompletionResponseSchema.parse(json);
    const content = parsedCompletion.choices[0]?.message.content;

    const action = JSON.parse(content);
    return automationActionSchema.parse(action);
  }
}
