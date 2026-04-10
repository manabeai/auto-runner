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
  timeoutMs?: number
): Promise<ExecFileResult> {
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const child = nodeExec(command, { cwd, env: env ? { ...process.env, ...env } : process.env, timeout: timeoutMs }, (error, stdout, stderr) => {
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
