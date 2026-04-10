import * as assert from "assert";
import { describe, test } from "node:test";
import { createPythonRunner } from "../../runners/python-runner";

describe("python runner", () => {
  test("passes stdin and captures stdout stderr", async () => {
    const runner = createPythonRunner({
      execFile: async () => ({
        stdout: "42\n",
        stderr: "debug\n",
        exitCode: 0,
        durationMs: 5
      })
    });

    const prepared = await runner.prepare({
      sourceFile: "/workspace/abc001/a/main.py",
      problemDir: "/workspace/abc001/a",
      language: "python"
    });

    const result = await prepared.runCase({
      name: "sample-1",
      input: "1 41\n",
      expected: "42\n",
      inputFile: "",
      outputFile: ""
    });

    assert.strictEqual(result.stdout, "42\n");
    assert.strictEqual(result.stderr, "debug\n");
  });
});
