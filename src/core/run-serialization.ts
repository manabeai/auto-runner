export interface RunToken {
  key: string;
  sequence: number;
}

export function createRunCoordinator() {
  const latest = new Map<string, number>();
  const pending = new Map<string, Promise<unknown>>();

  return {
    start(key: string): RunToken {
      const sequence = (latest.get(key) ?? 0) + 1;
      latest.set(key, sequence);
      return { key, sequence };
    },
    async enqueue<T>(token: RunToken, work: () => Promise<T>): Promise<T> {
      const previous = pending.get(token.key) ?? Promise.resolve();
      const current = previous.catch(() => undefined).then(work);
      const guardedCurrent = current.catch(() => undefined);
      pending.set(token.key, guardedCurrent);

      try {
        return await current;
      } finally {
        if (pending.get(token.key) === guardedCurrent) {
          pending.delete(token.key);
        }
      }
    },
    isCurrent(token: RunToken): boolean {
      return latest.get(token.key) === token.sequence;
    }
  };
}
