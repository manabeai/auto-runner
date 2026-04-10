import * as assert from "assert";
import { describe, test } from "node:test";
import { resolveRunNowSourceFile } from "../../core/commands";
import { getStateSourceFile } from "../../core/published-state";

describe("run now source resolution", () => {
  test("prefers explicit panel target over active editor", () => {
    const resolved = resolveRunNowSourceFile("/workspace/abc001/a/main.py", "/workspace/other.py");
    assert.strictEqual(resolved, "/workspace/abc001/a/main.py");
  });

  test("extracts runnable target from published state", () => {
    const resolved = getStateSourceFile({
      kind: "success",
      target: {
        sourceFile: "/workspace/abc001/a/main.py"
      }
    });

    assert.strictEqual(resolved, "/workspace/abc001/a/main.py");
  });
});
