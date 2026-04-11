import * as path from "path";
import { resolveProfile } from "./profile-settings";
import { CommandProfile } from "./profiles";
import { createTemplateContext, resolveTemplateString } from "./template-resolver";
import { RunTarget } from "./types";

export function resolveRunTarget(
  sourceFile: string,
  profiles: CommandProfile[]
): RunTarget | null {
  const profile = resolveProfile(sourceFile, profiles);
  if (!profile) {
    return null;
  }

  return resolveRunTargetForProfile(sourceFile, profile);
}

export function resolveRunTargetForProfile(
  sourceFile: string,
  profile: CommandProfile
): RunTarget {
  const context = createTemplateContext(sourceFile);
  const resolvedProblemDir = resolveProblemDir(profile.problemDirTemplate ?? "{{dir}}", context.dir, context);
  return {
    sourceFile,
    problemDir: resolvedProblemDir,
    profileName: profile.name
  };
}

function resolveProblemDir(template: string, baseDir: string, context: ReturnType<typeof createTemplateContext>): string {
  const resolved = resolveTemplateString(template, context);
  return path.isAbsolute(resolved) ? path.normalize(resolved) : path.resolve(baseDir, resolved);
}
