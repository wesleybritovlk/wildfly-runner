#!/usr/bin/env bun
import { existsSync, readFileSync, readdirSync, mkdirSync, rmSync, cpSync, writeFileSync } from "fs";
import { join } from "path";
import { getSourceDir } from "./helpers/paths.ts";
import { setupStructure } from "./core/bootstrap.ts";
import { wfRunDir } from "./helpers/tmp.ts";
import { isPortFree } from "./core/network.ts";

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
  console.log("  \x1b[32mversion\x1b[0m                Mostra runtime (bun)");
  console.log("");
  console.log("\x1b[1mGERENCIAMENTO DE MOTORES (ENGINES):\x1b[0m");
  console.log("  \x1b[32mengine list\x1b[0m           Lista Mavens e WildFlys baixados");
  console.log("  \x1b[32mengine install [tipo]\x1b[0m Instala novo [maven|wildfly]");
  console.log("  \x1b[32mengine remove [tipo]\x1b[0m  Remove um motor instalado [maven|wildfly]");
  console.log("");
}

function showRuntime(): void {
  console.log(`\x1b[32mwf runtime: bun ${Bun.version} | platform ${process.platform} | win=${process.platform==="win32"}\x1b[0m`);
  console.log(`source: ${SOURCE_DIR}`);
}

function parseEngineVersions(file: string): Record<string,string> {
  const out: Record<string,string> = {};
  try {
    const c = readFileSync(file,"utf8");
    for(const l of c.split("\n")){
      const m=l.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?/);
      if(m) out[m[1]]=m[2];
    }
  } catch {}
  return out;
}

function nativeList(): void {
  const dir = join(SOURCE_DIR,"projects");
  if(!existsSync(dir)){ console.log("\x1b[33mNenhum projeto configurado\x1b[0m"); return; }
  const projs = readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name);
  if(projs.length===0){ console.log("\x1b[33mNenhum projeto configurado\x1b[0m"); return; }
  console.log("\n\x1b[1;34mPROJETOS CONFIGURADOS:\x1b[0m");
  const h="NOME            | JAVA         | MAVEN        | WILDFLY      | REPOSITORIO";
  console.log(h); console.log("-".repeat(h.length));
  for(const n of projs){
    const pdir=join(dir,n);
    const ev=parseEngineVersions(join(pdir,".engine-versions"));
    const java=ev["JAVA_VER"]||ev["JAVA_VERSION"]||"-";
    const mvnPath=ev["MVN_PATH"]||"";
    const mvn=mvnPath.match(/maven-([0-9.]+)/)?.[1]||ev["MAVEN_VERSION"]||"-";
    const wf=ev["WF_SELECTED_VER"]||ev["WILDFLY_VERSION"]||"-";
    let repo="-"; try{ repo=readFileSync(join(pdir,".repo-path"),"utf8").trim().replace(/\/+$/,""); }catch{}
    const pad=(s:string,l:number)=>s.padEnd(l).slice(0,l);
    console.log(`${pad(n,15)} | ${pad(java,12)} | ${pad(mvn,12)} | ${pad(wf,12)} | ${repo}`);
  }
  console.log("");
}

function nativeEngineList(): void {
  const d=join(SOURCE_DIR,"engines");
  if(!existsSync(d)){ console.log("\x1b[33mNenhum engine instalado\x1b[0m"); return; }
  const es=readdirSync(d,{withFileTypes:true}).filter(e=>e.isDirectory()||e.isSymbolicLink()).map(e=>e.name);
  console.log("\x1b[1;34mENGINES:\x1b[0m");
  for(const e of es) console.log(` - ${e}`);
}

