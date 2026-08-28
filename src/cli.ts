#!/usr/bin/env bun
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { getSourceDir } from "./helpers/paths.ts";
import { setupStructure } from "./core/bootstrap.ts";
import { listEngines, removeEngine } from "./core/engines.ts";
import { listProjects, showStatus, removeProject, updateProject } from "./core/projects.ts";
import { configureProfilesCmd, buildProject } from "./core/maven.ts";
import { wildflyInitializr } from "./core/initializer.ts";
import { prepareRuntime, prepareWatchRuntime } from "./core/instance.ts";
import { findFreePort, getOffset } from "./core/network.ts";

const SOURCE_DIR = getSourceDir();

function showRuntime(): void { console.log(`wf runtime: bun ${Bun.version} | platform ${process.platform}`); console.log(`source: ${SOURCE_DIR}`); }
function showHelp(): void {
  console.log(`wf - WildFly Runner (Bun portable)
Uso: wf <comando> [opções]

Comandos:
  init [nome]              Inicializa novo projeto
  list                     Lista projetos, versões e caminhos
  status [nome]            Mostra status de execução e portas
  update [nome]            Atualiza o projeto motores e caminhos
  remove [nome]            Remove projeto
  engine list              Lista engines
  engine remove <vers>     Remove engine
  engine install <vers>    Instala engine
  profiles [nome]          Configura profiles Maven
  deploy [nome]            Build e deploy
  run [nome]               Roda WildFly (prepare_runtime + launch)
  watch [nome]             Modo watch

Compatibilidade: Mac/Linux/Windows (Bun). Fallback bash mantido em bin/wf.bash
`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === "version" || cmd === "--version" || cmd === "-v") { showRuntime(); return; }
  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") {
    showHelp();
    return;
  }
  setupStructure(SOURCE_DIR);
  switch (cmd) {
    case "init": {
      const name = args[1] ?? (await promptName());
      if (!name) { console.error("Erro: Nome do projeto obrigatório"); process.exit(1); }
      const { mkdirSync } = await import("fs");
      const projDir = join(SOURCE_DIR, "projects", name);
      mkdirSync(projDir, { recursive: true });
      const { installEngineGeneric } = await import("./core/engines.ts");
      const versionsFile = join(projDir, ".engine-versions");
      if (!existsSync(versionsFile)) {
        wildflyInitializr(name, {}, SOURCE_DIR);
      }
      console.log(`Projeto ${name} inicializado em ${projDir}`);
      break;
    }
    case "list": {
      console.log("Projects:");
      for (const p of listProjects(SOURCE_DIR)) console.log(` - ${p}`);
      console.log("Engines:");
      for (const e of listEngines(SOURCE_DIR)) console.log(` - ${e}`);
      break;
    }
    case "status": {
      console.log(showStatus(args[1], SOURCE_DIR));
      break;
    }
    case "update": {
      if (!args[1]) { console.error("update requer nome"); process.exit(1); }
      updateProject(args[1], SOURCE_DIR);
      console.log(`Projeto ${args[1]} atualizado`);
      break;
    }
    case "remove": {
      if (!args[1]) { console.error("remove requer nome"); process.exit(1); }
      removeProject(args[1], SOURCE_DIR);
      console.log(`Projeto ${args[1]} removido`);
      break;
    }
    case "engine": {
      const sub = args[1];
      if (sub === "list") console.log(listEngines(SOURCE_DIR).join("\n"));
      else if (sub === "remove" && args[2]) { removeEngine(args[2], SOURCE_DIR); console.log(`Engine ${args[2]} removida`); }
      else if (sub === "install" && args[2]) {
        const { installEngineGeneric } = await import("./core/engines.ts");
        await installEngineGeneric(args[2], args[3] ?? "", SOURCE_DIR);
        console.log(`Engine ${args[2]} instalada`);
      } else showHelp();
      break;
    }
    case "profiles": {
      configureProfilesCmd(args[1] ?? "", args[2], SOURCE_DIR);
      console.log("Profiles configurados");
      break;
    }
    case "deploy":
    case "build": {
      const code = buildProject(args[1] ?? "", SOURCE_DIR);
      process.exit(code);
    }
    case "run": {
      const name = args[1];
      if (!name) { console.error("run requer nome"); process.exit(1); }
      const projDir = join(SOURCE_DIR, "projects", name);
      const xmlPath = join(projDir, ".standalone.xml");
      const wfBase = join(SOURCE_DIR, "engines", "current");
      const rDir = prepareRuntime(name, xmlPath, wfBase);
      console.log(`Runtime preparado em ${rDir}`);
      const offset = await getOffset(8080);
      console.log(`Offset dinâmico: ${offset}`);
      break;
    }
    case "watch": {
      const name = args[1];
      if (!name) { console.error("watch requer nome"); process.exit(1); }
      const projDir = join(SOURCE_DIR, "projects", name);
      const xmlPath = join(projDir, ".standalone.xml");
      const wfBase = join(SOURCE_DIR, "engines", "current");
      const rDir = prepareWatchRuntime(name, xmlPath, wfBase);
      console.log(`Watch runtime em ${rDir}`);
      break;
    }
    default: {
      console.error(`Comando desconhecido: ${cmd}`);
      showHelp();
      process.exit(1);
    }
  }
}

async function promptName(): Promise<string> {
  process.stdout.write("Digite o nome do projeto: ");
  for await (const line of console) return line.trim();
  return "";
}

main().catch(e => { console.error(e); process.exit(1); });
