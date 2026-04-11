import * as assert from "assert";
import { describe, test } from "node:test";
import { resolveRunTarget } from "../../core/discovery";
import { DEFAULT_PROFILES } from "../../core/profiles";

describe("resolveRunTarget", () => {
  test("resolves Rust file to problem directory", () => {
    const result = resolveRunTarget("/workspace/abc001/a/main.rs", DEFAULT_PROFILES);
    assert.deepStrictEqual(result, {
      sourceFile: "/workspace/abc001/a/main.rs",
      problemDir: "/workspace/abc001/a",
      profileName: "rust"
    });
  });

  test("returns null for unsupported files", () => {
    assert.strictEqual(resolveRunTarget("/workspace/abc001/a/notes.txt", DEFAULT_PROFILES), null);
  });

  test("uses the matched profile's custom problem dir template", () => {
    const result = resolveRunTarget("/workspace/contests/abc123/a/solve.py", [
      {
        name: "python",
        match: ["**/solve.py"],
        run: "python3 {{fileName}}",
        cwd: "{{dir}}",
        problemDirTemplate: "{{dir}}/.."
      }
    ]);

    assert.deepStrictEqual(result, {
      sourceFile: "/workspace/contests/abc123/a/solve.py",
      problemDir: "/workspace/contests/abc123",
      profileName: "python"
    });
  });

  test("falls back to the source directory when no problem dir template is configured", () => {
    const result = resolveRunTarget("/workspace/contests/abc123/a/main.py", [
      {
        name: "python",
        match: ["**/main.py"],
        run: "python3 {{fileName}}",
        cwd: "{{dir}}"
      }
    ]);

    assert.deepStrictEqual(result, {
      sourceFile: "/workspace/contests/abc123/a/main.py",
      problemDir: "/workspace/contests/abc123/a",
      profileName: "python"
    });
  });
});
