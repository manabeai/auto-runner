const CASE_NAME_TOKEN = "{{caseName}}";
const SEQUENCE_TOKEN = "{{n}}";

export interface TestDiscoverySettings {
  directory: string;
  inputPattern: string;
  outputPattern: string;
}

export interface TestCaseCreationSettings {
  nameTemplate: string;
}

export const DEFAULT_TEST_DISCOVERY_SETTINGS: TestDiscoverySettings = {
  directory: "tests",
  inputPattern: "*.in",
  outputPattern: "{{caseName}}.out"
};

export const DEFAULT_TEST_CASE_CREATION_SETTINGS: TestCaseCreationSettings = {
  nameTemplate: "sample-{{n}}"
};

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