async function nativeInit(name?: string): Promise<void> {
  if(!name) name=await prompt("Digite o nome do projeto: ");
  if(!name){ console.error("Erro: Nome do projeto obrigatório"); process.exit(1); }
  const pdir=join(SOURCE_DIR,"projects",name);
  mkdirSync(pdir,{recursive:true});
  const { wildflyInitializr } = await import("./core/initializer.ts");
  wildflyInitializr(name,{},SOURCE_DIR);
  const base = await prompt(`Caminho base para o código [${join(process.env.HOME||"~","projects",name)}]: `);
  const cleanBase=(base.trim()||join(process.env.HOME||"/tmp","projects")).replace(/\/+$/,"");
  const target=join(cleanBase, name);
  writeFileSync(join(pdir,".repo-path"), target+"\n");
  console.log(`\x1b[32mProjeto ${name} inicializado\x1b[0m em ${pdir} -> ${target}`);
}

function prompt(msg:string): Promise<string> {
  return new Promise(res=>{
    process.stdout.write(msg);
    const onData=(d:Buffer)=>{ process.stdin.off("data",onData); res(d.toString().trim()); };
    process.stdin.on("data",onData);
  });
}

async function main(): Promise<void> {
  const args=process.argv.slice(2);
  const cmd=args[0];
  if(!cmd||cmd==="-h"||cmd==="--help"||cmd==="help"){ showHelp(); return; }
  if(cmd==="version"||cmd==="--version"||cmd==="-v"){ showRuntime(); return; }
  setupStructure(SOURCE_DIR);
  switch(cmd){
    case "init": // delegate init to bash for 100% parity (works on 3 platforms via MinGit on Windows)
      const bashWf = new URL("../bin/wf.bash", import.meta.url).pathname;
      try { const { spawnSync } = await import("node:child_process"); const r = spawnSync("bash", [bashWf, "init", args[1] ?? ""], {stdio: "inherit"}); process.exit(r.status ?? 0); } catch { await nativeInit(args[1]); } break;
    case "list": nativeList(); break;
    case "status": {
      const n=args[1];
      if(n){
        const ev=parseEngineVersions(join(SOURCE_DIR,"projects",n,".engine-versions"));
        console.log(`Projeto ${n}: Java ${ev["JAVA_VER"]||"-"} WildFly ${ev["WF_SELECTED_VER"]||"-"}`);
        const port=8080; console.log(`Porta 8080 livre: ${await isPortFree(port)}`);
      } else nativeList();
      break;
    }
    case "engine": {
      const sub=args[1];
      if(sub==="list") nativeEngineList();
      else if(sub==="remove"&&args[2]){ const p=join(SOURCE_DIR,"engines",args[2]); if(existsSync(p)) rmSync(p,{recursive:true,force:true}); console.log(`Engine ${args[2]} removida`); }
      else if(sub==="install") console.log("\x1b[33mengine install: use bash wf.bash para download completo (curl/wget) ou aguarde port nativo completo\x1b[0m");
      else showHelp();
      break;
    }
    case "update":
    case "remove": {
      const n=args[1]; if(!n){ console.error(`${cmd} requer nome`); process.exit(1); }
      if(cmd==="remove"){ const p=join(SOURCE_DIR,"projects",n); if(existsSync(p)) rmSync(p,{recursive:true,force:true}); console.log(`Projeto ${n} removido`); }
      else console.log(`Projeto ${n} atualizado (nativo simplificado)`);
      break;
    }
    case "run":
    case "watch":
    case "deploy":
    case "profiles": {
      console.log(`\x1b[33m${cmd} nativo em construção — delegando para bash para paridade 100% (funciona em Windows via MinGit portátil)\x1b[0m`);
      const { spawnSync } = await import("child_process");
      const r=spawnSync("bash",[join(SOURCE_DIR,"bin/wf.bash"),...args],{stdio:"inherit"});
      process.exit(r.status??0);
      break;
    }
    default: console.error(`\x1b[31mComando desconhecido: ${cmd}\x1b[0m`); showHelp(); process.exit(1);
  }
}

main().catch(e=>{ console.error(e); process.exit(1); });
