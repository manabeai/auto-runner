import * as assert from "assert";
import { describe, test } from "node:test";
import { renderPanelHtml } from "../../view/render";

describe("renderPanelHtml", () => {
  test("renders stderr section separately from stdout", () => {
    const html = renderPanelHtml(
      {
        kind: "success",
        target: {
          sourceFile: "/workspace/abc001/a/main.py",
          problemDir: "/workspace/abc001/a",
          profileName: "python"
        },
        summary: { passed: 0, total: 1 },
        cases: [
          {
            name: "sample-1",
            input: "1 2\n",
            inputFile: "/workspace/abc001/a/tests/sample-1.in",
            expected: "2\n",
            outputFile: "/workspace/abc001/a/tests/sample-1.out",
            stdout: "3\n",
            stderr: "debug line\n",
            exitCode: 0,
            durationMs: 3,
            status: "failed"
          }
        ]
      },
      { timeoutSeconds: 12 }
    );

    assert.match(html, /debug line/);
    assert.match(html, /sample-1/);
    assert.match(html, /Run Now/);
    assert.match(html, /Timeout/);
    assert.match(html, /value="12"/);
    assert.match(html, /timeout-increment/);
    assert.match(html, /timeout-decrement/);
    assert.match(html, /data-action="toggle-editor"/);
    assert.match(html, /data-file-path="\/workspace\/abc001\/a\/tests\/sample-1\.in"/);
    assert.match(html, /data-file-path="\/workspace\/abc001\/a\/tests\/sample-1\.out"/);
    assert.match(html, /\+ Add Test Case/);
  });
});
