import * as assert from "assert";
import { describe, test } from "node:test";
import { loadTestCases } from "../../core/test-case-loader";

describe("loadTestCases", () => {
  test("pairs .in and .out files by basename", async () => {
    const fileMap = new Map<string, string>([
      ["/tmp/tests/sample-1.in", "1 2\n"],
      ["/tmp/tests/sample-1.out", "3\n"]
    ]);

    const cases = await loadTestCases("/tmp", {
      readFile: async (filePath: string) => fileMap.get(filePath) ?? "",
      readDir: async () => ["sample-1.in", "sample-1.out"]
    });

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
    const cases = await loadTestCases("/tmp", {
      readFile: async () => "",
      readDir: async () => {
        const error = new Error("ENOENT: no such file or directory");
        (error as NodeJS.ErrnoException).code = "ENOENT";
        throw error;
      }
    });

    assert.deepStrictEqual(cases, []);
  });
});
