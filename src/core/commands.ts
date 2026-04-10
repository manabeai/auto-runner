export const OPEN_PANEL_COMMAND = "autoRunner.open";
export const RUN_NOW_COMMAND = "autoRunner.runNow";
export const SAVE_TEST_CASE_COMMAND = "autoRunner.saveTestCase";
export const ADD_TEST_CASE_COMMAND = "autoRunner.addTestCase";
export const PROFILES_DEFAULTS_ENABLED_SETTING = "profiles.defaultsEnabled";
export const PROFILES_OVERRIDES_SETTING = "profiles.overrides";
export const RUN_TIMEOUT_SECONDS_SETTING = "runTimeoutSeconds";
export const WATCH_TARGETS_SETTING = "watch.targets";
export const TESTS_SETTING = "tests";
export const TEST_CASE_CREATION_SETTING = "testCaseCreation";
export const DEFAULT_RUN_TIMEOUT_SECONDS = 10;

export function resolveRunNowSourceFile(argument: unknown, activeEditorFilePath?: string): string | undefined {
  if (typeof argument === "string" && argument.length > 0) {
    return argument;
  }

  return activeEditorFilePath;
}

export function sanitizeRunTimeoutSeconds(
  value: unknown,
  fallback = DEFAULT_RUN_TIMEOUT_SECONDS
): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }

  return Math.max(1, Math.round(numeric));
}
