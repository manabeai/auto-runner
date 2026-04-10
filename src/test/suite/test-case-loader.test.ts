declare const suite: (name: string, fn: () => void) => void;
declare const test: (name: string, fn: () => void | Promise<void>) => void;

import * as assert from "assert";
import { loadTestCases } from "../../core/test-case-loader";

suite("loadTestCases", () => {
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
});
