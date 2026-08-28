import { existsSync } from "fs";
import { dirname, join, resolve } from "path";

export function getSourceDir(): string {
  const exePath = process.execPath;
  const scriptPath = import.meta.path ?? process.argv[1] ?? "";
  let dir: string;
  if (scriptPath && existsSync(scriptPath)) {
    dir = dirname(resolve(scriptPath));
    if (dir.endsWith("src") || dir.endsWith("src/core") || dir.endsWith("src/helpers")) {
      return resolve(dir, "../..");
    }
    if (dir.endsWith("bin")) return resolve(dir, "..");
    return resolve(dir, "..");
  }
  if (exePath && exePath.includes("wf")) {
    dir = dirname(exePath);
    if (existsSync(join(dir, "..", "core", "bootstrap.sh")) || existsSync(join(dir, "..", "src"))) {
      return resolve(dir, "..");
    }
    return dir;
  }
  return resolve(join(import.meta.dir, "../.."));
}

export function getProjectRoot(): string {
  return getSourceDir();
}
