import * as fs from "fs/promises";

export async function readFile(filePath: string): Promise<string> {
  return fs.readFile(filePath, "utf8");
}

export async function readDir(dirPath: string): Promise<string[]> {
  return fs.readdir(dirPath);
}
