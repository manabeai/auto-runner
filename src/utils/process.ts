import { exec as nodeExec, execFile as nodeExecFile } from "child_process";

export interface ExecFileResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
}

export async function execFile(
  command: string,
  args: string[],
  input: string,
  cwd: string
): Promise<ExecFileResult> {
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const child = nodeExecFile(command, args, { cwd }, (error, stdout, stderr) => {
      resolve({
        stdout: stdout ?? "",
        stderr: stderr ?? "",
        exitCode: error && "code" in error ? Number(error.code) : 0,
        durationMs: Date.now() - startedAt
      });
    });

    child.on("error", reject);
    child.stdin?.write(input);
    child.stdin?.end();
  });
}

export async function execCommand(
  command: string,
  input: string,
  cwd: string,
  env?: NodeJS.ProcessEnv,
  timeoutMs?: number,
  signal?: AbortSignal
): Promise<ExecFileResult> {
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    let settled = false;
    const finishResolve = (result: ExecFileResult) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };
    const finishReject = (error: unknown) => {
      if (!settled) {
        settled = true;
        reject(error);
      }
    };
    const child = nodeExec(
      command,
      { cwd, env: env ? { ...process.env, ...env } : process.env, timeout: timeoutMs, signal },
      (error, stdout, stderr) => {
        if (isAbortError(error)) {
          finishReject(error);
          return;
        }

        finishResolve({
          stdout: stdout ?? "",
          stderr: resolveStderr(stderr, error),
          exitCode: resolveExitCode(error),
          durationMs: Date.now() - startedAt
        });
      }
    );

    child.on("error", finishReject);
    child.stdin?.write(input);
    child.stdin?.end();
  });
}

function isAbortError(error: unknown): error is Error {
  return error instanceof Error && error.name === "AbortError";
}

function resolveExitCode(error: unknown): number | null {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return 0;
  }

  const code = Reflect.get(error, "code");
  return typeof code === "number" ? code : null;
}

function resolveStderr(stderr: string | undefined, error: unknown): string {
  if (stderr && stderr.length > 0) {
    return stderr;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "";
}
