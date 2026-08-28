import { existsSync, readFileSync, writeFileSync } from "fs";

export function expandEnv(str: string, env: Record<string, string> = process.env as Record<string, string>): string {
  return str.replace(/\$\{([^}]+)\}/g, (_, expr: string) => {
    const [name, def] = expr.split(":-", 2);
    const altSplit = name.split(":+");
    if (expr.includes(":+")) {
      const [n, alt] = expr.split(":+", 2);
      return env[n] ? alt ?? "" : "";
    }
    if (expr.includes(":-")) {
      return env[name] ?? def ?? "";
    }
    if (expr.includes("-")) {
      const dashIdx = expr.indexOf("-");
      const n = expr.slice(0, dashIdx);
      const d = expr.slice(dashIdx + 1);
      return env[n] ?? d;
    }
    return env[expr] ?? "";
  }).replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, n: string) => env[n] ?? "");
}

export function loadDotEnv(filePath: string): void {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    val = expandEnv(val);
    if (!(key in process.env)) process.env[key] = val;
  }
}

export function parseDotEnvFile(filePath: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(filePath)) return out;
  const content = readFileSync(filePath, "utf8");
  for (const line of content.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    out[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

export function writeDotEnv(filePath: string, data: Record<string, string>): void {
  const lines = Object.entries(data).map(([k, v]) => `${k}=${v}`);
  writeFileSync(filePath, lines.join("\n") + "\n");
}
