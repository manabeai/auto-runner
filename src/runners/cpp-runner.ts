import { mkdir } from "fs/promises";
import * as path from "path";
import { RunTarget } from "../core/types";
import { execFile, ExecFileResult } from "../utils/process";
import { RunnerAdapter } from "./adapter";

interface ProcessPort {
  execFile(command: string, args: string[], input: string, cwd: string): Promise<ExecFileResult>;
}

export function createCppRunner(port: ProcessPort = { execFile }): RunnerAdapter {
  return {
    async prepare(target: RunTarget) {
      const binDir = path.join(target.problemDir, ".auto-runner-bin");
      const binPath = path.join(binDir, process.platform === "win32" ? "main.exe" : "main");

      await mkdir(binDir, { recursive: true });
      const compileResult = await port.execFile(
        "g++",
        ["-std=c++20", "-O2", path.basename(target.sourceFile), "-o", binPath],
        "",
        target.problemDir
      );
      if (compileResult.exitCode !== 0) {
        throw new Error(compileResult.stderr || `g++ failed with exit code ${compileResult.exitCode}`);
      }

      return {
        async runCase(testCase) {
          return port.execFile(binPath, [], testCase.input, target.problemDir);
        }
      };
    }
  };
}
