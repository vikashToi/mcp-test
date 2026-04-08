import { Router } from 'express';

const pageHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Automation UI</title>
    <style>
      :root {
        --bg: #f4f8ff;
        --bg-2: #e9f2ff;
        --card: #ffffff;
        --ink: #10203a;
        --muted: #59708f;
        --line: #d7e4f5;
        --brand: #0060f6;
        --brand-hover: #004ecc;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100vh;
        color: var(--ink);
        font-family: "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif;
        background:
          radial-gradient(circle at 10% 10%, rgba(0, 96, 246, 0.12), transparent 40%),
          radial-gradient(circle at 85% 20%, rgba(24, 163, 117, 0.12), transparent 45%),
          linear-gradient(180deg, var(--bg), var(--bg-2));
      }

      .shell {
        max-width: 920px;
        margin: 0 auto;
        padding: 24px 16px 40px;
      }

      .hero {
        margin-bottom: 16px;
      }

      h1 {
        margin: 0;
        font-size: 30px;
      }

      .hero p {
        margin: 8px 0 0;
        color: var(--muted);
      }

      .card {
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 14px;
        box-shadow: 0 14px 32px rgba(16, 32, 58, 0.08);
        padding: 16px;
      }

      label {
        display: block;
        margin: 0 0 8px;
        font-weight: 600;
      }

      textarea {
        width: 100%;
        min-height: 130px;
        border: 1px solid var(--line);
        border-radius: 10px;
        padding: 12px;
        font: inherit;
        resize: vertical;
      }

      .controls {
        margin-top: 12px;
        display: grid;
        gap: 10px;
        grid-template-columns: 1fr;
      }

      button {
        border: 0;
        border-radius: 10px;
        padding: 12px;
        font: inherit;
        font-weight: 700;
        color: #fff;
        background: var(--brand);
        cursor: pointer;
      }

      button:hover {
        background: var(--brand-hover);
      }

      button:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }

      .hint {
        margin: 6px 0 0;
        color: var(--muted);
        font-size: 13px;
      }

      .out {
        margin-top: 14px;
      }

      .out pre {
        margin: 0;
        background: #0b1220;
        color: #d8e2ff;
        border-radius: 10px;
        border: 1px solid #1d2a44;
        min-height: 180px;
        padding: 12px;
        overflow: auto;
        white-space: pre-wrap;
        word-wrap: break-word;
      }
    </style>
  </head>
  <body>
    <main class="shell">
      <header class="hero">
        <h1>GitHub Automation UI</h1>
        <p>Describe what you want to do. The API resolves intent and executes the GitHub action.</p>
      </header>

      <section class="card">
        <label for="prompt">Automation Request</label>
        <textarea id="prompt" placeholder="Example: assign issue 42 to vikash">create issue for login button fails on Safari</textarea>
        <p class="hint">Endpoint: <code>POST /api/automate</code></p>
        <div class="controls">
          <button id="runBtn">Run Automation</button>
        </div>

        <div class="out">
          <pre id="output">Ready.</pre>
        </div>
      </section>
    </main>

    <script>
      const promptInput = document.getElementById('prompt');
      const runBtn = document.getElementById('runBtn');
      const output = document.getElementById('output');

      const setOutput = (value) => {
        output.textContent = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
      };

      runBtn.addEventListener('click', async () => {
        const text = promptInput.value.trim();
        if (!text) {
          setOutput({ success: false, error: 'Please enter a request.' });
          return;
        }

        runBtn.disabled = true;
        setOutput('Resolving intent and executing action...');
        try {
          const response = await fetch('/api/automate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
          });

          const json = await response.json();
          setOutput(json);
        } catch (error) {
          setOutput({
            success: false,
            error: error instanceof Error ? error.message : String(error)
          });
        } finally {
          runBtn.disabled = false;
        }
      });
    </script>
  </body>
</html>`;

export const createAutomationUiRouter = (): Router => {
  const router = Router();

  router.get('/automate-ui', (_req, res) => {
    return res.type('html').send(pageHtml);
  });

  return router;
};
