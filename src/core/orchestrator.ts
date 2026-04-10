import { createRunnerRegistry } from "../runners/registry";
import { readDir, readFile } from "../utils/fs";
import { resolveRunTarget as defaultResolveRunTarget } from "./discovery";
import { createRunCoordinator } from "./run-serialization";
import { loadTestCases as defaultLoadTestCases, FileSystemPort } from "./test-case-loader";
import { RunTarget, SupportedLanguage, TestCaseDefinition } from "./types";
import { PreparedRunner, RunnerAdapter, RunnerCaseResult } from "../runners/adapter";

export interface RunCaseResult extends RunnerCaseResult {
  testCase: TestCaseDefinition;
}

export type OrchestratorState =
  | { kind: "running"; target: RunTarget }
  | { kind: "no_tests"; target: RunTarget; cases: [] }
  | { kind: "success"; target: RunTarget; cases: RunCaseResult[] };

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

      const cases =
        (await deps.loadTestCases?.(target.problemDir)) ??
        (await defaultLoadTestCases(target.problemDir, fsPort));
      if (cases.length === 0) {
        if (coordinator.isCurrent(token)) {
          deps.publish?.({ kind: "no_tests", target, cases: [] });
        }
        return;
      }

      const runner = deps.getRunner?.(target.language) ?? registry.get(target.language);
      if (!runner) {
        return;
      }

      const prepared = await runner.prepare(target);
      try {
        const results: RunCaseResult[] = [];
        for (const testCase of cases) {
          results.push({ testCase, ...(await prepared.runCase(testCase)) });
        }

        if (coordinator.isCurrent(token)) {
          deps.publish?.({ kind: "success", target, cases: results });
        }
      } finally {
        await prepared.dispose?.();
      }
    }
  };
}
