import * as assert from "assert";
import { describe, test } from "node:test";
import {
  DEFAULT_TEST_CASE_CREATION_SETTINGS,
  DEFAULT_TEST_DISCOVERY_SETTINGS,
  DEFAULT_WATCH_TARGETS,
  describeTestDiscoverySettings,
  renderCasePattern,
  sanitizeTestCaseCreationSettings,
  sanitizeTestDiscoverySettings,
  sanitizeWatchTargets
} from "../../core/settings";

describe("settings helpers", () => {
  test("falls back to default watch targets when config is invalid", () => {
    const targets = sanitizeWatchTargets("invalid", DEFAULT_WATCH_TARGETS);
    assert.deepStrictEqual(targets, DEFAULT_WATCH_TARGETS);
  });

  test("accepts custom test discovery settings", () => {
    const settings = sanitizeTestDiscoverySettings(
      {
        directory: "samples",
        inputPattern: "input-{{caseName}}.txt",
        outputPattern: "../answers/output-{{caseName}}.txt"
      },
      DEFAULT_TEST_DISCOVERY_SETTINGS
    );

    assert.deepStrictEqual(settings, {
      directory: "samples",
      inputPattern: "input-{{caseName}}.txt",
      outputPattern: "../answers/output-{{caseName}}.txt"
    });
    assert.strictEqual(renderCasePattern(settings.outputPattern, "01"), "../answers/output-01.txt");
  });

  test("requires a sequence token in the case creation template", () => {
    const settings = sanitizeTestCaseCreationSettings(
      { nameTemplate: "sample" },
      DEFAULT_TEST_CASE_CREATION_SETTINGS
    );

    assert.deepStrictEqual(settings, DEFAULT_TEST_CASE_CREATION_SETTINGS);
  });

  test("describes test discovery rules for the viewer", () => {
    assert.strictEqual(
      describeTestDiscoverySettings(DEFAULT_TEST_DISCOVERY_SETTINGS),
      'Look under "tests" using *.in -> {{caseName}}.out.'
    );
  });
});
