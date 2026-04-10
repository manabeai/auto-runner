export interface RunToken {
  key: string;
  sequence: number;
}

export function createRunCoordinator() {
  const latest = new Map<string, number>();

  return {
    start(key: string): RunToken {
      const sequence = (latest.get(key) ?? 0) + 1;
      latest.set(key, sequence);
      return { key, sequence };
    },
    isCurrent(token: RunToken): boolean {
      return latest.get(token.key) === token.sequence;
    }
  };
}
