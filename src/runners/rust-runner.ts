import { RunTarget } from "../core/types";
import { execFile, ExecFileResult } from "../utils/process";
import { RunnerAdapter } from "./adapter";

interface ProcessPort {
  execFile(command: string, args: string[], input: string, cwd: string): Promise<ExecFileResult>;
}

export function createRustRunner(port: ProcessPort = { execFile }): RunnerAdapter {
  return {
    async prepare(target: RunTarget) {
      return {
        async runCase(testCase) {
          return port.execFile("cargo", ["run", "--quiet"], testCase.input, target.problemDir);
        }
      };
    }
  };
}
