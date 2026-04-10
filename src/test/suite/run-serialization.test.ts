import * as assert from "assert";
import { describe, test } from "node:test";
import { createRunCoordinator } from "../../core/run-serialization";

describe("run coordinator", () => {
  test("marks older runs as stale", () => {
    const coordinator = createRunCoordinator();
    const first = coordinator.start("/workspace/abc001/a/main.py");
    const second = coordinator.start("/workspace/abc001/a/main.py");

    assert.strictEqual(coordinator.isCurrent(first), false);
    assert.strictEqual(coordinator.isCurrent(second), true);
  });

  test("serializes runs for the same key while keeping latest token current", async () => {
    const coordinator = createRunCoordinator();
    const events: string[] = [];
    let releaseFirst: (() => void) | undefined;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const first = coordinator.start("/workspace/abc001/a/main.cpp");
    const firstRun = coordinator.enqueue(first, async () => {
      events.push(`first:start:${coordinator.isCurrent(first)}`);
      await firstGate;
      events.push(`first:end:${coordinator.isCurrent(first)}`);
    });

    const second = coordinator.start("/workspace/abc001/a/main.cpp");
    const secondRun = coordinator.enqueue(second, async () => {
      events.push(`second:start:${coordinator.isCurrent(second)}`);
    });

    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.deepStrictEqual(events, ["first:start:false"]);

    releaseFirst?.();
    await Promise.all([firstRun, secondRun]);
    assert.deepStrictEqual(events, [
      "first:start:false",
      "first:end:false",
      "second:start:true"
    ]);
  });
});
