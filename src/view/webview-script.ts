declare function acquireVsCodeApi(): {
  postMessage(message: unknown): void;
};

const vscode = acquireVsCodeApi();

window.addEventListener("DOMContentLoaded", () => {
  document.getElementById("run-now")?.addEventListener("click", () => {
    vscode.postMessage({ type: "run-now" });
  });
});
