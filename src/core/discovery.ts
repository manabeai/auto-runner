import * as path from "path";
import { createTemplateContext, resolveTemplateString } from "./template-resolver";
import { DEFAULT_WATCH_TARGETS, WatchTargetSetting } from "./settings";
import { RunTarget } from "./types";

export function resolveRunTarget(
  sourceFile: string,
  targets: WatchTargetSetting[] = DEFAULT_WATCH_TARGETS
): RunTarget | null {
  const context = createTemplateContext(sourceFile);

  for (const target of targets) {
    if (!target.match.some((pattern) => matchesPattern(sourceFile, pattern))) {
      continue;
    }

    const resolvedProblemDir = resolveProblemDir(target.problemDirTemplate, context.dir, context);
    return {
      sourceFile,
      problemDir: resolvedProblemDir,
      language: target.language
    };
  }

  return null;
}

function resolveProblemDir(template: string, baseDir: string, context: ReturnType<typeof createTemplateContext>): string {
  const resolved = resolveTemplateString(template, context);
  return path.isAbsolute(resolved) ? path.normalize(resolved) : path.resolve(baseDir, resolved);
}

function matchesPattern(filePath: string, pattern: string): boolean {
  const normalizedPath = normalizePath(filePath);
  const normalizedPattern = normalizePath(pattern);
  const regex = new RegExp(
    `^${normalizedPattern
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/\*\*/g, "__DOUBLE_STAR__")
      .replace(/\*/g, "[^/]*")
      .replace(/__DOUBLE_STAR__/g, ".*")}$`
  );

  return regex.test(normalizedPath);
}

function normalizePath(value: string): string {
  return value.replace(/\\/g, "/");
}
