import { existsSync, mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";
import { getSourceDir } from "../helpers/paths.ts";

export function setupStructure(sourceDir = getSourceDir()): void {
  for (const d of ["bin", "core", "engines", "projects", "templates"]) {
    mkdirSync(join(sourceDir, d), { recursive: true });
  }
  const globalJvm = join(sourceDir, "global.jvm");
  if (!existsSync(globalJvm)) writeFileSync(globalJvm, "# CONFIGURACOES GLOBAIS DA JVM\n");
  const envEx = join(sourceDir, "templates", ".env.example");
  if (!existsSync(envEx)) writeFileSync(envEx, "VAR_NAME=value\n");
  const profEx = join(sourceDir, "templates", ".profiles.example");
  if (!existsSync(profEx)) writeFileSync(profEx, "default\n");
  const xmlEx = join(sourceDir, "templates", "standalone-h2.xml");
  if (!existsSync(xmlEx)) {
    const origPath = join(sourceDir, "templates", "standalone-h2.xml");
    try {
      const orig = readFileSync(origPath, "utf8");
      writeFileSync(xmlEx, orig);
    } catch {
      writeFileSync(xmlEx, "<server></server>\n");
    }
  }
}

export function installEngines(name: string, sourceDir = getSourceDir()): void {}
export function setupRepository(name: string, projectDir: string): number { return 0; }
