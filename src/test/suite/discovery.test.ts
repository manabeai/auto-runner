declare const suite: (name: string, fn: () => void) => void;
declare const test: (name: string, fn: () => void | Promise<void>) => void;

import * as assert from "assert";
import { resolveRunTarget } from "../../core/discovery";

suite("resolveRunTarget", () => {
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
