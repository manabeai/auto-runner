import { resolveProfile as defaultResolveProfile } from "./profile-settings";
import { CommandProfile, DEFAULT_PROFILES } from "./profiles";
import { createTemplateContext } from "./template-resolver";
import { createCommandProfileRunner, PreparedCommandProfileRunner } from "../runners/command-profile-runner";
import { toPublishedCaseResult, OrchestratorState, toSuccessState } from "./published-state";
import { readDir, readFile } from "../utils/fs";
import { resolveRunTarget as defaultResolveRunTarget } from "./discovery";
import { createRunCoordinator } from "./run-serialization";
import { loadTestCases as defaultLoadTestCases, FileSystemPort } from "./test-case-loader";
import { RunTarget, TestCaseDefinition } from "./types";

export interface OrchestratorDependencies {
  resolveRunTarget?(filePath: string): RunTarget | null;
  loadTestCases?(problemDir: string): Promise<TestCaseDefinition[]>;
  resolveProfile?(filePath: string, target: RunTarget): CommandProfile | undefined;
  prepareProfile?(profile: CommandProfile, target: RunTarget): Promise<PreparedCommandProfileRunner>;
  publish?(state: OrchestratorState): void;
  fsPort?: FileSystemPort;
}

export interface Orchestrator {
  runForFile(filePath: string): Promise<void>;
}

export function createOrchestrator(deps: OrchestratorDependencies = {}): Orchestrator {
  const coordinator = createRunCoordinator();
  const fsPort = deps.fsPort ?? { readDir, readFile };
  const commandRunner = createCommandProfileRunner();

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

        const profile = deps.resolveProfile?.(target.sourceFile, target) ?? defaultResolveProfile(target.sourceFile, DEFAULT_PROFILES);
        if (!profile) {
          publishIfCurrent(token, {
            kind: "error",
            target,
            stage: "prepare",
            message: `no profile matched file: ${target.sourceFile}`
          });
          return;
        }

        let prepared;
        try {
          prepared =
            (await deps.prepareProfile?.(profile, target)) ??
            (await commandRunner.prepare(profile, createTemplateContext(target.sourceFile)));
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
          const results = [];
          for (const testCase of cases) {
            results.push(toPublishedCaseResult(testCase, await prepared.run(testCase.input)));
          }
          finalState = toSuccessState(target, results);
        } catch (error) {
          finalState = {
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
