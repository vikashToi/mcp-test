export const parserExamples = [
  {
    input: 'Create a bug for mobile login failure',
    expected: {
      type: 'create_issue',
      title: 'mobile login failure',
      labels: ['bug']
    }
  },
  {
    input: 'Assign issue 42 to vikash',
    expected: {
      type: 'assign_issue',
      issueNumber: 42,
      assignee: 'vikash'
    }
  },
  {
    input: 'Comment on issue 18 that QA has reproduced it',
    expected: {
      type: 'comment_issue',
      issueNumber: 18,
      comment: 'QA has reproduced it'
    }
  },
  {
    input: 'Open a PR from feature/login-fix to main',
    expected: {
      type: 'create_pull_request',
      head: 'feature/login-fix',
      base: 'main',
      title: 'Merge feature/login-fix into main'
    }
  },
  {
    input: 'Create branch feature/login-fix from main',
    expected: {
      type: 'create_branch',
      branch: 'feature/login-fix',
      from: 'main'
    }
  }
] as const;
