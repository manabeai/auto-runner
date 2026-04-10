import * as path from "path";
import { TestCaseDefinition } from "./types";

export interface FileSystemPort {
  readDir(dirPath: string): Promise<string[]>;
  readFile(filePath: string): Promise<string>;
}

export async function loadTestCases(
  problemDir: string,
  fsPort: FileSystemPort
): Promise<TestCaseDefinition[]> {
  const testsDir = path.join(problemDir, "tests");
  const entries = await fsPort.readDir(testsDir);
  const inputFiles = entries.filter((name) => name.endsWith(".in")).sort();

  return Promise.all(
    inputFiles.map(async (inputName) => {
      const caseName = inputName.slice(0, -3);
      const outputName = `${caseName}.out`;
      const inputFile = path.join(testsDir, inputName);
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
