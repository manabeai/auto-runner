import { RunnerCaseResult } from "../runners/adapter";
import { RunTarget, TestCaseDefinition } from "./types";

export type CaseStatus = "failed" | "passed";

export interface PublishedCaseResult extends RunnerCaseResult {
  expected: string;
  name: string;
  status: CaseStatus;
}

export interface PublishedSummary {
  passed: number;
  total: number;
}

export type OrchestratorState =
  | { kind: "running"; target: RunTarget }
  | { kind: "no_tests"; target: RunTarget; cases: [] }
  | {
      kind: "success";
      target: RunTarget;
      summary: PublishedSummary;
      cases: PublishedCaseResult[];
    }
  | {
      kind: "error";
      target: RunTarget;
      stage: "load_tests" | "prepare" | "run";
      message: string;
    };

export function toPublishedCaseResult(
  testCase: TestCaseDefinition,
  result: RunnerCaseResult
): PublishedCaseResult {
  return {
    ...result,
    expected: testCase.expected,
    name: testCase.name,
    status: isPassingResult(testCase, result) ? "passed" : "failed"
  };
}

export function toSuccessState(target: RunTarget, cases: PublishedCaseResult[]): OrchestratorState {
  const passed = cases.filter((testCase) => testCase.status === "passed").length;

  return {
    kind: "success",
    target,
    summary: {
      passed,
      total: cases.length
    },
    cases
  };
}

export function getStateSourceFile(state: unknown): string | undefined {
  if (!state || typeof state !== "object") {
    return undefined;
  }

  const target = Reflect.get(state, "target");
  if (!target || typeof target !== "object") {
    return undefined;
  }

  const sourceFile = Reflect.get(target, "sourceFile");
  if (typeof sourceFile !== "string" || sourceFile.length === 0) {
    return undefined;
  }

  return sourceFile === "No file yet" ? undefined : sourceFile;
}

function isPassingResult(testCase: TestCaseDefinition, result: RunnerCaseResult): boolean {
  return result.stdout === testCase.expected && result.exitCode === 0;
}
