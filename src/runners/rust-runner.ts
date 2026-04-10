import * as path from "path";
import { RunTarget } from "../core/types";
import { execFile, ExecFileResult } from "../utils/process";
import { RunnerAdapter } from "./adapter";

interface ProcessPort {
  execFile(command: string, args: string[], input: string, cwd: string): Promise<ExecFileResult>;
}

export function createRustRunner(port: ProcessPort = { execFile }): RunnerAdapter {
  return {
    async prepare(target: RunTarget) {
      const binName = resolveRustBinName(target.problemDir);

      return {
        async runCase(testCase) {
          return port.execFile("cargo", ["run", "--quiet", "--bin", binName], testCase.input, target.problemDir);
        }
      };
    }
  };
}

function resolveRustBinName(problemDir: string): string {
  const normalizedDir = path.resolve(problemDir);
  const binName = path.basename(normalizedDir);

  if (!binName) {
    throw new Error(`could not resolve cargo bin name from problemDir: ${problemDir}`);
  }

  return binName;
}
