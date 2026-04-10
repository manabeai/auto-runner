export type SupportedLanguage = string;

export interface RunTarget {
  sourceFile: string;
  problemDir: string;
  language: SupportedLanguage;
}

export interface TestCaseDefinition {
  name: string;
  input: string;
  expected: string;
  inputFile: string;
  outputFile: string;
}
