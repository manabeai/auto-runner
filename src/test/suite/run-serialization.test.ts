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

  test("aborts an older run as soon as a new run starts for the same key", () => {
    const coordinator = createRunCoordinator();
    const first = coordinator.start("/workspace/abc001/a/main.cpp");
    const second = coordinator.start("/workspace/abc001/a/main.cpp");

    assert.strictEqual(first.signal.aborted, true);
    assert.strictEqual(second.signal.aborted, false);
    assert.strictEqual(coordinator.isCurrent(second), true);
  });

  test("finish only clears the matching current token", () => {
    const coordinator = createRunCoordinator();
    const first = coordinator.start("/workspace/abc001/a/main.cpp");
    const second = coordinator.start("/workspace/abc001/a/main.cpp");

    coordinator.finish(first);
    assert.strictEqual(coordinator.isCurrent(second), true);

    coordinator.finish(second);
    assert.strictEqual(coordinator.isCurrent(second), false);
  });
});
