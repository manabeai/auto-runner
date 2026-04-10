import { RunnerAdapter } from "./adapter";

export function createRustRunner(): RunnerAdapter {
  return {
    async prepare() {
      throw new Error("not implemented");
    }
  };
}
