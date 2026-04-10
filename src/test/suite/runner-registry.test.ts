import * as assert from "assert";
import { describe, test } from "node:test";
import { createRunnerRegistry } from "../../runners/registry";

describe("runner registry", () => {
  test("returns runner for supported language", () => {
    const registry = createRunnerRegistry();
    assert.ok(registry.get("rust"));
    assert.ok(registry.get("python"));
    assert.ok(registry.get("cpp"));
  });
});
