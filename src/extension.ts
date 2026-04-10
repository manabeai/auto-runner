import * as vscode from "vscode";
import {
  PROFILES_DEFAULTS_ENABLED_SETTING,
  PROFILES_OVERRIDES_SETTING,
  resolveRunNowSourceFile,
  RUN_NOW_COMMAND
} from "./core/commands";
import { createOrchestrator } from "./core/orchestrator";
import { mergeProfiles, resolveProfile } from "./core/profile-settings";
import { CommandProfile } from "./core/profiles";
import { AutoRunnerPanelProvider } from "./view/panel";

export function activate(context: vscode.ExtensionContext): void {
  const panelProvider = new AutoRunnerPanelProvider(context.extensionUri);
  const orchestrator = createOrchestrator({
    publish: (state) => panelProvider.update(state),
    resolveProfile: (filePath) => {
      const configuration = vscode.workspace.getConfiguration("autoRunner");
      const defaultsEnabled = configuration.get<boolean>(PROFILES_DEFAULTS_ENABLED_SETTING, true);
      const overrides = configuration.get<CommandProfile[]>(PROFILES_OVERRIDES_SETTING, []);
      const profiles = mergeProfiles({ defaultsEnabled, overrides });
      const relativePath = vscode.workspace.asRelativePath(filePath, false);
      return resolveProfile(relativePath, profiles) ?? resolveProfile(filePath, profiles);
    }
  });
  const runSafely = async (filePath: string): Promise<void> => {
    try {
      await orchestrator.runForFile(filePath);
    } catch (error) {
      console.error("auto-runner failed", error);
    }
  };

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(AutoRunnerPanelProvider.viewType, panelProvider)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(RUN_NOW_COMMAND, (requestedFilePath?: unknown) => {
      const filePath = resolveRunNowSourceFile(requestedFilePath, vscode.window.activeTextEditor?.document.uri.fsPath);
      if (filePath) {
        void runSafely(filePath);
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
