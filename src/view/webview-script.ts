declare function acquireVsCodeApi(): {
  postMessage(message: unknown): void;
};

const vscode = acquireVsCodeApi();

window.addEventListener("DOMContentLoaded", () => {
  const timeoutInput = document.getElementById("timeout-seconds") as HTMLInputElement | null;
  const publishTimeout = () => {
    vscode.postMessage({ type: "update-timeout-seconds", value: timeoutInput?.value });
  };

  document.getElementById("run-now")?.addEventListener("click", () => {
    vscode.postMessage({ type: "run-now" });
  });

  timeoutInput?.addEventListener("change", publishTimeout);

  document.getElementById("timeout-increment")?.addEventListener("click", () => {
    timeoutInput?.stepUp();
    publishTimeout();
  });

  document.getElementById("timeout-decrement")?.addEventListener("click", () => {
    timeoutInput?.stepDown();
    publishTimeout();
  });

  document.querySelectorAll<HTMLElement>("[data-action='toggle-editor']").forEach((button) => {
    button.addEventListener("click", () => {
      const editorId = button.dataset.editorId;
      const filePath = button.dataset.filePath;
      const editor = editorId ? (document.getElementById(editorId) as HTMLTextAreaElement | null) : null;
      if (!editor || !filePath) {
        return;
      }

      if (editor.hasAttribute("readonly")) {
        editor.removeAttribute("readonly");
        editor.focus();
        editor.setSelectionRange(editor.value.length, editor.value.length);
        button.textContent = "Save";
        button.dataset.mode = "save";
        button.classList.add("is-editing");
        return;
      }

      editor.setAttribute("readonly", "true");
      button.textContent = "Edit";
      button.dataset.mode = "edit";
      button.classList.remove("is-editing");
      vscode.postMessage({ type: "save-test-case", filePath, content: editor.value });
    });
  });

  document.getElementById("add-case")?.addEventListener("click", () => {
    const button = document.getElementById("add-case");
    const existingCases = button?.getAttribute("data-existing-cases") ?? "[]";
    vscode.postMessage({ type: "add-test-case", existingCases });
  });
});
