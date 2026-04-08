import { Router } from 'express';
import { z } from 'zod';
import { McpStdioClient } from '../services/mcp-stdio-client.js';

const callToolSchema = z.object({
  name: z.string().min(1),
  args: z.record(z.string(), z.unknown()).default({})
});

const pageHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MCP Client UI</title>
    <style>
      :root {
        --bg: #f7f9fc;
        --card: #ffffff;
        --ink: #0f172a;
        --muted: #64748b;
        --line: #dbe3ef;
        --brand: #0b5fff;
        --brand-ink: #ffffff;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        font-family: "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif;
        color: var(--ink);
        background:
          radial-gradient(circle at top right, rgba(11, 95, 255, 0.12), transparent 50%),
          radial-gradient(circle at bottom left, rgba(16, 185, 129, 0.1), transparent 55%),
          var(--bg);
      }
      .container {
        max-width: 980px;
        margin: 0 auto;
        padding: 24px;
      }
      .header {
        margin-bottom: 16px;
      }
      .header h1 {
        margin: 0;
        font-size: 28px;
      }
      .header p {
        margin: 8px 0 0;
        color: var(--muted);
      }
      .grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 16px;
      }
      @media (min-width: 940px) {
        .grid {
          grid-template-columns: 1fr 1fr;
        }
      }
      .card {
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 14px;
        padding: 16px;
        box-shadow: 0 10px 26px rgba(15, 23, 42, 0.06);
      }
      .card h2 {
        margin: 0 0 12px;
        font-size: 18px;
      }
      .stack {
        display: grid;
        gap: 10px;
      }
      label {
        font-size: 13px;
        color: var(--muted);
      }
      select,
      textarea,
      button {
        width: 100%;
        border-radius: 10px;
        border: 1px solid var(--line);
        font: inherit;
      }
      select,
      textarea {
        padding: 10px 12px;
        background: #fff;
      }
      textarea {
        min-height: 148px;
        resize: vertical;
      }
      button {
        padding: 10px 12px;
        background: var(--brand);
        color: var(--brand-ink);
        border: 0;
        cursor: pointer;
        font-weight: 600;
      }
      button.secondary {
        background: #e2e8f0;
        color: #1e293b;
      }
      button:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .out {
        white-space: pre-wrap;
        background: #0b1020;
        color: #d6deff;
        border-radius: 10px;
        border: 1px solid #1f2a44;
        padding: 12px;
        min-height: 210px;
        overflow: auto;
        font-size: 13px;
      }
      .hint {
        font-size: 12px;
        color: var(--muted);
      }
    </style>
  </head>
  <body>
    <div class="container">
      <header class="header">
        <h1>MCP Client UI</h1>
        <p>Connects to your local MCP server over stdio and executes tools.</p>
      </header>

      <div class="grid">
        <section class="card">
          <h2>Tool Call</h2>
          <div class="stack">
            <div class="row">
              <button id="refreshBtn" class="secondary">Refresh Tools</button>
              <button id="runBtn">Run Tool</button>
            </div>

            <label for="toolSelect">Tool</label>
            <select id="toolSelect"></select>

            <label for="argsInput">Arguments (JSON object)</label>
            <textarea id="argsInput">{}</textarea>
            <p class="hint">Tip: pick a tool to auto-fill a basic payload template.</p>
          </div>
        </section>

        <section class="card">
          <h2>Output</h2>
          <div id="output" class="out"></div>
        </section>
      </div>
    </div>

    <script>
      const toolSelect = document.getElementById('toolSelect');
      const argsInput = document.getElementById('argsInput');
      const output = document.getElementById('output');
      const refreshBtn = document.getElementById('refreshBtn');
      const runBtn = document.getElementById('runBtn');
      const toolSchemas = new Map();

      const setOutput = (value) => {
        output.textContent = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
      };

      const buildTemplateFromSchema = (schema) => {
        if (!schema || typeof schema !== 'object') {
          return {};
        }
        const properties = schema.properties ?? {};
        const required = Array.isArray(schema.required) ? schema.required : [];
        const payload = {};

        for (const name of required) {
          const prop = properties[name] ?? {};
          const type = prop.type;
          if (type === 'integer' || type === 'number') payload[name] = 1;
          else if (type === 'array') payload[name] = [];
          else if (type === 'boolean') payload[name] = true;
          else payload[name] = '';
        }
        return payload;
      };

      const loadTools = async () => {
        refreshBtn.disabled = true;
        runBtn.disabled = true;
        setOutput('Loading tools...');
        try {
          const response = await fetch('/api/mcp/tools');
          const json = await response.json();
          if (!response.ok || !json.success) {
            throw new Error(json.error ?? 'Failed to load tools');
          }

          toolSelect.innerHTML = '';
          toolSchemas.clear();
          for (const tool of json.tools) {
            const option = document.createElement('option');
            option.value = tool.name;
            option.textContent = tool.name + ' - ' + (tool.description ?? '');
            toolSelect.appendChild(option);
            toolSchemas.set(tool.name, tool.inputSchema ?? {});
          }

          if (json.tools.length > 0) {
            const firstName = json.tools[0].name;
            const template = buildTemplateFromSchema(toolSchemas.get(firstName));
            argsInput.value = JSON.stringify(template, null, 2);
          } else {
            argsInput.value = '{}';
          }

          setOutput({ success: true, tools: json.tools.map((tool) => tool.name) });
          runBtn.disabled = json.tools.length === 0;
        } catch (error) {
          setOutput({ success: false, error: error instanceof Error ? error.message : String(error) });
        } finally {
          refreshBtn.disabled = false;
        }
      };

      toolSelect.addEventListener('change', () => {
        const schema = toolSchemas.get(toolSelect.value);
        const template = buildTemplateFromSchema(schema);
        argsInput.value = JSON.stringify(template, null, 2);
      });

      refreshBtn.addEventListener('click', loadTools);

      runBtn.addEventListener('click', async () => {
        const name = toolSelect.value;
        if (!name) {
          setOutput({ success: false, error: 'Select a tool first.' });
          return;
        }

        let args;
        try {
          args = JSON.parse(argsInput.value || '{}');
          if (!args || typeof args !== 'object' || Array.isArray(args)) {
            throw new Error('Arguments must be a JSON object');
          }
        } catch (error) {
          setOutput({ success: false, error: 'Invalid JSON: ' + (error instanceof Error ? error.message : String(error)) });
          return;
        }

        runBtn.disabled = true;
        setOutput('Calling tool...');
        try {
          const response = await fetch('/api/mcp/call', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, args })
          });
          const json = await response.json();
          setOutput(json);
        } catch (error) {
          setOutput({ success: false, error: error instanceof Error ? error.message : String(error) });
        } finally {
          runBtn.disabled = false;
        }
      });

      loadTools();
    </script>
  </body>
</html>`;

export const createMcpClientRouter = (): Router => {
  const router = Router();
  const client = new McpStdioClient();

  router.get('/mcp-client', (_req, res) => {
    return res.type('html').send(pageHtml);
  });

  router.get('/api/mcp/tools', async (_req, res, next) => {
    try {
      const tools = await client.listTools();
      return res.json({
        success: true,
        tools
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/api/mcp/call', async (req, res, next) => {
    try {
      const { name, args } = callToolSchema.parse(req.body);
      const result = await client.callTool(name, args);
      return res.json({
        success: true,
        result
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
};
