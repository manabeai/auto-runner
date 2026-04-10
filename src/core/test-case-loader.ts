import * as path from "path";
import { DEFAULT_TEST_DISCOVERY_SETTINGS, extractCaseName, renderCasePattern, TestDiscoverySettings } from "./settings";
import { TestCaseDefinition } from "./types";

export interface FileSystemPort {
  readDir(dirPath: string): Promise<string[]>;
  readFile(filePath: string): Promise<string>;
}

export async function loadTestCases(
  problemDir: string,
  fsPort: FileSystemPort,
  settings: TestDiscoverySettings = DEFAULT_TEST_DISCOVERY_SETTINGS
): Promise<TestCaseDefinition[]> {
  const testsDir = path.join(problemDir, settings.directory);
  let entries: string[];
  try {
    entries = await fsPort.readDir(testsDir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }

    throw error;
  }

  const inputEntries = entries
    .map((name) => ({ name, caseName: extractCaseName(name, settings.inputPattern) }))
    .filter((entry): entry is { name: string; caseName: string } => typeof entry.caseName === "string")
    .sort((left, right) => left.name.localeCompare(right.name));

  return Promise.all(
    inputEntries.map(async ({ name, caseName }) => {
      const outputName = renderCasePattern(settings.outputPattern, caseName);
      const inputFile = path.join(testsDir, name);
      const outputFile = path.join(testsDir, outputName);

      return {
        name: caseName,
        input: await fsPort.readFile(inputFile),
        expected: await fsPort.readFile(outputFile),
        inputFile,
        outputFile
      };
    })
  );
}
