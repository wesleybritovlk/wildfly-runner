import { cpSync, existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { wfRunDir, wfWatchDir, ensureEmptyDir } from "../helpers/tmp.ts";

export function prepareRuntime(name: string, xmlPath: string, wfBase: string): string {
  const rDir = wfRunDir(name);
  ensureEmptyDir(rDir);
  const deployments = join(rDir, "deployments");
  const data = join(rDir, "data");
  const tmp = join(rDir, "tmp");
  const config = join(rDir, "configuration");
  for (const d of [deployments, data, tmp, config]) {
    try { fs.mkdirSync(d, { recursive: true }); } catch {}
  }
  if (existsSync(join(wfBase, "standalone", "configuration"))) {
    cpSync(join(wfBase, "standalone", "configuration"), config, { recursive: true, force: true });
  }
  if (existsSync(xmlPath)) {
    const dest = join(config, "standalone.xml");
    let xml = readFileSync(xmlPath, "utf8");
    xml = xml.replace(/<deployments>[\s\S]*?<\/deployments>/, "");
    cpSync(xmlPath, dest, { force: true });
    try {
      let destXml = readFileSync(dest, "utf8");
      destXml = destXml.replace(/<deployments>[\s\S]*?<\/deployments>/, "");
      writeFileSync(dest, destXml);
    } catch {}
  }
  return rDir;
}

export function prepareWatchRuntime(name: string, xmlPath: string, wfBase: string): string {
  const rDir = wfWatchDir(name);
  ensureEmptyDir(rDir);
  const deployments = join(rDir, "deployments");
  const data = join(rDir, "data");
  const tmp = join(rDir, "tmp");
  const config = join(rDir, "configuration");
  for (const d of [deployments, data, tmp, config]) {
    try { fs.mkdirSync(d, { recursive: true }); } catch {}
  }
  if (existsSync(join(wfBase, "standalone", "configuration"))) {
    cpSync(join(wfBase, "standalone", "configuration"), config, { recursive: true, force: true });
  }
  if (existsSync(xmlPath)) {
    cpSync(xmlPath, join(config, "standalone.xml"), { force: true });
    try {
      let destXml = readFileSync(join(config, "standalone.xml"), "utf8");
      destXml = destXml.replace(/<deployments>[\s\S]*?<\/deployments>/, "");
      writeFileSync(join(config, "standalone.xml"), destXml);
    } catch {}
  }
  return rDir;
}
