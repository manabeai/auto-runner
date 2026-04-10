import * as assert from "assert";
import { describe, test } from "node:test";
import { createOrchestrator } from "../../core/orchestrator";

describe("orchestrator", () => {
  test("runs supported file and emits published pass/fail status", async () => {
    const events: any[] = [];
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
      publish: (state) => events.push(state)
    });

    await orchestrator.runForFile("/workspace/abc001/a/main.py");
    assert.deepStrictEqual(events.map((event) => event.kind), ["running", "success"]);
    assert.deepStrictEqual(events[1].summary, { passed: 1, total: 1 });
    assert.deepStrictEqual(events[1].cases, [
      {
        name: "sample-1",
        expected: "1\n",
        stdout: "1\n",
        stderr: "",
        exitCode: 0,
        durationMs: 1,
        status: "passed"
      }
    ]);
  });

  test("marks failed cases before publishing success state", async () => {
    const events: any[] = [];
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
          expected: "2\n",
          inputFile: "",
          outputFile: ""
        }
      ],
      getRunner: () => ({
        async prepare() {
          return {
            async runCase() {
              return { stdout: "3\n", stderr: "debug line\n", exitCode: 0, durationMs: 1 };
            }
          };
        }
      }),
      publish: (state) => events.push(state)
    });

    await orchestrator.runForFile("/workspace/abc001/a/main.py");
    assert.deepStrictEqual(events.map((event) => event.kind), ["running", "success"]);
    assert.deepStrictEqual(events[1].summary, { passed: 0, total: 1 });
    assert.strictEqual(events[1].cases[0].status, "failed");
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

  test("publishes load test failures as a closed error state", async () => {
    const events: any[] = [];
    const orchestrator = createOrchestrator({
      resolveRunTarget: () => ({
        sourceFile: "/workspace/abc001/a/main.py",
        problemDir: "/workspace/abc001/a",
        language: "python"
      }),
      loadTestCases: async () => {
        throw new Error("cannot load tests");
      },
      publish: (state) => events.push(state)
    });

    await assert.doesNotReject(async () => {
      await orchestrator.runForFile("/workspace/abc001/a/main.py");
    });
    assert.deepStrictEqual(events.map((event) => event.kind), ["running", "error"]);
    assert.strictEqual(events[1].stage, "load_tests");
    assert.strictEqual(events[1].message, "cannot load tests");
  });

  test("publishes prepare failures as a closed error state", async () => {
    const events: any[] = [];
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
          throw new Error("prepare failed");
        }
      }),
      publish: (state) => events.push(state)
    });

    await assert.doesNotReject(async () => {
      await orchestrator.runForFile("/workspace/abc001/a/main.py");
    });
    assert.deepStrictEqual(events.map((event) => event.kind), ["running", "error"]);
    assert.strictEqual(events[1].stage, "prepare");
    assert.strictEqual(events[1].message, "prepare failed");
  });

  test("publishes run failures as a closed error state", async () => {
    const events: any[] = [];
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
              throw new Error("run failed");
            }
          };
        }
      }),
      publish: (state) => events.push(state)
    });

    await assert.doesNotReject(async () => {
      await orchestrator.runForFile("/workspace/abc001/a/main.py");
    });
    assert.deepStrictEqual(events.map((event) => event.kind), ["running", "error"]);
    assert.strictEqual(events[1].stage, "run");
    assert.strictEqual(events[1].message, "run failed");
  });
});
