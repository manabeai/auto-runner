import { SupportedLanguage } from "../core/types";
import { RunnerAdapter } from "./adapter";
import { createCppRunner } from "./cpp-runner";
import { createPythonRunner } from "./python-runner";
import { createRustRunner } from "./rust-runner";

export function createRunnerRegistry(): Map<SupportedLanguage, RunnerAdapter> {
  return new Map<SupportedLanguage, RunnerAdapter>([
    ["rust", createRustRunner()],
    ["python", createPythonRunner()],
    ["cpp", createCppRunner()]
  ]);
}
