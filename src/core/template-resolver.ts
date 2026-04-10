import * as path from "path";

export interface TemplateContext {
  file: string;
  fileName: string;
  dir: string;
  problemName: string;
}

export function createTemplateContext(filePath: string): TemplateContext {
  const dir = path.dirname(filePath);

  return {
    file: filePath,
    fileName: path.basename(filePath),
    dir,
    problemName: path.basename(dir)
  };
}

export function resolveTemplateString(template: string, context: TemplateContext): string {
  return template.replace(/\{\{(file|fileName|dir|problemName)\}\}/g, (_match, key: keyof TemplateContext) => {
    return context[key];
  });
}

export function resolveTemplateRecord(
  values: Record<string, string> | undefined,
  context: TemplateContext
): Record<string, string> | undefined {
  if (!values) {
    return undefined;
  }

  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, resolveTemplateString(value, context)])
  );
}
