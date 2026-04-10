import { OrchestratorState, PublishedCaseResult, getStateTarget } from "../core/published-state";

interface RenderAssets {
  cspSource?: string;
  nonce?: string;
  resetCssUri?: string;
  panelCssUri?: string;
  scriptUri?: string;
  timeoutSeconds?: number;
  testDiscoveryDescription?: string;
}

type PanelState = OrchestratorState | { kind: "idle"; target: { sourceFile: string }; cases: [] };

export function renderPanelHtml(state: PanelState, assets: RenderAssets = {}): string {
  const resolvedState = state ?? { kind: "idle", target: { sourceFile: "No file yet" }, cases: [] };
  const sourceFile = resolvedState?.target?.sourceFile ?? "No file yet";
  const timeoutSeconds = resolveTimeoutSeconds(assets.timeoutSeconds);
  const testDiscoveryDescription = assets.testDiscoveryDescription ?? 'Look under "tests" using *.in -> {{caseName}}.out.';

  return `<!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta
          http-equiv="Content-Security-Policy"
          content="${buildCsp(assets)}"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        ${renderStyles(assets)}
        <title>Sample Judge Viewer</title>
      </head>
      <body>
        <div class="shell">
          <header class="page-header">
            <div class="header-main">
              <p class="eyebrow">Latest Run</p>
              <h1 title="${escapeHtml(sourceFile)}">${escapeHtml(sourceFile)}</h1>
              <label class="timeout-control" for="timeout-seconds">
                <span class="timeout-label">Timeout</span>
                <div class="timeout-input-wrap">
                  <input id="timeout-seconds" type="number" min="1" step="1" value="${timeoutSeconds}" />
                  <span class="timeout-unit">s</span>
                  <div class="timeout-stepper" aria-hidden="true">
                    <button id="timeout-increment" type="button" class="timeout-step timeout-step-up" tabindex="-1">+</button>
                    <button id="timeout-decrement" type="button" class="timeout-step timeout-step-down" tabindex="-1">-</button>
                  </div>
                </div>
              </label>
            </div>
            <div class="header-actions">
              <button id="run-now" type="button">Run Now</button>
            </div>
          </header>
          <main>${renderBody(resolvedState, timeoutSeconds, testDiscoveryDescription)}</main>
        </div>
        ${renderScript(assets)}
      </body>
    </html>
  `;
}

function renderBody(state: PanelState, timeoutSeconds: number, testDiscoveryDescription: string): string {
  switch (state.kind) {
    case "running":
      return renderMessageCard("Running...", `Executing sample tests for the latest saved file. Timeout: ${timeoutSeconds}s.`);
    case "no_tests":
      return `${renderMessageCard("No tests found", testDiscoveryDescription)}${renderAddCaseAction(state)}`;
    case "error":
      return `${renderErrorCard(state)}${renderAddCaseAction(state)}`;
    case "success":
      return renderSuccessBody(state);
    default:
      return renderMessageCard("Ready", "Save a supported file or use Run Now to execute the latest sample tests.");
  }
}

function renderSuccessBody(state: Extract<PanelState, { kind: "success" }>): string {
  const casesHtml =
    state.cases.length === 0
      ? `<section class="message-card"><p>No test cases were captured.</p></section>`
      : state.cases.map((testCase) => renderCase(testCase)).join("");

  return `
    <section class="summary-card">
      <p class="eyebrow">Summary</p>
      <h2>${state.summary.passed}/${state.summary.total} passed</h2>
    </section>
    <section class="cases">${casesHtml}</section>
    ${renderAddCaseAction(state)}
  `;
}

