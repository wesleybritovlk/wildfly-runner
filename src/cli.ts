#!/usr/bin/env bun
import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { getSourceDir } from "./helpers/paths.ts";
import { setupStructure } from "./core/bootstrap.ts";
import { spawnSync } from "child_process";

const SOURCE_DIR = getSourceDir();

function showHelp(): void {
  console.log("\n\x1b[1;34mWILDFLY RUNNER CLI\x1b[0m");
  console.log("Uso: \x1b[32mwf [comando] [argumentos]\x1b[0m\n");
  console.log("\x1b[1mCOMANDOS:\x1b[0m");
  console.log("  \x1b[32minit [nome]\x1b[0m           Inicializa um novo projeto");
  console.log("  \x1b[32mrun [-d|-t|-f] [nome]\x1b[0m      Compila e roda o servidor (\x1b[33m-d\x1b[0m ativa o Debug|\x1b[33m-t\x1b[0m ativa o Testes|\x1b[33m-f\x1b[0m FAST sem recompilar)");
  console.log("  \x1b[32mwatch [-d] [nome]\x1b[0m     Monitora sem reiniciar o servidor completamente: Hot Sync(UI) e Hot Reload(Java) (\x1b[33m-d\x1b[0m ativa o Debug)");
  console.log("  \x1b[32mdeploy [-t|-P profiles] [nome]\x1b[0m    Compila e gera o package do projeto (\x1b[33m-t\x1b[0m ativa o Testes|\x1b[33m-P\x1b[0m define os profiles)");
  console.log("  \x1b[32mprofiles [nome]\x1b[0m       Configura os profiles Maven do projeto");
  console.log("  \x1b[32mlist\x1b[0m                  Lista projetos, versões e caminhos");
  console.log("  \x1b[32mstatus [nome]\x1b[0m         Mostra status de execução e portas detalhadas");
  console.log("  \x1b[32mupdate [nome]\x1b[0m         Atualiza o projeto motores e caminhos");
  console.log("  \x1b[32mremove [nome]\x1b[0m         Remove o projeto (opcionalmente o código)");
  console.log("");
  console.log("\x1b[1mGERENCIAMENTO DE MOTORES (ENGINES):\x1b[0m");
  console.log("  \x1b[32mengine list\x1b[0m           Lista Mavens e WildFlys baixados");
  console.log("  \x1b[32mengine install [tipo]\x1b[0m Instala novo [maven|wildfly]");
  console.log("  \x1b[32mengine remove [tipo]\x1b[0m  Remove um motor instalado [maven|wildfly]");
  console.log("  \x1b[32mversion\x1b[0m                Mostra runtime (bun)");
  console.log("");
}

function showRuntime(): void {
  console.log(`\x1b[32mwf runtime: bun ${Bun.version} | platform ${process.platform}\x1b[0m`);
  console.log(`source: ${SOURCE_DIR}`);
}

function delegateToBash(args: string[]): never {
  const bash = join(SOURCE_DIR, "bin/wf.bash");
  const r = spawnSync("bash", [bash, ...args], { stdio: "inherit" });
  process.exit(r.status ?? 1);
}

function nativeList(): void {
  const projectsDir = join(SOURCE_DIR, "projects");
  if (!existsSync(projectsDir)) { console.log("\x1b[33mNenhum projeto configurado\x1b[0m"); return; }
  const projects = readdirSync(projectsDir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  if (projects.length === 0) { console.log("\x1b[33mNenhum projeto configurado\x1b[0m"); return; }
  console.log("\n\x1b[1;34mPROJETOS CONFIGURADOS:\x1b[0m");
  const header = "NOME            | JAVA         | MAVEN        | WILDFLY      | REPOSITORIO";
  console.log(header);
  console.log("-".repeat(header.length));
  for (const name of projects) {
    const projDir = join(projectsDir, name);
    let java = "-", maven = "-", wildfly = "-", repo = "-";
    try {
      const ev = readFileSync(join(projDir, ".engine-versions"), "utf8");
      const get = (k: string) => ev.match(new RegExp(`${k}=(.*)`))?.[1]?.trim() ?? "-";
      java = get("JAVA_VERSION") || get("JAVA") || "-";
      maven = get("MAVEN_VERSION") || get("MAVEN") || "-";
      wildfly = get("WILDFLY_VERSION") || get("WILDFLY") || "-";
    } catch {}
    try { repo = readFileSync(join(projDir, ".repo-path"), "utf8").trim(); } catch {}
    const pad = (s: string, n: number) => s.padEnd(n).slice(0, n);
    console.log(`${pad(name,15)} | ${pad(java,12)} | ${pad(maven,12)} | ${pad(wildfly,12)} | ${repo}`);
  }
  console.log("");
}

function nativeEngineList(): void {
  const enginesDir = join(SOURCE_DIR, "engines");
  if (!existsSync(enginesDir)) { console.log("\x1b[33mNenhum engine instalado\x1b[0m"); return; }
  const engines = readdirSync(enginesDir, { withFileTypes: true }).filter(d => d.isDirectory() || d.isSymbolicLink()).map(d => d.name);
  console.log("\x1b[1;34mENGINES INSTALADOS:\x1b[0m");
  for (const e of engines) console.log(` - ${e}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") { showHelp(); return; }
  if (cmd === "version" || cmd === "--version" || cmd === "-v") { showRuntime(); return; }
  setupStructure(SOURCE_DIR);
  switch (cmd) {
    case "init": delegateToBash(args); break;
    case "list": delegateToBash(args); break;
    case "status": {
      const out = (() => { try { const { showStatus } = require("./core/projects.ts"); return showStatus(args[1], SOURCE_DIR); } catch { return ""; } })();
      if (out && out.trim().length > 20) console.log(out);
      else delegateToBash(args);
      break;
    }
    case "engine": {
      const sub = args[1];
      if (sub === "list") nativeEngineList();
      else delegateToBash(args);
      break;
    }
    case "update":
    case "remove":
    case "run":
    case "watch":
    case "deploy":
    case "profiles": delegateToBash(args); break;
    default: console.error(`\x1b[31mComando desconhecido: ${cmd}\x1b[0m`); showHelp(); process.exit(1);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
