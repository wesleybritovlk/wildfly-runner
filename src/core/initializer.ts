import { existsSync, mkdirSync, writeFileSync, readFileSync, cpSync } from "fs";
import { join } from "path";
import { getSourceDir } from "../helpers/paths.ts";
import { expandEnv } from "../helpers/env.ts";

export function wildflyInitializr(name: string, options: { jvm?: string; profiles?: string } = {}, sourceDir = getSourceDir()): void {
  const projDir = join(sourceDir, "projects", name);
  mkdirSync(projDir, { recursive: true });
  const envExample = join(sourceDir, "templates", ".env.example");
  const envDest = join(projDir, ".env");
  if (existsSync(envExample) && !existsSync(envDest)) cpSync(envExample, envDest);
  const profExample = join(sourceDir, "templates", ".profiles.example");
  const profDest = join(projDir, ".profiles");
  if (existsSync(profExample) && !existsSync(profDest)) cpSync(profExample, profDest);
  if (options.profiles) writeFileSync(profDest, options.profiles);
  const jvmDest = join(projDir, ".jvm");
  if (options.jvm) writeFileSync(jvmDest, options.jvm);
  const engineVersions = join(projDir, ".engine-versions");
  if (!existsSync(engineVersions)) writeFileSync(engineVersions, `WILDFLY_VERSION=${options.jvm ?? "30.0.0.Final"}\n`);
}
