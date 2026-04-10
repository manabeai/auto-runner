import { RunTarget, TestCaseDefinition } from "../core/types";

export interface PreparedRunner {
  runCase(testCase: TestCaseDefinition): Promise<RunnerCaseResult>;
  dispose?(): Promise<void>;
}

export interface RunnerCaseResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
}

export interface RunnerAdapter {
  prepare(target: RunTarget): Promise<PreparedRunner>;
}
