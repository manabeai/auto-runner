import * as assert from "assert";
import { describe, test } from "node:test";
import { resolveRunTarget } from "../../core/discovery";
import { DEFAULT_WATCH_TARGETS } from "../../core/settings";

describe("resolveRunTarget", () => {
  test("resolves Rust file to problem directory", () => {
    const result = resolveRunTarget("/workspace/abc001/a/main.rs", DEFAULT_WATCH_TARGETS);
    assert.deepStrictEqual(result, {
      sourceFile: "/workspace/abc001/a/main.rs",
      problemDir: "/workspace/abc001/a",
      language: "rust"
    });
  });

  test("returns null for unsupported files", () => {
    assert.strictEqual(resolveRunTarget("/workspace/abc001/a/notes.txt", DEFAULT_WATCH_TARGETS), null);
  });

  test("supports custom watch targets and custom problem dir templates", () => {
    const result = resolveRunTarget("/workspace/contests/abc123/a/solve.py", [
      {
        language: "python",
        match: ["**/solve.py"],
        problemDirTemplate: "{{dir}}/.."
      }
    ]);

    assert.deepStrictEqual(result, {
      sourceFile: "/workspace/contests/abc123/a/solve.py",
      problemDir: "/workspace/contests/abc123",
      language: "python"
    });
  });
});
