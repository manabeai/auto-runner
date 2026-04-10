import * as assert from "assert";
import { describe, test } from "node:test";
import { createCommandProfileRunner } from "../../runners/command-profile-runner";

describe("command profile runner", () => {
  test("runs build before run", async () => {
    const calls: Array<{ command: string; timeoutMs?: number; signal?: AbortSignal }> = [];
    const controller = new AbortController();
    const runner = createCommandProfileRunner({
      execCommand: async (command, _input, _cwd, _env, timeoutMs, signal) => {
        calls.push({ command, timeoutMs, signal });
        return { stdout: "", stderr: "", exitCode: 0, durationMs: 1 };
      }
    });

    const prepared = await runner.prepare(
      {
        name: "cpp",
        match: ["**/main.cpp"],
        build: "mkdir -p .sample-judge-bin && g++ main.cpp -o .sample-judge-bin/main",
        run: ".sample-judge-bin/main",
        timeoutMs: 1234
      },
      {
        file: "/workspace/abc001/a/main.cpp",
        fileName: "main.cpp",
        dir: "/workspace/abc001/a",
        problemName: "a"
      },
      controller.signal
    );
    const result = await prepared.run("1\n", controller.signal);

    assert.deepStrictEqual(calls.map((call) => call.command), [
      "mkdir -p .sample-judge-bin && g++ main.cpp -o .sample-judge-bin/main",
      ".sample-judge-bin/main"
    ]);
    assert.deepStrictEqual(calls.map((call) => call.timeoutMs), [1234, 1234]);
    assert.ok(calls.every((call) => call.signal === controller.signal));
    assert.strictEqual(result.exitCode, 0);
  });
});
