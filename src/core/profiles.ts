export interface CommandProfile {
  name: string;
  match: string[];
  build?: string;
  run: string;
  cwd?: string;
  problemDirTemplate?: string;
  env?: Record<string, string>;
  timeoutMs?: number;
}

export interface ProfileSettings {
  defaultsEnabled: boolean;
  overrides: CommandProfile[];
}

export const DEFAULT_PROFILES: CommandProfile[] = [
  {
    name: "python",
    match: ["**/main.py"],
    run: "python3 {{fileName}}",
    cwd: "{{dir}}",
    problemDirTemplate: "{{dir}}"
  },
  {
    name: "rust",
    match: ["**/main.rs"],
    run: "cargo run --quiet --bin {{problemName}}",
    cwd: "{{dir}}",
    problemDirTemplate: "{{dir}}"
  },
  {
    name: "cpp",
    match: ["**/main.cpp"],
    build: "mkdir -p .sample-judge-bin && g++ -std=c++20 -O2 {{fileName}} -o .sample-judge-bin/main",
    run: ".sample-judge-bin/main",
    cwd: "{{dir}}",
    problemDirTemplate: "{{dir}}"
  }
];
