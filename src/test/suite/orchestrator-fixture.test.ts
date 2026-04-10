import * as assert from "assert";
import { describe, test } from "node:test";
import * as path from "path";
import { resolveRunTarget } from "../../core/discovery";
import { DEFAULT_PROFILES } from "../../core/profiles";
import { resolveProfile } from "../../core/profile-settings";
import { DEFAULT_WATCH_TARGETS } from "../../core/settings";

describe("fixture integration", () => {
  test("resolves sample rust fixture", () => {
    const fixture = path.join(process.cwd(), "abc001", "a", "main.rs");
    const result = resolveRunTarget(fixture, DEFAULT_WATCH_TARGETS);
    assert.strictEqual(result?.language, "rust");
    assert.strictEqual(result?.problemDir, path.join(process.cwd(), "abc001", "a"));
  });

  test("matches default profile for sample rust fixture", () => {
    const fixture = path.join(process.cwd(), "abc001", "a", "main.rs");
    const profile = resolveProfile(fixture, DEFAULT_PROFILES);
    assert.strictEqual(profile?.name, "rust");
  });
});
