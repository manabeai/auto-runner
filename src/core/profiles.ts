export interface CommandProfile {
  name: string;
  match: string[];
  build?: string;
  run: string;
  cwd?: string;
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
    cwd: "{{dir}}"
  },
  {
    name: "rust",
    match: ["**/main.rs"],
    run: "cargo run --quiet --bin {{problemName}}",
    cwd: "{{dir}}"
  },
  {
    name: "cpp",
    match: ["**/main.cpp"],
    build: "mkdir -p .auto-runner-bin && g++ -std=c++20 -O2 {{fileName}} -o .auto-runner-bin/main",
    run: ".auto-runner-bin/main",
    cwd: "{{dir}}"
  }
];
