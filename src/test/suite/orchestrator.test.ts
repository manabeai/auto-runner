import * as assert from "assert";
import { describe, test } from "node:test";
import { createOrchestrator } from "../../core/orchestrator";

describe("orchestrator", () => {
  test("runs supported file and emits run result", async () => {
    const events: string[] = [];
    const orchestrator = createOrchestrator({
      resolveRunTarget: () => ({
        sourceFile: "/workspace/abc001/a/main.py",
        problemDir: "/workspace/abc001/a",
        language: "python"
      }),
      loadTestCases: async () => [
        {
          name: "sample-1",
          input: "1\n",
          expected: "1\n",
          inputFile: "",
          outputFile: ""
        }
      ],
      getRunner: () => ({
        async prepare() {
          return {
            async runCase() {
              return { stdout: "1\n", stderr: "", exitCode: 0, durationMs: 1 };
            }
          };
        }
      }),
      publish: (state: { kind: string }) => events.push(state.kind)
    });

    await orchestrator.runForFile("/workspace/abc001/a/main.py");
    assert.deepStrictEqual(events, ["running", "success"]);
  });

  test("emits no_tests when tests directory is missing", async () => {
    const events: string[] = [];
    const orchestrator = createOrchestrator({
      resolveRunTarget: () => ({
        sourceFile: "/workspace/abc001/a/main.py",
        problemDir: "/workspace/abc001/a",
        language: "python"
      }),
      fsPort: {
        readFile: async () => "",
        readDir: async () => {
          const error = new Error("ENOENT: no such file or directory");
          (error as NodeJS.ErrnoException).code = "ENOENT";
          throw error;
        }
      },
      getRunner: () => {
        throw new Error("runner should not be requested when no tests are available");
      },
      publish: (state: { kind: string }) => events.push(state.kind)
    });

    await orchestrator.runForFile("/workspace/abc001/a/main.py");
    assert.deepStrictEqual(events, ["running", "no_tests"]);
  });
});
