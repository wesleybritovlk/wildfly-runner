import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { getSourceDir } from "../helpers/paths.ts";
import { isPortFree } from "./network.ts";

export function listProjects(sourceDir = getSourceDir()): string[] {
  const dir = join(sourceDir, "projects");
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
}

export function showStatus(name?: string, sourceDir = getSourceDir()): string {
  const projects = name ? [name] : listProjects(sourceDir);
  let out = "";
  for (const p of projects) {
    const projDir = join(sourceDir, "projects", p);
    const envFile = join(projDir, ".env");
    const engineVersions = join(projDir, ".engine-versions");
    const exists = existsSync(projDir);
    out += `Project: ${p} ${exists ? "exists" : "missing"}\n`;
    if (existsSync(engineVersions)) out += readFileSync(engineVersions, "utf8") + "\n";
    if (existsSync(envFile)) out += `env: ${readFileSync(envFile, "utf8").slice(0, 200)}\n`;
  }
  return out;
}

export function removeProject(name: string, sourceDir = getSourceDir()): void {
  const dir = join(sourceDir, "projects", name);
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
}

export function updateProject(name: string, sourceDir = getSourceDir()): void {
  const dir = join(sourceDir, "projects", name);
  if (!existsSync(dir)) throw new Error(`project ${name} not found`);
  const engineVersions = join(dir, ".engine-versions");
  if (existsSync(engineVersions)) {
    const content = readFileSync(engineVersions, "utf8");
    writeFileSync(engineVersions, content);
  }
}
