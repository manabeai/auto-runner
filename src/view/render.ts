interface RenderAssets {
  cspSource?: string;
  nonce?: string;
  resetCssUri?: string;
  panelCssUri?: string;
  scriptUri?: string;
}

interface NormalizedCase {
  durationMs?: number;
  expected: string;
  exitCode?: number;
  name: string;
  status: "failed" | "passed";
  stderr: string;
  stdout: string;
}

export function renderPanelHtml(state: any, assets: RenderAssets = {}): string {
  const resolvedState = state ?? { kind: "idle", target: { sourceFile: "No file yet" }, cases: [] };
  const sourceFile = resolvedState?.target?.sourceFile ?? "No file yet";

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
        <title>Auto Runner Viewer</title>
      </head>
      <body>
        <div class="shell">
          <header class="page-header">
            <div>
              <p class="eyebrow">Latest Run</p>
              <h1 title="${escapeHtml(sourceFile)}">${escapeHtml(sourceFile)}</h1>
            </div>
            <button id="run-now" type="button">Run Now</button>
          </header>
          <main>${renderBody(resolvedState)}</main>
        </div>
        ${renderScript(assets)}
      </body>
    </html>
  `;
}

function renderBody(state: any): string {
  switch (state.kind) {
    case "running":
      return renderMessageCard("Running...", "Executing sample tests for the latest saved file.");
    case "no_tests":
      return renderMessageCard("No tests found", "Create a tests directory with paired .in/.out files.");
    case "error":
      return renderErrorCard(state);
    case "success":
      return renderSuccessBody(state);
    default:
      return renderMessageCard("Ready", "Save a supported file or use Run Now to execute the latest sample tests.");
  }
}

function renderSuccessBody(state: any): string {
  const cases = normalizeCases(state.cases ?? []);
  const summary = state.summary ?? {
    passed: cases.filter((testCase) => testCase.status === "passed").length,
    total: cases.length
  };

  const casesHtml =
    cases.length === 0
      ? `<section class="message-card"><p>No test cases were captured.</p></section>`
      : cases.map((testCase) => renderCase(testCase)).join("");

  return `
    <section class="summary-card">
      <p class="eyebrow">Summary</p>
      <h2>${summary.passed}/${summary.total} passed</h2>
    </section>
    <section class="cases">${casesHtml}</section>
  `;
}

function renderCase(testCase: NormalizedCase): string {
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
        <section class="stream">
          <h3>Expected</h3>
          <pre>${escapeHtml(testCase.expected)}</pre>
        </section>
        <section class="stream">
          <h3>Stdout</h3>
          <pre>${escapeHtml(testCase.stdout)}</pre>
        </section>
      </div>
      ${stderrSection}
    </article>
  `;
}

function renderErrorCard(state: any): string {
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

function normalizeCases(rawCases: any[]): NormalizedCase[] {
  return rawCases.map((testCase) => {
    const expected = String(testCase.expected ?? testCase.testCase?.expected ?? "");
    const stdout = String(testCase.stdout ?? "");
    const stderr = String(testCase.stderr ?? "");
    const exitCode = typeof testCase.exitCode === "number" ? testCase.exitCode : undefined;
    const status =
      testCase.status === "passed" || testCase.status === "failed"
        ? testCase.status
        : stdout === expected && (exitCode ?? 0) === 0
          ? "passed"
          : "failed";

    return {
      durationMs: typeof testCase.durationMs === "number" ? testCase.durationMs : undefined,
      expected,
      exitCode,
      name: String(testCase.name ?? testCase.testCase?.name ?? "unnamed"),
      status,
      stderr,
      stdout
    };
  });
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
