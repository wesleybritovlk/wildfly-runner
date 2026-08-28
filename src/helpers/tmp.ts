import { mkdirSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

export function wfUserId(): string {
  try {
    const proc = Bun.spawnSync(["id", "-u"]);
    if (proc.exitCode === 0) {
      const out = new TextDecoder().decode(proc.stdout).trim();
      if (out) return out;
    }
  } catch {}
  const user = process.env.USERNAME ?? process.env.USER ?? process.env.LOGNAME ?? "default";
  return user.replace(/[\s\/\\:]+/g, "_");
}

export function wfTmpBase(): string {
  const candidates = [
    process.env.TMPDIR,
    process.env.TEMP,
    process.env.TMP,
    tmpdir(),
    "/tmp",
  ];
  for (const c of candidates) {
    if (c && c.trim()) return join(c.trim().replace(/[\/\\]+$/, ""), "wf");
  }
  return join(tmpdir(), "wf");
}

export function wfRunDir(name: string): string {
  return join(`${wfTmpBase()}-run-${wfUserId()}`, name);
}

export function wfWatchDir(name: string): string {
  return join(`${wfTmpBase()}-watch-${wfUserId()}`, name);
}

export function ensureEmptyDir(dir: string): void {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {}
  mkdirSync(dir, { recursive: true });
}

export function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}
