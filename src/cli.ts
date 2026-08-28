#!/usr/bin/env bun
import { existsSync } from "fs";
import { join } from "path";
import { getSourceDir } from "./helpers/paths.ts";
import { setupStructure } from "./core/bootstrap.ts";
import { listEngines } from "./core/engines.ts";
import { listProjects, showStatus } from "./core/projects.ts";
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

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") { showHelp(); return; }
  if (cmd === "version" || cmd === "--version" || cmd === "-v") { showRuntime(); return; }

  setupStructure(SOURCE_DIR);

  switch (cmd) {
    case "init": {
      const { wildflyInitializr } = await import("./core/initializer.ts");
      const name = args[1] ?? (await prompt("Digite o nome do projeto: "));
      if (!name) { console.error("Erro: Nome do projeto obrigatório"); process.exit(1); }
      wildflyInitializr(name, {}, SOURCE_DIR);
      console.log(`\x1b[32mProjeto ${name} inicializado\x1b[0m em ${join(SOURCE_DIR, "projects", name)}`);
      break;
    }
    case "list": {
      delegateToBash(args);
      break;
    }
    case "status": {
      const out = showStatus(args[1], SOURCE_DIR);
      if (out.trim()) console.log(out);
      else delegateToBash(args);
      break;
    }
    case "update":
    case "remove":
    case "engine":
    case "run":
    case "watch":
    case "deploy":
    case "profiles": {
      delegateToBash(args);
      break;
    }
    default: {
      console.error(`\x1b[31mComando desconhecido: ${cmd}\x1b[0m`);
      showHelp();
      process.exit(1);
    }
  }
}

async function prompt(msg: string): Promise<string> {
  process.stdout.write(msg);
  for await (const line of console) return line.trim();
  return "";
}

main().catch(e => { console.error(e); process.exit(1); });
