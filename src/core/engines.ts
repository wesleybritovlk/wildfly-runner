import { existsSync, mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync, cpSync } from "fs";
import { join } from "path";
import { getSourceDir } from "../helpers/paths.ts";
import { shSync } from "../helpers/shell.ts";

export function getUsage(sourceDir = getSourceDir()): string {
  return readFileSync(join(sourceDir, "global.jvm"), "utf8").catch?.(() => "") ?? "";
}

export function listEngines(sourceDir = getSourceDir()): string[] {
  const dir = join(sourceDir, "engines");
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() || d.isSymbolicLink()).map(d => d.name);
}

export function removeEngine(name: string, sourceDir = getSourceDir()): void {
  const dir = join(sourceDir, "engines", name);
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  const link = join(sourceDir, "engines", "current");
  try { if (existsSync(link)) rmSync(link, { force: true }); } catch {}
}

export async function installEngineGeneric(name: string, url: string, sourceDir = getSourceDir()): Promise<void> {
  const dest = join(sourceDir, "engines", name);
  mkdirSync(dest, { recursive: true });
  const tmpFile = join(sourceDir, "engines", `.${name}.zip`);
  const curl = shSync(["curl", "-L", "-o", tmpFile, url]);
  if (curl.exitCode !== 0) {
    const wget = shSync(["wget", "-O", tmpFile, url]);
    if (wget.exitCode !== 0) throw new Error(`download failed for ${url}`);
  }
  if (tmpFile.endsWith(".zip") || url.includes(".zip")) {
    shSync(["unzip", "-o", tmpFile, "-d", dest]);
  } else {
    shSync(["tar", "-xzf", tmpFile, "-C", dest, "--strip-components=1"]);
  }
  try { rmSync(tmpFile, { force: true }); } catch {}
}

export function installMvnStandalone(name: string, sourceDir = getSourceDir()): void {
  installEngineGeneric(name, `https://repo.maven.apache.org/maven2/org/wildfly/wildfly-dist/${name}/wildfly-${name}.zip`, sourceDir);
}

export function installWfStandalone(name: string, sourceDir = getSourceDir()): void {
  installEngineGeneric(name, `https://github.com/wildfly/wildfly/releases/download/${name}/wildfly-${name}.zip`, sourceDir);
}
