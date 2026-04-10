import { createRunnerRegistry } from "../runners/registry";
import { readDir, readFile } from "../utils/fs";
import { resolveRunTarget as defaultResolveRunTarget } from "./discovery";
import { createRunCoordinator } from "./run-serialization";
import { loadTestCases as defaultLoadTestCases, FileSystemPort } from "./test-case-loader";
import { RunTarget, SupportedLanguage, TestCaseDefinition } from "./types";
import { RunnerAdapter, RunnerCaseResult } from "../runners/adapter";

export interface RunCaseResult extends RunnerCaseResult {
  testCase: TestCaseDefinition;
}

export type OrchestratorState =
  | { kind: "running"; target: RunTarget }
  | { kind: "no_tests"; target: RunTarget; cases: [] }
  | { kind: "success"; target: RunTarget; cases: RunCaseResult[] }
  | {
      kind: "error";
      target: RunTarget;
      stage: "load_tests" | "prepare" | "run";
      message: string;
    };

export interface OrchestratorDependencies {
  resolveRunTarget?(filePath: string): RunTarget | null;
  loadTestCases?(problemDir: string): Promise<TestCaseDefinition[]>;
  getRunner?(language: SupportedLanguage): RunnerAdapter | undefined;
  publish?(state: OrchestratorState): void;
  fsPort?: FileSystemPort;
}

export interface Orchestrator {
  runForFile(filePath: string): Promise<void>;
}

export function createOrchestrator(deps: OrchestratorDependencies = {}): Orchestrator {
  const coordinator = createRunCoordinator();
  const registry = createRunnerRegistry();
  const fsPort = deps.fsPort ?? { readDir, readFile };

  return {
    async runForFile(filePath: string) {
      const target = deps.resolveRunTarget?.(filePath) ?? defaultResolveRunTarget(filePath);
      if (!target) {
        return;
      }

      const token = coordinator.start(target.sourceFile);
      deps.publish?.({ kind: "running", target });

      await coordinator.enqueue(token, async () => {
        let cases: TestCaseDefinition[];
        try {
          cases =
            (await deps.loadTestCases?.(target.problemDir)) ??
            (await defaultLoadTestCases(target.problemDir, fsPort));
        } catch (error) {
          publishIfCurrent(token, {
            kind: "error",
            target,
            stage: "load_tests",
            message: toErrorMessage(error)
          });
          return;
        }

        if (cases.length === 0) {
          publishIfCurrent(token, { kind: "no_tests", target, cases: [] });
          return;
        }

        const runner = deps.getRunner?.(target.language) ?? registry.get(target.language);
        if (!runner) {
          publishIfCurrent(token, {
            kind: "error",
            target,
            stage: "prepare",
            message: `no runner registered for language: ${target.language}`
          });
          return;
        }

        let prepared;
        try {
          prepared = await runner.prepare(target);
        } catch (error) {
          publishIfCurrent(token, {
            kind: "error",
            target,
            stage: "prepare",
            message: toErrorMessage(error)
          });
          return;
        }

        let finalState: OrchestratorState | undefined;
        try {
          const results: RunCaseResult[] = [];
          for (const testCase of cases) {
            results.push({ testCase, ...(await prepared.runCase(testCase)) });
          }
          finalState = { kind: "success", target, cases: results };
        } catch (error) {
          finalState = {
            kind: "error",
            target,
            stage: "run",
            message: toErrorMessage(error)
          };
        }

        try {
          await prepared.dispose?.();
        } catch (error) {
          finalState ??= {
            kind: "error",
            target,
            stage: "run",
            message: toErrorMessage(error)
          };
        }

        publishIfCurrent(token, finalState);
      });
    }
  };

  function publishIfCurrent(token: { key: string; sequence: number }, state: OrchestratorState): void {
    if (coordinator.isCurrent(token)) {
      deps.publish?.(state);
    }
  }
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return String(error);
}
