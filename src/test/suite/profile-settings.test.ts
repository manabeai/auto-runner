import * as assert from "assert";
import { describe, test } from "node:test";
import { DEFAULT_PROFILES } from "../../core/profiles";
import { mergeProfiles, resolveProfile } from "../../core/profile-settings";

describe("profile settings", () => {
  test("keeps defaults and overrides matching names", () => {
    const merged = mergeProfiles(
      {
        defaultsEnabled: true,
        overrides: [{ name: "python", match: ["**/alt.py"], run: "python {{fileName}}" }]
      },
      DEFAULT_PROFILES
    );

    const python = merged.find((profile) => profile.name === "python");
    assert.deepStrictEqual(python?.match, ["**/alt.py"]);
  });

  test("can disable defaults entirely", () => {
    const merged = mergeProfiles(
      {
        defaultsEnabled: false,
        overrides: [{ name: "go", match: ["**/main.go"], run: "go run {{fileName}}" }]
      },
      DEFAULT_PROFILES
    );

    assert.deepStrictEqual(merged.map((profile) => profile.name), ["go"]);
  });

  test("resolves first matching profile", () => {
    const profile = resolveProfile("/workspace/abc001/a/main.rs", DEFAULT_PROFILES);
    assert.strictEqual(profile?.name, "rust");
  });
});
