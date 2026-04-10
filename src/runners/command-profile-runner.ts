import { CommandProfile } from "../core/profiles";
import { resolveTemplateRecord, resolveTemplateString, TemplateContext } from "../core/template-resolver";
import { execCommand, ExecFileResult } from "../utils/process";

export interface PreparedCommandProfileRunner {
  run(stdin: string, signal?: AbortSignal): Promise<ExecFileResult>;
}

interface CommandPort {
  execCommand(
    command: string,
    input: string,
    cwd: string,
    env?: NodeJS.ProcessEnv,
    timeoutMs?: number,
    signal?: AbortSignal
  ): Promise<ExecFileResult>;
}

export function createCommandProfileRunner(port: CommandPort = { execCommand }) {
  return {
    async prepare(
      profile: CommandProfile,
      context: TemplateContext,
      signal?: AbortSignal
    ): Promise<PreparedCommandProfileRunner> {
      const cwd = profile.cwd ? resolveTemplateString(profile.cwd, context) : context.dir;
      const env = resolveTemplateRecord(profile.env, context);
      const timeoutMs = profile.timeoutMs;

      if (profile.build) {
        const buildCommand = resolveTemplateString(profile.build, context);
        const buildResult = await port.execCommand(buildCommand, "", cwd, env, timeoutMs, signal);
        if (buildResult.exitCode !== 0) {
          throw new Error(buildResult.stderr || `build failed with exit code ${buildResult.exitCode}`);
        }
      }

      const runCommand = resolveTemplateString(profile.run, context);
      return {
        async run(stdin: string, runSignal = signal) {
          return port.execCommand(runCommand, stdin, cwd, env, timeoutMs, runSignal);
        }
      };
    }
  };
}
