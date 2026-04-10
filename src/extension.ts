import * as vscode from "vscode";
import * as path from "path";
import {
  ADD_TEST_CASE_COMMAND,
  OPEN_PANEL_COMMAND,
  DEFAULT_RUN_TIMEOUT_SECONDS,
  PROFILES_DEFAULTS_ENABLED_SETTING,
  PROFILES_OVERRIDES_SETTING,
  RUN_TIMEOUT_SECONDS_SETTING,
  SAVE_TEST_CASE_COMMAND,
  sanitizeRunTimeoutSeconds,
  resolveRunNowSourceFile,
  RUN_NOW_COMMAND,
  TESTS_SETTING,
  TEST_CASE_CREATION_SETTING,
  WATCH_TARGETS_SETTING
} from "./core/commands";
import { createOrchestrator } from "./core/orchestrator";
import { mergeProfiles, resolveProfile } from "./core/profile-settings";
import { CommandProfile } from "./core/profiles";
import {
  DEFAULT_TEST_CASE_CREATION_SETTINGS,
  DEFAULT_TEST_DISCOVERY_SETTINGS,
  DEFAULT_WATCH_TARGETS,
  describeTestDiscoverySettings,
  sanitizeTestCaseCreationSettings,
  sanitizeTestDiscoverySettings,
  sanitizeWatchTargets
} from "./core/settings";
import { createEmptyTestCase } from "./core/test-case-editor";
import { loadTestCases } from "./core/test-case-loader";
import { resolveRunTarget } from "./core/discovery";
import { readDir, readFile } from "./utils/fs";
import { AutoRunnerPanel, PanelUiSettings } from "./view/panel";

export function activate(context: vscode.ExtensionContext): void {
  const readConfiguration = () => {
    const configuration = vscode.workspace.getConfiguration("autoRunner");
    const defaultsEnabled = configuration.get<boolean>(PROFILES_DEFAULTS_ENABLED_SETTING, true);
    const overrides = configuration.get<CommandProfile[]>(PROFILES_OVERRIDES_SETTING, []);
    const timeoutSeconds = sanitizeRunTimeoutSeconds(
      configuration.get<number>(RUN_TIMEOUT_SECONDS_SETTING),
      DEFAULT_RUN_TIMEOUT_SECONDS
    );
    const watchTargets = sanitizeWatchTargets(
      configuration.get(WATCH_TARGETS_SETTING),
      DEFAULT_WATCH_TARGETS
    );
    const testDiscovery = sanitizeTestDiscoverySettings(
      configuration.get(TESTS_SETTING),
      DEFAULT_TEST_DISCOVERY_SETTINGS
    );
    const testCaseCreation = sanitizeTestCaseCreationSettings(
      configuration.get(TEST_CASE_CREATION_SETTING),
      DEFAULT_TEST_CASE_CREATION_SETTINGS
    );

    return {
      defaultsEnabled,
      overrides,
      timeoutSeconds,
      watchTargets,
      testDiscovery,
      testCaseCreation
    };
  };

  const readPanelUiSettings = (): PanelUiSettings => {
    const settings = readConfiguration();
    return {
      timeoutSeconds: settings.timeoutSeconds,
      testDiscoveryDescription: describeTestDiscoverySettings(settings.testDiscovery)
    };
  };

  const panel = new AutoRunnerPanel(context.extensionUri, readPanelUiSettings());
  const orchestrator = createOrchestrator({
    publish: (state) => panel.update(state),
    resolveRunTarget: (filePath) => {
      const settings = readConfiguration();
      return resolveRunTarget(filePath, settings.watchTargets);
    },
    loadTestCases: async (problemDir) => {
      const settings = readConfiguration();
      return loadTestCases(problemDir, { readDir, readFile }, settings.testDiscovery);
    },
    resolveProfile: (filePath) => {
      const settings = readConfiguration();
      const profiles = mergeProfiles({ defaultsEnabled: settings.defaultsEnabled, overrides: settings.overrides });
      const relativePath = vscode.workspace.asRelativePath(filePath, false);
      const profile = resolveProfile(relativePath, profiles) ?? resolveProfile(filePath, profiles);
      return profile ? { ...profile, timeoutMs: panel.getTimeoutMs() } : undefined;
    }
  });
  const runSafely = async (filePath: string): Promise<void> => {
    try {
      await orchestrator.runForFile(filePath);
    } catch (error) {
      console.error("sample-judge failed", error);
    }
  };

  context.subscriptions.push(
    vscode.commands.registerCommand(OPEN_PANEL_COMMAND, (requestedFilePath?: unknown) => {
      panel.applyUiSettings(readPanelUiSettings());
      const filePath = resolveRunNowSourceFile(requestedFilePath, vscode.window.activeTextEditor?.document.uri.fsPath);
      panel.primeTarget(filePath);
      panel.open();
    })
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
    vscode.commands.registerCommand(
      SAVE_TEST_CASE_COMMAND,
      async (payload?: { sourceFile?: unknown; filePath?: unknown; content?: unknown }) => {
        const sourceFile = typeof payload?.sourceFile === "string" ? payload.sourceFile : undefined;
        const filePath = typeof payload?.filePath === "string" ? payload.filePath : undefined;
        const content = typeof payload?.content === "string" ? payload.content : "";
        if (!sourceFile || !filePath) {
          return;
        }

        try {
          await vscode.workspace.fs.writeFile(vscode.Uri.file(filePath), new TextEncoder().encode(content));
          await runSafely(sourceFile);
        } catch (error) {
          vscode.window.showErrorMessage(`Sample Judge failed to save test case: ${toErrorMessage(error)}`);
        }
      }
    )
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      ADD_TEST_CASE_COMMAND,
      async (payload?: { sourceFile?: unknown; problemDir?: unknown; existingCases?: unknown }) => {
        const sourceFile = typeof payload?.sourceFile === "string" ? payload.sourceFile : undefined;
        const problemDir = typeof payload?.problemDir === "string" ? payload.problemDir : undefined;
        if (!sourceFile || !problemDir) {
          return;
        }

        const settings = readConfiguration();
        const existingCases = parseExistingCases(payload?.existingCases);
        const testCase = createEmptyTestCase(
          problemDir,
          existingCases,
          settings.testDiscovery,
          settings.testCaseCreation
        );

        try {
          await vscode.workspace.fs.createDirectory(vscode.Uri.file(path.dirname(testCase.inputFile)));
          await vscode.workspace.fs.createDirectory(vscode.Uri.file(path.dirname(testCase.outputFile)));
          await vscode.workspace.fs.writeFile(vscode.Uri.file(testCase.inputFile), new Uint8Array());
          await vscode.workspace.fs.writeFile(vscode.Uri.file(testCase.outputFile), new Uint8Array());
          await runSafely(sourceFile);
        } catch (error) {
          vscode.window.showErrorMessage(`Sample Judge failed to add test case: ${toErrorMessage(error)}`);
        }
      }
    )
  );

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      void runSafely(document.uri.fsPath);
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (
        event.affectsConfiguration(`autoRunner.${RUN_TIMEOUT_SECONDS_SETTING}`) ||
        event.affectsConfiguration(`autoRunner.${TESTS_SETTING}`) ||
        event.affectsConfiguration(`autoRunner.${WATCH_TARGETS_SETTING}`) ||
        event.affectsConfiguration(`autoRunner.${TEST_CASE_CREATION_SETTING}`)
      ) {
        panel.applyUiSettings(readPanelUiSettings());
      }
    })
  );
}

export function deactivate(): void {}

function parseExistingCases(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }

  if (typeof value !== "string") {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return String(error);
}