function renderCase(testCase: PublishedCaseResult): string {
  const duration = typeof testCase.durationMs === "number" ? `${testCase.durationMs} ms` : "";
  const exitCode =
    typeof testCase.exitCode === "number" ? `<span class="meta-item">exit ${testCase.exitCode}</span>` : "";
  const stderrSection = testCase.stderr
    ? `
      <details class="stderr" ${testCase.status === "failed" ? "open" : ""}>
        <summary>stderr</summary>
        <pre>${escapeHtml(testCase.stderr)}</pre>
      </details>
    `
    : "";

  return `
    <article class="case ${testCase.status}">
      <div class="case-header">
        <div>
          <h2>${escapeHtml(testCase.name)}</h2>
          <p class="case-status ${testCase.status}">${testCase.status}</p>
        </div>
        <div class="case-meta">
          ${duration ? `<span class="meta-item">${escapeHtml(duration)}</span>` : ""}
          ${exitCode}
        </div>
      </div>
      <div class="grid">
        ${renderEditableStream("Input", testCase.input, testCase.inputFile, `${testCase.name}-input`)}
        ${renderEditableStream("Output", testCase.expected, testCase.outputFile, `${testCase.name}-output`)}
        ${renderReadonlyStream("Stdout", testCase.stdout)}
      </div>
      ${stderrSection}
    </article>
  `;
}

function renderEditableStream(title: string, value: string, filePath: string, editorId: string): string {
  return `
    <section class="stream editable-stream">
      <div class="stream-header">
        <h3>${escapeHtml(title)}</h3>
        <button
          type="button"
          class="stream-edit"
          data-action="toggle-editor"
          data-editor-id="${escapeHtml(editorId)}"
          data-file-path="${escapeHtml(filePath)}"
        >
          Edit
        </button>
      </div>
      <textarea id="${escapeHtml(editorId)}" class="stream-editor" readonly>${escapeHtml(value)}</textarea>
    </section>
  `;
}

function renderReadonlyStream(title: string, value: string): string {
  return `
    <section class="stream">
      <h3>${escapeHtml(title)}</h3>
      <pre>${escapeHtml(value)}</pre>
    </section>
  `;
}

function renderErrorCard(state: Extract<PanelState, { kind: "error" }>): string {
  const stage = state.stage ? `<p class="meta-line">Stage: ${escapeHtml(String(state.stage))}</p>` : "";
  const message = state.message ? escapeHtml(String(state.message)) : "Unexpected error";

  return `
    <section class="message-card error">
      <p class="eyebrow">Run Failed</p>
      <h2>${message}</h2>
      ${stage}
    </section>
  `;
}

function renderMessageCard(title: string, message: string): string {
  return `
    <section class="message-card">
      <p class="eyebrow">Viewer</p>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(message)}</p>
    </section>
  `;
}

function renderAddCaseAction(state: PanelState): string {
  const target = getStateTarget(state);
  if (!target) {
    return "";
  }

  const caseNames =
    state.kind === "success"
      ? state.cases.map((testCase) => testCase.name)
      : [];

  return `
    <section class="panel-action-bar">
      <button id="add-case" type="button" data-existing-cases="${escapeHtml(JSON.stringify(caseNames))}">
        + Add Test Case
      </button>
    </section>
  `;
}

function renderStyles(assets: RenderAssets): string {
  return [assets.resetCssUri, assets.panelCssUri]
    .filter((value): value is string => Boolean(value))
    .map((href) => `<link rel="stylesheet" href="${href}" />`)
    .join("\n");
}

function renderScript(assets: RenderAssets): string {
  if (!assets.scriptUri || !assets.nonce) {
    return "";
  }

  return `<script nonce="${assets.nonce}" src="${assets.scriptUri}"></script>`;
}

function buildCsp(assets: RenderAssets): string {
  const cspSource = assets.cspSource ?? "";
  const imagePolicy = cspSource ? `${cspSource} https: data:` : "https: data:";
  const scriptPolicy = assets.nonce ? `'nonce-${assets.nonce}'` : "'unsafe-inline'";
  const stylePolicy = cspSource || "'unsafe-inline'";

  return `default-src 'none'; img-src ${imagePolicy}; style-src ${stylePolicy}; script-src ${scriptPolicy};`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveTimeoutSeconds(timeoutSeconds?: number): number {
  if (typeof timeoutSeconds !== "number" || !Number.isFinite(timeoutSeconds)) {
    return 10;
  }

  return Math.max(1, Math.round(timeoutSeconds));
}
