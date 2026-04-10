import { CommandProfile, DEFAULT_PROFILES, ProfileSettings } from "./profiles";

export { DEFAULT_PROFILES };

export function mergeProfiles(
  settings: ProfileSettings,
  defaults: CommandProfile[] = DEFAULT_PROFILES
): CommandProfile[] {
  const merged = settings.defaultsEnabled ? [...defaults] : [];

  for (const override of settings.overrides) {
    const index = merged.findIndex((profile) => profile.name === override.name);
    if (index >= 0) {
      merged[index] = override;
    } else {
      merged.push(override);
    }
  }

  return merged;
}

export function resolveProfile(filePath: string, profiles: CommandProfile[]): CommandProfile | undefined {
  return profiles.find((profile) => profile.match.some((pattern) => matchesPattern(filePath, pattern)));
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
