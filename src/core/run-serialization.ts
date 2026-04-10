export interface RunToken {
  key: string;
  sequence: number;
  signal: AbortSignal;
}

export function createRunCoordinator() {
  const latest = new Map<string, { sequence: number; controller: AbortController }>();

  return {
    start(key: string): RunToken {
      const previous = latest.get(key);
      previous?.controller.abort();

      const controller = new AbortController();
      const sequence = (previous?.sequence ?? 0) + 1;
      latest.set(key, { sequence, controller });
      return { key, sequence, signal: controller.signal };
    },
    finish(token: RunToken): void {
      const current = latest.get(token.key);
      if (current?.sequence === token.sequence) {
        latest.delete(token.key);
      }
    },
    isCurrent(token: RunToken): boolean {
      return latest.get(token.key)?.sequence === token.sequence;
    }
  };
}
