import * as path from "path";
import { RunTarget, SupportedLanguage } from "./types";

const SUPPORTED_FILES: Record<string, SupportedLanguage> = {
  "main.rs": "rust",
  "main.py": "python",
  "main.cpp": "cpp"
};

export function resolveRunTarget(sourceFile: string): RunTarget | null {
  const baseName = path.basename(sourceFile);
  const language = SUPPORTED_FILES[baseName];
  if (!language) {
    return null;
  }

  return {
    sourceFile,
    problemDir: path.dirname(sourceFile),
    language
  };
}
