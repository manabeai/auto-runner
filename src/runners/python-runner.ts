import * as path from "path";
import { RunTarget } from "../core/types";
import { RunnerAdapter } from "./adapter";
import { execFile, ExecFileResult } from "../utils/process";

interface ProcessPort {
  execFile(command: string, args: string[], input: string, cwd: string): Promise<ExecFileResult>;
}

export function createPythonRunner(port: ProcessPort = { execFile }): RunnerAdapter {
  return {
    async prepare(target: RunTarget) {
      return {
        async runCase(testCase) {
          return port.execFile("python3", [path.basename(target.sourceFile)], testCase.input, target.problemDir);
        }
      };
    }
  };
}
