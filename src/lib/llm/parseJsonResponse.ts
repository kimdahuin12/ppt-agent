import { jsonrepair } from "jsonrepair";

function extractJsonText(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "{}";

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }

  return trimmed;
}

export function parseJsonResponse<T>(text: string): T {
  const extracted = extractJsonText(text);

  try {
    return JSON.parse(extracted) as T;
  } catch (firstError) {
    try {
      return JSON.parse(jsonrepair(extracted)) as T;
    } catch {
      const preview = extracted.slice(0, 400).replace(/\s+/g, " ");
      const message =
        firstError instanceof Error ? firstError.message : "Invalid JSON";
      throw new Error(`${message} (response preview: ${preview}...)`);
    }
  }
}
