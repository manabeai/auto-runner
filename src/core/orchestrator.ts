import { resolveProfile as defaultResolveProfile } from "./profile-settings";
import { CommandProfile, DEFAULT_PROFILES } from "./profiles";
import { createTemplateContext } from "./template-resolver";
import { createCommandProfileRunner, PreparedCommandProfileRunner } from "../runners/command-profile-runner";
import { toPublishedCaseResult, OrchestratorState, toSuccessState } from "./published-state";
import { readDir, readFile } from "../utils/fs";
import { resolveRunTarget as defaultResolveRunTarget } from "./discovery";
import { createRunCoordinator } from "./run-serialization";
import { RunToken } from "./run-serialization";
import { loadTestCases as defaultLoadTestCases, FileSystemPort } from "./test-case-loader";
import { RunTarget, TestCaseDefinition } from "./types";

export interface OrchestratorDependencies {
  resolveRunTarget?(filePath: string): RunTarget | null;
  loadTestCases?(problemDir: string): Promise<TestCaseDefinition[]>;
  resolveProfile?(filePath: string, target: RunTarget): CommandProfile | undefined;
  prepareProfile?(
    profile: CommandProfile,
    target: RunTarget,
    signal?: AbortSignal
  ): Promise<PreparedCommandProfileRunner>;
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

      try {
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

        if (token.signal.aborted) {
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
            (await deps.prepareProfile?.(profile, target, token.signal)) ??
            (await commandRunner.prepare(profile, createTemplateContext(target.sourceFile), token.signal));
        } catch (error) {
          if (isAbortError(error) || token.signal.aborted) {
            return;
          }

          publishIfCurrent(token, {
            kind: "error",
            target,
            stage: "prepare",
            message: toErrorMessage(error)
          });
          return;
        }

        if (token.signal.aborted) {
          return;
        }

        let finalState: OrchestratorState | undefined;
        try {
          const results = [];
          for (const testCase of cases) {
            if (token.signal.aborted) {
              return;
            }
            results.push(toPublishedCaseResult(testCase, await prepared.run(testCase.input, token.signal)));
          }
          finalState = toSuccessState(target, results);
        } catch (error) {
          if (isAbortError(error) || token.signal.aborted) {
            return;
          }

          finalState = {
            kind: "error",
            target,
            stage: "run",
            message: toErrorMessage(error)
          };
        }

        publishIfCurrent(token, finalState);
      } finally {
        coordinator.finish(token);
      }
    }
  };

  function publishIfCurrent(token: RunToken, state: OrchestratorState): void {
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

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}
