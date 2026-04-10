import * as vscode from "vscode";
import { RUN_NOW_COMMAND } from "../core/commands";
import { getStateSourceFile, OrchestratorState } from "../core/published-state";
import { renderPanelHtml } from "./render";

type PanelState = OrchestratorState | { kind: "idle"; target: { sourceFile: string }; cases: [] };

export class AutoRunnerPanelProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "autoRunner.viewer";

  private state: PanelState = {
    kind: "idle",
    target: { sourceFile: "No file yet" },
    cases: []
  };

  private view?: vscode.WebviewView;

  constructor(private readonly extensionUri: vscode.Uri) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    view.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.extensionUri, "media"),
        vscode.Uri.joinPath(this.extensionUri, "out", "view")
      ]
    };

    view.webview.onDidReceiveMessage((message) => {
      if (message?.type === "run-now") {
        void vscode.commands.executeCommand(RUN_NOW_COMMAND, getStateSourceFile(this.state));
      }
    });

    view.onDidDispose(() => {
      if (this.view === view) {
        this.view = undefined;
      }
    });

    this.render();
  }

  update(state: OrchestratorState): void {
    this.state = state;
    this.render();
  }

  private render(): void {
    if (!this.view) {
      return;
    }

    const nonce = createNonce();
    const { webview } = this.view;

    webview.html = renderPanelHtml(this.state, {
      cspSource: webview.cspSource,
      nonce,
      panelCssUri: webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "media", "panel.css")).toString(),
      resetCssUri: webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "media", "reset.css")).toString(),
      scriptUri: webview
        .asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "out", "view", "webview-script.js"))
        .toString()
    });
  }
}

function createNonce(): string {
  return Math.random().toString(36).slice(2, 12);
}
