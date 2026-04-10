import * as assert from "assert";
import { describe, test } from "node:test";
import { createEmptyTestCase, resolveNextCaseName } from "../../core/test-case-editor";
import { DEFAULT_TEST_CASE_CREATION_SETTINGS, DEFAULT_TEST_DISCOVERY_SETTINGS } from "../../core/settings";

describe("test case editor", () => {
  test("picks the next numbered sample case name", () => {
    assert.strictEqual(resolveNextCaseName(["sample-1", "sample-3", "custom"], DEFAULT_TEST_CASE_CREATION_SETTINGS), "sample-4");
    assert.strictEqual(resolveNextCaseName([], DEFAULT_TEST_CASE_CREATION_SETTINGS), "sample-1");
  });

  test("creates empty test case files under the tests directory", () => {
    const testCase = createEmptyTestCase(
      "/workspace/abc001/a",
      ["sample-1"],
      DEFAULT_TEST_DISCOVERY_SETTINGS,
      DEFAULT_TEST_CASE_CREATION_SETTINGS
    );

    assert.deepStrictEqual(testCase, {
      name: "sample-2",
      input: "",
      expected: "",
      inputFile: "/workspace/abc001/a/tests/sample-2.in",
      outputFile: "/workspace/abc001/a/tests/sample-2.out"
    });
  });

  test("supports custom file patterns and case-name templates", () => {
    const testCase = createEmptyTestCase(
      "/workspace/abc001/a",
      ["case-01", "case-02"],
      {
        directory: "samples",
        inputPattern: "input-{{caseName}}.txt",
        outputPattern: "../answers/output-{{caseName}}.txt"
      },
      {
        nameTemplate: "case-{{n}}"
      }
    );

    assert.deepStrictEqual(testCase, {
      name: "case-3",
      input: "",
      expected: "",
      inputFile: "/workspace/abc001/a/samples/input-case-3.txt",
      outputFile: "/workspace/abc001/a/answers/output-case-3.txt"
    });
  });
});
