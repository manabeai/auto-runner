import * as vscode from "vscode";
import {
  ADD_TEST_CASE_COMMAND,
  DEFAULT_RUN_TIMEOUT_SECONDS,
  RUN_NOW_COMMAND,
  SAVE_TEST_CASE_COMMAND,
  sanitizeRunTimeoutSeconds
} from "../core/commands";
import { getStateSourceFile, getStateTarget, OrchestratorState } from "../core/published-state";
import { renderPanelHtml } from "./render";

type PanelState = OrchestratorState | { kind: "idle"; target: { sourceFile: string }; cases: [] };

export interface PanelUiSettings {
  timeoutSeconds: number;
  testDiscoveryDescription: string;
}

export class AutoRunnerPanel {
  public static readonly viewType = "autoRunner.preview";
  public static readonly title = "Sample Judge";

  private state: PanelState = {
    kind: "idle",
    target: { sourceFile: "No file yet" },
    cases: []
  };

  private panel?: vscode.WebviewPanel;
  private timeoutSeconds: number;
  private testDiscoveryDescription: string;

  constructor(
    private readonly extensionUri: vscode.Uri,
    initialSettings: PanelUiSettings = {
      timeoutSeconds: DEFAULT_RUN_TIMEOUT_SECONDS,
      testDiscoveryDescription: 'Look under "tests" using *.in -> {{caseName}}.out.'
    }
  ) {
    this.timeoutSeconds = sanitizeRunTimeoutSeconds(initialSettings.timeoutSeconds);
    this.testDiscoveryDescription = initialSettings.testDiscoveryDescription;
  }

  open(): void {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Beside);
      this.render();
      return;
    }

    const panel = vscode.window.createWebviewPanel(AutoRunnerPanel.viewType, AutoRunnerPanel.title, vscode.ViewColumn.Beside, {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.extensionUri, "media"),
        vscode.Uri.joinPath(this.extensionUri, "out", "view")
      ]
    });

    this.panel = panel;

    panel.webview.onDidReceiveMessage((message) => {
      if (message?.type === "run-now") {
        void vscode.commands.executeCommand(RUN_NOW_COMMAND, getStateSourceFile(this.state));
      } else if (message?.type === "update-timeout-seconds") {
        this.setTimeoutSeconds(message?.value);
      } else if (message?.type === "save-test-case") {
        void vscode.commands.executeCommand(SAVE_TEST_CASE_COMMAND, {
          sourceFile: getStateSourceFile(this.state),
          filePath: message?.filePath,
          content: message?.content
        });
      } else if (message?.type === "add-test-case") {
        const target = getStateTarget(this.state);
        void vscode.commands.executeCommand(ADD_TEST_CASE_COMMAND, {
          sourceFile: target?.sourceFile,
          problemDir: target?.problemDir,
          existingCases: message?.existingCases
        });
      }
    });

    panel.onDidDispose(() => {
      if (this.panel === panel) {
        this.panel = undefined;
      }
    });

    this.render();
  }

  primeTarget(sourceFile?: string): void {
    if (!sourceFile || getStateSourceFile(this.state)) {
      return;
    }

    this.state = {
      kind: "idle",
      target: { sourceFile },
      cases: []
    };
    this.render();
  }

  update(state: OrchestratorState): void {
    this.state = state;
    this.render();
  }

  applyUiSettings(settings: PanelUiSettings): void {
    this.timeoutSeconds = sanitizeRunTimeoutSeconds(settings.timeoutSeconds, this.timeoutSeconds);
    this.testDiscoveryDescription = settings.testDiscoveryDescription;
    this.render();
  }

  setTimeoutSeconds(value: unknown): void {
    const next = sanitizeRunTimeoutSeconds(value, this.timeoutSeconds);
    if (next === this.timeoutSeconds) {
      return;
    }

    this.timeoutSeconds = next;
    this.render();
  }

  getTimeoutMs(): number {
    return this.timeoutSeconds * 1000;
  }

  private render(): void {
    if (!this.panel) {
      return;
    }

    const nonce = createNonce();
    const { webview } = this.panel;

    webview.html = renderPanelHtml(this.state, {
      cspSource: webview.cspSource,
      nonce,
      panelCssUri: webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "media", "panel.css")).toString(),
      resetCssUri: webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "media", "reset.css")).toString(),
      timeoutSeconds: this.timeoutSeconds,
      testDiscoveryDescription: this.testDiscoveryDescription,
      scriptUri: webview
        .asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "out", "view", "webview-script.js"))
        .toString()
    });

    this.panel.title = buildTitle(this.state);
  }
}

function buildTitle(state: PanelState): string {
  const sourceFile = getStateSourceFile(state);

  if (!sourceFile) {
    return AutoRunnerPanel.title;
  }

  return `Sample Judge: ${vscode.workspace.asRelativePath(sourceFile, false)}`;
}

function createNonce(): string {
  return Math.random().toString(36).slice(2, 12);
}
