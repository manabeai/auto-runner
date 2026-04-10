import * as assert from "assert";
import { describe, test } from "node:test";
import { renderPanelHtml } from "../../view/render";

describe("renderPanelHtml", () => {
  test("renders stderr section separately from stdout", () => {
    const html = renderPanelHtml({
      kind: "success",
      target: {
        sourceFile: "/workspace/abc001/a/main.py",
        problemDir: "/workspace/abc001/a",
        language: "python"
      },
      summary: { passed: 0, total: 1 },
      cases: [
        {
          name: "sample-1",
          expected: "2\n",
          stdout: "3\n",
          stderr: "debug line\n",
          exitCode: 0,
          durationMs: 3,
          status: "failed"
        }
      ]
    });

    assert.match(html, /debug line/);
    assert.match(html, /sample-1/);
    assert.match(html, /Run Now/);
  });
});
