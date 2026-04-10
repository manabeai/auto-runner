export const RUN_NOW_COMMAND = "autoRunner.runNow";

export function resolveRunNowSourceFile(argument: unknown, activeEditorFilePath?: string): string | undefined {
  if (typeof argument === "string" && argument.length > 0) {
    return argument;
  }

  return activeEditorFilePath;
}
