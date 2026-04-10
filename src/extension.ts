import * as vscode from "vscode";
import { RUN_NOW_COMMAND } from "./core/commands";
import { createOrchestrator } from "./core/orchestrator";

export function activate(context: vscode.ExtensionContext): void {
  const orchestrator = createOrchestrator();
  const runSafely = async (filePath: string): Promise<void> => {
    try {
      await orchestrator.runForFile(filePath);
    } catch (error) {
      console.error("auto-runner failed", error);
    }
  };

  context.subscriptions.push(
    vscode.commands.registerCommand(RUN_NOW_COMMAND, () => {
      const editor = vscode.window.activeTextEditor;
      if (editor) {
        void runSafely(editor.document.uri.fsPath);
      }
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      void runSafely(document.uri.fsPath);
    })
  );
}

export function deactivate(): void {}
