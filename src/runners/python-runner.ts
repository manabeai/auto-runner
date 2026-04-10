import { RunnerAdapter } from "./adapter";

export function createPythonRunner(): RunnerAdapter {
  return {
    async prepare() {
      throw new Error("not implemented");
    }
  };
}
