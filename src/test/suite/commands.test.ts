import * as assert from "assert";
import { describe, test } from "node:test";
import { resolveRunNowSourceFile, sanitizeRunTimeoutSeconds } from "../../core/commands";
import { getStateSourceFile } from "../../core/published-state";

describe("run now source resolution", () => {
  test("prefers explicit panel target over active editor", () => {
    const resolved = resolveRunNowSourceFile("/workspace/abc001/a/main.py", "/workspace/other.py");
    assert.strictEqual(resolved, "/workspace/abc001/a/main.py");
  });

  test("falls back to active editor when panel target is placeholder", () => {
    const resolved = resolveRunNowSourceFile(undefined, "/workspace/abc001/a/main.py");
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

  test("does not treat idle placeholder as runnable target", () => {
    const resolved = getStateSourceFile({
      kind: "idle",
      target: {
        sourceFile: "No file yet"
      }
    });

    assert.strictEqual(resolved, undefined);
  });

  test("treats an idle panel primed with a real file as runnable target", () => {
    const resolved = getStateSourceFile({
      kind: "idle",
      target: {
        sourceFile: "/workspace/abc001/a/main.py"
      }
    });

    assert.strictEqual(resolved, "/workspace/abc001/a/main.py");
  });

  test("normalizes timeout seconds to positive whole seconds", () => {
    assert.strictEqual(sanitizeRunTimeoutSeconds(9.6), 10);
    assert.strictEqual(sanitizeRunTimeoutSeconds(0), 1);
    assert.strictEqual(sanitizeRunTimeoutSeconds(undefined, 12), 12);
  });
});
