import { SupportedLanguage } from "./types";

const CASE_NAME_TOKEN = "{{caseName}}";
const SEQUENCE_TOKEN = "{{n}}";

export interface WatchTargetSetting {
  language: SupportedLanguage;
  match: string[];
  problemDirTemplate: string;
}

export interface TestDiscoverySettings {
  directory: string;
  inputPattern: string;
  outputPattern: string;
}

export interface TestCaseCreationSettings {
  nameTemplate: string;
}

export const DEFAULT_WATCH_TARGETS: WatchTargetSetting[] = [
  { language: "rust", match: ["**/main.rs"], problemDirTemplate: "{{dir}}" },
  { language: "python", match: ["**/main.py"], problemDirTemplate: "{{dir}}" },
  { language: "cpp", match: ["**/main.cpp"], problemDirTemplate: "{{dir}}" }
];

export const DEFAULT_TEST_DISCOVERY_SETTINGS: TestDiscoverySettings = {
  directory: "tests",
  inputPattern: "*.in",
  outputPattern: "{{caseName}}.out"
};

export const DEFAULT_TEST_CASE_CREATION_SETTINGS: TestCaseCreationSettings = {
  nameTemplate: "sample-{{n}}"
};

export function sanitizeWatchTargets(
  value: unknown,
  fallback: WatchTargetSetting[] = DEFAULT_WATCH_TARGETS
): WatchTargetSetting[] {
  if (!Array.isArray(value)) {
    return cloneWatchTargets(fallback);
  }

  const sanitized = value
    .map((item) => sanitizeWatchTarget(item))
    .filter((item): item is WatchTargetSetting => Boolean(item));

  return sanitized.length > 0 ? sanitized : cloneWatchTargets(fallback);
}

export function sanitizeTestDiscoverySettings(
  value: unknown,
  fallback: TestDiscoverySettings = DEFAULT_TEST_DISCOVERY_SETTINGS
): TestDiscoverySettings {
  const directory = sanitizeStringField(value, "directory", fallback.directory);
  const inputPattern = sanitizeCasePattern(sanitizeStringField(value, "inputPattern", fallback.inputPattern), fallback.inputPattern);
  const outputPattern = sanitizeCasePattern(
    sanitizeStringField(value, "outputPattern", fallback.outputPattern),
    fallback.outputPattern
  );

  return { directory, inputPattern, outputPattern };
}

export function sanitizeTestCaseCreationSettings(
  value: unknown,
  fallback: TestCaseCreationSettings = DEFAULT_TEST_CASE_CREATION_SETTINGS
): TestCaseCreationSettings {
  const nameTemplate = sanitizeNameTemplate(sanitizeStringField(value, "nameTemplate", fallback.nameTemplate), fallback.nameTemplate);
  return { nameTemplate };
}

export function describeTestDiscoverySettings(settings: TestDiscoverySettings): string {
  return `Look under "${settings.directory}" using ${settings.inputPattern} -> ${settings.outputPattern}.`;
}

export function extractCaseName(fileName: string, pattern: string): string | undefined {
  const regex = new RegExp(`^${escapeRegExp(toCasePattern(pattern)).replace(escapeRegExp(CASE_NAME_TOKEN), "(.+?)")}$`);
  const match = regex.exec(fileName);
  return match?.[1];
}

export function renderCasePattern(pattern: string, caseName: string): string {
  return toCasePattern(pattern).replaceAll(CASE_NAME_TOKEN, caseName);
}

export function renderSequenceTemplate(template: string, n: number): string {
  return template.replaceAll(SEQUENCE_TOKEN, String(n));
}

export function readSequenceNumbers(names: string[], template: string): number[] {
  const regex = new RegExp(`^${escapeRegExp(template).replace(escapeRegExp(SEQUENCE_TOKEN), "(\\d+)")}$`);

  return names
    .map((name) => regex.exec(name))
    .filter((match): match is RegExpExecArray => Boolean(match))
    .map((match) => Number(match[1]))
    .filter((value) => Number.isFinite(value));
}

function sanitizeWatchTarget(value: unknown): WatchTargetSetting | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const language = Reflect.get(value, "language");
  const match = Reflect.get(value, "match");
  const problemDirTemplate = Reflect.get(value, "problemDirTemplate");
  if (typeof language !== "string" || !Array.isArray(match)) {
    return undefined;
  }

  const sanitizedMatch = match.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  if (sanitizedMatch.length === 0) {
    return undefined;
  }

  return {
    language,
    match: sanitizedMatch,
    problemDirTemplate:
      typeof problemDirTemplate === "string" && problemDirTemplate.trim().length > 0
        ? problemDirTemplate
        : "{{dir}}"
  };
}

function sanitizeCasePattern(value: string, fallback: string): string {
  const normalized = toCasePattern(value);
  return normalized.includes(CASE_NAME_TOKEN) ? value : fallback;
}

function sanitizeNameTemplate(value: string, fallback: string): string {
  return value.includes(SEQUENCE_TOKEN) ? value : fallback;
}

function sanitizeStringField(value: unknown, key: string, fallback: string): string {
  if (!value || typeof value !== "object") {
    return fallback;
  }

  const field = Reflect.get(value, key);
  return typeof field === "string" && field.trim().length > 0 ? field.trim() : fallback;
}

function toCasePattern(pattern: string): string {
  if (pattern.includes(CASE_NAME_TOKEN)) {
    return pattern;
  }

  if (pattern.includes("*")) {
    return pattern.replace(/\*/g, CASE_NAME_TOKEN);
  }

  return pattern;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cloneWatchTargets(targets: WatchTargetSetting[]): WatchTargetSetting[] {
  return targets.map((target) => ({ ...target, match: [...target.match] }));
}
