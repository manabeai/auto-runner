import * as assert from "assert";
import { describe, test } from "node:test";
import { resolveRunTarget } from "../../core/discovery";

describe("resolveRunTarget", () => {
  test("resolves Rust file to problem directory", () => {
    const result = resolveRunTarget("/workspace/abc001/a/main.rs");
    assert.deepStrictEqual(result, {
      sourceFile: "/workspace/abc001/a/main.rs",
      problemDir: "/workspace/abc001/a",
      language: "rust"
    });
  });

  test("returns null for unsupported files", () => {
    assert.strictEqual(resolveRunTarget("/workspace/abc001/a/notes.txt"), null);
  });
});
