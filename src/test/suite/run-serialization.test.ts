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
});
