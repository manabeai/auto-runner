import * as assert from "assert";
import { describe, test } from "node:test";
import * as fs from "fs";
import * as path from "path";

describe("launch configuration", () => {
  test("starts extension host in an isolated window", () => {
    const launchPath = path.join(process.cwd(), ".vscode", "launch.json");
    const launch = JSON.parse(fs.readFileSync(launchPath, "utf8"));
    const configuration = launch.configurations.find((item: { name?: string }) => item.name === "Run Sample Judge Extension");

    assert.ok(configuration);
    assert.ok(Array.isArray(configuration.args));
    assert.ok(configuration.args.includes("--disable-extensions"));
    assert.ok(configuration.args.includes("${workspaceFolder}"));
  });
});
