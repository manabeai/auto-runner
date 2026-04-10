import * as assert from "assert";
import { describe, test } from "node:test";
import { createTemplateContext, resolveTemplateString } from "../../core/template-resolver";

describe("template resolver", () => {
  test("expands file variables", () => {
    const context = createTemplateContext("/workspace/abc001/a/main.rs");
    const resolved = resolveTemplateString("cargo run --bin {{problemName}}", context);
    assert.strictEqual(resolved, "cargo run --bin a");
  });
});
