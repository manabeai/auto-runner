import * as path from "path";
import {
  DEFAULT_TEST_CASE_CREATION_SETTINGS,
  DEFAULT_TEST_DISCOVERY_SETTINGS,
  readSequenceNumbers,
  renderCasePattern,
  renderSequenceTemplate,
  TestCaseCreationSettings,
  TestDiscoverySettings
} from "./settings";
import { TestCaseDefinition } from "./types";

export function resolveNextCaseName(
  existingNames: string[],
  creationSettings: TestCaseCreationSettings = DEFAULT_TEST_CASE_CREATION_SETTINGS
): string {
  const numbers = readSequenceNumbers(existingNames, creationSettings.nameTemplate);
  const nextNumber = numbers.length === 0 ? 1 : Math.max(...numbers) + 1;
  return renderSequenceTemplate(creationSettings.nameTemplate, nextNumber);
}

export function createEmptyTestCase(
  problemDir: string,
  existingNames: string[],
  discoverySettings: TestDiscoverySettings = DEFAULT_TEST_DISCOVERY_SETTINGS,
  creationSettings: TestCaseCreationSettings = DEFAULT_TEST_CASE_CREATION_SETTINGS
): TestCaseDefinition {
  const name = resolveNextCaseName(existingNames, creationSettings);
  const testsDir = path.join(problemDir, discoverySettings.directory);

  return {
    name,
    input: "",
    expected: "",
    inputFile: path.join(testsDir, renderCasePattern(discoverySettings.inputPattern, name)),
    outputFile: path.join(testsDir, renderCasePattern(discoverySettings.outputPattern, name))
  };
}
