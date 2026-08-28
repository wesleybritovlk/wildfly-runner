import { existsSync } from "fs";
import { join } from "path";

export async function sh(cmd: string[], opts: { cwd?: string; env?: Record<string, string> } = {}): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  const proc = Bun.spawn(cmd, {
    cwd: opts.cwd,
    env: { ...process.env, ...opts.env } as Record<string, string>,
    stdout: "pipe",
    stderr: "pipe",
  });
  const stdout = await new Response(proc.stdout).text();
  const stderr = await new Response(proc.stderr).text();
  const exitCode = await proc.exited;
  return { exitCode, stdout, stderr };
}

export function shSync(cmd: string[], opts: { cwd?: string; env?: Record<string, string> } = {}): { exitCode: number; stdout: string; stderr: string } {
  const proc = Bun.spawnSync({
    cmd,
    cwd: opts.cwd,
    env: { ...process.env, ...opts.env } as Record<string, string>,
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    exitCode: proc.exitCode ?? 1,
    stdout: new TextDecoder().decode(proc.stdout).toString(),
    stderr: new TextDecoder().decode(proc.stderr).toString(),
  };
}

export function hasCommand(cmd: string): boolean {
  const which = process.platform === "win32" ? "where" : "which";
  const r = shSync([which, cmd]);
  return r.exitCode === 0;
}

export function cygpath(p: string): string {
  if (process.platform !== "win32") return p;
  try {
    const r = shSync(["cygpath", "-m", p]);
    if (r.exitCode === 0) return r.stdout.trim();
  } catch {}
  return p.replace(/\\/g, "/");
}
