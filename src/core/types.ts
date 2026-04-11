export interface RunTarget {
  sourceFile: string;
  problemDir: string;
  profileName: string;
}

export interface TestCaseDefinition {
  name: string;
  input: string;
  expected: string;
  inputFile: string;
  outputFile: string;
}
