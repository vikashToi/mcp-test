import { describe, expect, it } from 'vitest';
import { RuleBasedIntentParser } from '../src/parser/intent-parser.js';
import { parserExamples } from '../src/parser/examples.js';

describe('RuleBasedIntentParser', () => {
  const parser = new RuleBasedIntentParser();

  it('parses documented examples', () => {
    for (const example of parserExamples) {
      const result = parser.parse(example.input);
      expect(result.success).toBe(true);
      expect(result.intent).toEqual(example.expected);
    }
  });

  it('returns error for unsupported text', () => {
    const result = parser.parse('Show me open pull requests');
    expect(result.success).toBe(false);
    expect(result.errors?.length).toBeGreaterThan(0);
  });
});
