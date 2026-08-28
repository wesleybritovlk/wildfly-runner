import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { getSourceDir } from "../helpers/paths.ts";
import { shSync } from "../helpers/shell.ts";

export function configureProfilesCmd(name: string, profiles?: string, sourceDir = getSourceDir()): void {
  configureProfiles(name, profiles, sourceDir);
}

export function configureProfiles(name: string, profiles?: string, sourceDir = getSourceDir()): void {
  const projDir = join(sourceDir, "projects", name);
  const file = join(projDir, ".profiles");
  if (profiles) writeFileSync(file, profiles + "\n");
}

export function checkMavenProfiles(name: string, sourceDir = getSourceDir()): string {
  const projDir = join(sourceDir, "projects", name);
  const file = join(projDir, ".profiles");
  if (existsSync(file)) return readFileSync(file, "utf8").trim();
  return "default";
}

export function buildProject(name: string, sourceDir = getSourceDir()): number {
  const projDir = join(sourceDir, "projects", name);
  const repoPathFile = join(projDir, ".repo-path");
  let cwd = projDir;
  if (existsSync(repoPathFile)) {
    const rp = readFileSync(repoPathFile, "utf8").trim();
    if (existsSync(rp)) cwd = rp;
  }
  const profiles = checkMavenProfiles(name, sourceDir);
  const cmd = ["mvn", "clean", "package", `-P${profiles}`];
  const r = shSync(cmd, { cwd });
  if (r.exitCode !== 0) console.error(r.stderr);
  return r.exitCode;
}

export function deployWar(name: string, warPath: string, sourceDir = getSourceDir()): void {
  const deployments = join(sourceDir, "projects", name, "deployments");
  const { cpSync } = require("fs");
  try { cpSync(warPath, join(deployments, warPath.split("/").pop()!)); } catch {}
}

export function deployExploded(name: string, explodedPath: string, sourceDir = getSourceDir()): void {
  deployWar(name, explodedPath, sourceDir);
}

export function watchSyncLogic(name: string, sourceDir = getSourceDir()): void {}

export function watchLoop(name: string, sourceDir = getSourceDir()): void {}
