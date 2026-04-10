import * as assert from "assert";
import { describe, test } from "node:test";
import * as path from "path";
import { resolveRunTarget } from "../../core/discovery";

describe("fixture integration", () => {
  test("resolves sample rust fixture", () => {
    const fixture = path.join(process.cwd(), "abc001", "a", "main.rs");
    const result = resolveRunTarget(fixture);
    assert.strictEqual(result?.language, "rust");
    assert.strictEqual(result?.problemDir, path.join(process.cwd(), "abc001", "a"));
  });
});
