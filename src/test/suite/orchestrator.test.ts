import * as assert from "assert";
import { describe, test } from "node:test";
import { createOrchestrator } from "../../core/orchestrator";
import { CommandProfile } from "../../core/profiles";

describe("orchestrator", () => {
  const pythonProfile: CommandProfile = {
    name: "python",
    match: ["**/main.py"],
    run: "python3 {{fileName}}",
    cwd: "{{dir}}"
  };

  test("runs supported file and emits published pass/fail status", async () => {
    const events: any[] = [];
    const orchestrator = createOrchestrator({
      resolveRunTarget: () => ({
        sourceFile: "/workspace/abc001/a/main.py",
        problemDir: "/workspace/abc001/a",
        profileName: "python"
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
      resolveProfile: () => pythonProfile,
      prepareProfile: async () => ({
        async run() {
          return { stdout: "1\n", stderr: "", exitCode: 0, durationMs: 1 };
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
        input: "1\n",
        inputFile: "",
        expected: "1\n",
        outputFile: "",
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
        profileName: "python"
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
      resolveProfile: () => pythonProfile,
      prepareProfile: async () => ({
        async run() {
          return { stdout: "3\n", stderr: "debug line\n", exitCode: 0, durationMs: 1 };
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
        profileName: "python"
      }),
      fsPort: {
        readFile: async () => "",
        readDir: async () => {
          const error = new Error("ENOENT: no such file or directory");
          (error as NodeJS.ErrnoException).code = "ENOENT";
          throw error;
        }
      },
      resolveProfile: () => pythonProfile,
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
        profileName: "python"
      }),
      loadTestCases: async () => {
        throw new Error("cannot load tests");
      },
      resolveProfile: () => pythonProfile,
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
        profileName: "python"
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
      resolveProfile: () => pythonProfile,
      prepareProfile: async () => {
        throw new Error("prepare failed");
      },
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
        profileName: "python"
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
      resolveProfile: () => pythonProfile,
      prepareProfile: async () => ({
        async run() {
          throw new Error("run failed");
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

  test("publishes profile resolution error when no profile matches", async () => {
    const events: any[] = [];
    const orchestrator = createOrchestrator({
      resolveRunTarget: () => ({
        sourceFile: "/workspace/abc001/a/main.zig",
        problemDir: "/workspace/abc001/a",
        profileName: "zig"
      }),
      loadTestCases: async () => [
        { name: "sample-1", input: "1\n", expected: "1\n", inputFile: "", outputFile: "" }
      ],
      resolveProfile: () => undefined,
      publish: (state) => events.push(state)
    });

    await orchestrator.runForFile("/workspace/abc001/a/main.zig");
    assert.deepStrictEqual(events.map((event) => event.kind), ["running", "error"]);
    assert.match(events[1].message, /no profile matched file/);
  });

  test("aborts an in-flight run when the same file is saved again and only publishes the latest result", async () => {
    const events: any[] = [];
    let runCount = 0;
    const orchestrator = createOrchestrator({
      resolveRunTarget: () => ({
        sourceFile: "/workspace/abc001/a/main.py",
        problemDir: "/workspace/abc001/a",
        profileName: "python"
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
      resolveProfile: () => pythonProfile,
      prepareProfile: async (_profile, _target, signal) => ({
        async run() {
          runCount += 1;
          if (runCount === 1) {
            await new Promise<void>((_resolve, reject) => {
              const abort = () => {
                const error = new Error("aborted");
                error.name = "AbortError";
                reject(error);
              };

              if (signal?.aborted) {
                abort();
                return;
              }

              signal?.addEventListener("abort", abort, { once: true });
            });
          }

          return { stdout: "1\n", stderr: "", exitCode: 0, durationMs: 1 };
        }
      }),
      publish: (state) => events.push(state)
    });

    const firstRun = orchestrator.runForFile("/workspace/abc001/a/main.py");
    await new Promise<void>((resolve) => setImmediate(resolve));
    const secondRun = orchestrator.runForFile("/workspace/abc001/a/main.py");

    await Promise.all([firstRun, secondRun]);

    assert.deepStrictEqual(events.map((event) => event.kind), ["running", "running", "success"]);
    assert.strictEqual(events.at(-1)?.summary?.passed, 1);
  });
});
