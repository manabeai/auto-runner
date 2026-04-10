import * as assert from "assert";
import { describe, test } from "node:test";
import { loadTestCases } from "../../core/test-case-loader";
import { DEFAULT_TEST_DISCOVERY_SETTINGS } from "../../core/settings";

describe("loadTestCases", () => {
  test("pairs .in and .out files by basename", async () => {
    const fileMap = new Map<string, string>([
      ["/tmp/tests/sample-1.in", "1 2\n"],
      ["/tmp/tests/sample-1.out", "3\n"]
    ]);

    const cases = await loadTestCases(
      "/tmp",
      {
        readFile: async (filePath: string) => fileMap.get(filePath) ?? "",
        readDir: async () => ["sample-1.in", "sample-1.out"]
      },
      DEFAULT_TEST_DISCOVERY_SETTINGS
    );

    assert.deepStrictEqual(cases, [
      {
        name: "sample-1",
        input: "1 2\n",
        expected: "3\n",
        inputFile: "/tmp/tests/sample-1.in",
        outputFile: "/tmp/tests/sample-1.out"
      }
    ]);
  });

  test("returns empty list when tests directory does not exist", async () => {
    const cases = await loadTestCases(
      "/tmp",
      {
        readFile: async () => "",
        readDir: async () => {
          const error = new Error("ENOENT: no such file or directory");
          (error as NodeJS.ErrnoException).code = "ENOENT";
          throw error;
        }
      },
      DEFAULT_TEST_DISCOVERY_SETTINGS
    );

    assert.deepStrictEqual(cases, []);
  });

  test("supports custom directories and file patterns", async () => {
    const fileMap = new Map<string, string>([
      ["/tmp/samples/input-01.txt", "4\n"],
      ["/tmp/answers/output-01.txt", "7\n"]
    ]);

    const cases = await loadTestCases("/tmp", {
      readFile: async (filePath: string) => fileMap.get(filePath) ?? "",
      readDir: async (dirPath: string) => {
        if (dirPath === "/tmp/samples") {
          return ["input-01.txt"];
        }

        return [];
      }
    }, {
      directory: "samples",
      inputPattern: "input-{{caseName}}.txt",
      outputPattern: "../answers/output-{{caseName}}.txt"
    });

    assert.deepStrictEqual(cases, [
      {
        name: "01",
        input: "4\n",
        expected: "7\n",
        inputFile: "/tmp/samples/input-01.txt",
        outputFile: "/tmp/answers/output-01.txt"
      }
    ]);
  });
});
