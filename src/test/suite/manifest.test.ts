import * as assert from "assert";
import { describe, test } from "node:test";
import * as fs from "fs";
import * as path from "path";

describe("extension manifest", () => {
  test("declares the required publisher field", () => {
    const manifestPath = path.join(process.cwd(), "package.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

    assert.strictEqual(typeof manifest.publisher, "string");
    assert.notStrictEqual(manifest.publisher.length, 0);
  });

  test("declares listing metadata for packaged installs", () => {
    const manifestPath = path.join(process.cwd(), "package.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

    assert.strictEqual(typeof manifest.description, "string");
    assert.notStrictEqual(manifest.description.length, 0);
    assert.ok(Array.isArray(manifest.categories));
    assert.ok(manifest.categories.length > 0);
    assert.ok(Array.isArray(manifest.keywords));
    assert.ok(manifest.keywords.length > 0);
    assert.strictEqual(manifest.homepage, "https://github.com/manabeai/auto-runner");
    assert.strictEqual(manifest.bugs?.url, "https://github.com/manabeai/auto-runner/issues");
    assert.strictEqual(manifest.repository?.url, "https://github.com/manabeai/auto-runner.git");
  });

  test("registers command-driven preview instead of a sidebar view", () => {
    const manifestPath = path.join(process.cwd(), "package.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    const commands = manifest.contributes?.commands ?? [];

    assert.ok(commands.some((command: { command?: string }) => command.command === "autoRunner.open"));
    assert.ok(commands.some((command: { command?: string }) => command.command === "autoRunner.runNow"));
    assert.strictEqual(manifest.contributes?.viewsContainers, undefined);
    assert.strictEqual(manifest.contributes?.views, undefined);
  });

  test("declares configurable profile and test-discovery settings", () => {
    const manifestPath = path.join(process.cwd(), "package.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    const properties = manifest.contributes?.configuration?.properties ?? {};

    assert.ok(properties["autoRunner.profiles.overrides"]);
    assert.ok(properties["autoRunner.tests"]);
    assert.ok(properties["autoRunner.testCaseCreation"]);
    assert.ok(properties["autoRunner.runTimeoutSeconds"]);
  });
});
