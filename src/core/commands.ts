export const RUN_NOW_COMMAND = "autoRunner.runNow";
export const PROFILES_DEFAULTS_ENABLED_SETTING = "profiles.defaultsEnabled";
export const PROFILES_OVERRIDES_SETTING = "profiles.overrides";

export function resolveRunNowSourceFile(argument: unknown, activeEditorFilePath?: string): string | undefined {
  if (typeof argument === "string" && argument.length > 0) {
    return argument;
  }

  return activeEditorFilePath;
}
