import * as assert from "assert";
import { describe, test } from "node:test";
import { createCommandProfileRunner } from "../../runners/command-profile-runner";

describe("command profile runner", () => {
  test("runs build before run", async () => {
    const calls: string[] = [];
    const runner = createCommandProfileRunner({
      execCommand: async (command) => {
        calls.push(command);
        return { stdout: "", stderr: "", exitCode: 0, durationMs: 1 };
      }
    });

    const prepared = await runner.prepare(
      {
        name: "cpp",
        match: ["**/main.cpp"],
        build: "g++ main.cpp -o out",
        run: "./out"
      },
      {
        file: "/workspace/abc001/a/main.cpp",
        fileName: "main.cpp",
        dir: "/workspace/abc001/a",
        problemName: "a"
      }
    );
    const result = await prepared.run("1\n");

    assert.deepStrictEqual(calls, ["g++ main.cpp -o out", "./out"]);
    assert.strictEqual(result.exitCode, 0);
  });
});
