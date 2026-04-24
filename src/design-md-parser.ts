import { readFileSync } from "fs";

export interface DesignMdTokens {
  name: string;
  colors: Record<string, string>;
  rounded: Record<string, string>;
  spacing: Record<string, string>;
  components: Record<string, Record<string, string>>;
}

export function parseDesignMd(path: string): DesignMdTokens {
  const content = readFileSync(path, "utf-8");

  // extract YAML front matter
  const fmMatch = content.match(/^---\n([\s\S]+?)\n---/);
  if (!fmMatch) throw new Error("No YAML front matter found in DESIGN.md");

  const yaml = fmMatch[1];

  return {
    name: extractScalar(yaml, "name") ?? "Unknown",
    colors: extractMapping(yaml, "colors"),
    rounded: extractMapping(yaml, "rounded"),
    spacing: extractMapping(yaml, "spacing"),
    components: extractNestedMapping(yaml, "components"),
  };
}

function extractScalar(yaml: string, key: string): string | null {
  const m = yaml.match(new RegExp(`^${key}:\\s*"?([^"\\n]+)"?`, "m"));
  return m ? m[1].trim() : null;
}

function extractMapping(yaml: string, key: string): Record<string, string> {
  const result: Record<string, string> = {};
  const sectionRe = new RegExp(`^${key}:\\n((?:  [^\\n]+\\n?)*)`, "m");
  const section = yaml.match(sectionRe);
  if (!section) return result;

  const lines = section[1].split("\n");
  for (const line of lines) {
    const m = line.match(/^\s{2}([\w-]+):\s*"?([^"]+)"?/);
    if (m) result[m[1].trim()] = m[2].trim();
  }
  return result;
}

function extractNestedMapping(
  yaml: string,
  key: string
): Record<string, Record<string, string>> {
  const result: Record<string, Record<string, string>> = {};
  const sectionRe = new RegExp(`^${key}:\\n((?:  [^\\n]+\\n?)*)`, "m");
  const section = yaml.match(sectionRe);
  if (!section) return result;

  const lines = section[1].split("\n");
  let currentKey = "";

  for (const line of lines) {
    const topLevel = line.match(/^  ([\w-]+):$/);
    if (topLevel) {
      currentKey = topLevel[1];
      result[currentKey] = {};
      continue;
    }
    const nested = line.match(/^    ([\w-]+):\s*"?([^"]+)"?/);
    if (nested && currentKey) {
      result[currentKey][nested[1]] = nested[2].trim();
    }
  }
  return result;
}

// resolve a token reference like "{colors.primary}" to its hex value
export function resolveTokenRef(
  ref: string,
  tokens: DesignMdTokens
): string | null {
  const m = ref.match(/^\{([\w.]+)\}$/);
  if (!m) return ref; // not a reference, return as-is

  const parts = m[1].split(".");
  if (parts[0] === "colors" && parts[1]) return tokens.colors[parts[1]] ?? null;
  if (parts[0] === "rounded" && parts[1]) return tokens.rounded[parts[1]] ?? null;
  if (parts[0] === "spacing" && parts[1]) return tokens.spacing[parts[1]] ?? null;
  return null;
}
