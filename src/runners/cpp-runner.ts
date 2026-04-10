import { RunnerAdapter } from "./adapter";

export function createCppRunner(): RunnerAdapter {
  return {
    async prepare() {
      throw new Error("not implemented");
    }
  };
}
