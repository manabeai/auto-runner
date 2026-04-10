import * as vscode from "vscode";
import { RUN_NOW_COMMAND } from "./core/commands";
import { createOrchestrator } from "./core/orchestrator";

export function activate(context: vscode.ExtensionContext): void {
  const orchestrator = createOrchestrator();

  context.subscriptions.push(
    vscode.commands.registerCommand(RUN_NOW_COMMAND, async () => {
      const editor = vscode.window.activeTextEditor;
      if (editor) {
        await orchestrator.runForFile(editor.document.uri.fsPath);
      }
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument(async (document) => {
      await orchestrator.runForFile(document.uri.fsPath);
    })
  );
}

export function deactivate(): void {}
