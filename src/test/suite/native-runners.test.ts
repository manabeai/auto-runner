import * as assert from "assert";
import { mkdtemp, rm } from "fs/promises";
import { describe, test } from "node:test";
import * as os from "os";
import * as path from "path";
import { RunnerAdapter } from "../../runners/adapter";
import { createCppRunner } from "../../runners/cpp-runner";
import { createRustRunner } from "../../runners/rust-runner";

interface TestPort {
  execFile(command: string, args: string[], input: string, cwd: string): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number | null;
    durationMs: number;
  }>;
}

describe("native runners", () => {
  test("rust runner prepares cargo run command", async () => {
    const calls: Array<{ command: string; args: string[]; input: string; cwd: string }> = [];
    const runnerFactory = createRustRunner as unknown as (port: TestPort) => RunnerAdapter;
    const runner = runnerFactory({
      execFile: async (command, args, input, cwd) => {
        calls.push({ command, args, input, cwd });
        return { stdout: "", stderr: "", exitCode: 0, durationMs: 1 };
      }
    });

    const prepared = await runner.prepare({
      sourceFile: "/workspace/abc001/a/main.rs",
      problemDir: "/workspace/abc001/a",
      language: "rust"
    });

    await prepared.runCase({
      name: "sample-1",
      input: "1\n",
      expected: "1\n",
      inputFile: "",
      outputFile: ""
    });

    assert.deepStrictEqual(calls[0], {
      command: "cargo",
      args: ["run", "--quiet"],
      input: "1\n",
      cwd: "/workspace/abc001/a"
    });
  });

  test("cpp runner compiles source and runs compiled binary", async () => {
    const calls: Array<{ command: string; args: string[]; input: string; cwd: string }> = [];
    const problemDir = await mkdtemp(path.join(os.tmpdir(), "auto-runner-"));
    const sourceFile = path.join(problemDir, "main.cpp");
    const binPath = path.join(problemDir, ".auto-runner-bin", "main");
    const runnerFactory = createCppRunner as unknown as (port: TestPort) => RunnerAdapter;
    const runner = runnerFactory({
      execFile: async (command, args, input, cwd) => {
        calls.push({ command, args, input, cwd });
        return { stdout: "", stderr: "", exitCode: 0, durationMs: 1 };
      }
    });

    try {
      const prepared = await runner.prepare({
        sourceFile,
        problemDir,
        language: "cpp"
      });

      await prepared.runCase({
        name: "sample-1",
        input: "2\n",
        expected: "2\n",
        inputFile: "",
        outputFile: ""
      });

      assert.deepStrictEqual(calls, [
        {
          command: "g++",
          args: ["-std=c++20", "-O2", "main.cpp", "-o", binPath],
          input: "",
          cwd: problemDir
        },
        {
          command: binPath,
          args: [],
          input: "2\n",
          cwd: problemDir
        }
      ]);
    } finally {
      await rm(problemDir, { recursive: true, force: true });
    }
  });
});
