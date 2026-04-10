import * as fs from "fs/promises";

export async function readTextFile(filePath: string): Promise<string> {
  return fs.readFile(filePath, "utf8");
}

export async function readDirectory(dirPath: string): Promise<string[]> {
  return fs.readdir(dirPath);
}
