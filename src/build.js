// Package the dependency-free static app for opening directly from disk.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';
import * as publicAPI from '../index.js';

const source = file => readFile(new URL('../public/' + file,import.meta.url),'utf8');
const engineFiles=['profiles.js','languages.js','evidence.js','engine.js'];

// Both distributions share the same modules and dependency order. Refuse unresolved imports.
function combine(scripts) {
  const js=scripts.map(s=>s.replace(/^import .*? from '\.\/[^']+';\s*$/gm,'')
    .replace(/^export (?=const |function )/gm,'')).join('\n');
  new Script(js, {filename:'intentbridge.js'});
  return js;
}

async function notice() {
  const license=await readFile(new URL('../LICENSE',import.meta.url),'utf8');
  const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
  return 'IntentBridge AI '+version+'\n'+license.trim();
}

export async function standaloneModule() {
  const js=combine(await Promise.all(engineFiles.map(source)));
  const header=(await notice()).split(/\r?\n/).map(line=>'// '+line).join('\n');
  const names=Object.keys(publicAPI).sort().join(', ');
  return (header+'\n'+js+'\nexport { '+names+' };\n').replace(/\r\n/g,'\n');
}

export async function standalone() {
  const [html,css,...scripts] = await Promise.all(
    ['index.html','style.css',...engineFiles,'art.js','app.js'].map(source)
  );
  const js=combine(scripts);
  if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error('Invalid inline asset.');
  const banner=await notice();
  const page = html.replace('<head>',()=>'<head>\n<!-- '+banner+'\n-->')
    .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>\n'+css+'</style>')
    .replace('<script type="module" src="./app.js"></script>','')
    .replace('</body>',()=>'<script>\n"use strict";\n'+js+'\n</script>\n</body>');
  if (page.includes('src="./') || page.includes('href="./')) throw new Error('An asset was not bundled.');
  return page;
}

if (fileURLToPath(import.meta.url)===process.argv[1]) {
  const [page,engine]=await Promise.all([standalone(),standaloneModule()]);
  const dist=new URL('../dist/',import.meta.url);
  await mkdir(dist,{recursive:true});
  await writeFile(new URL('IntentBridge-AI.html',dist),page);
  await writeFile(new URL('intentbridge.mjs',dist),engine);
  console.log('Built dist/IntentBridge-AI.html');
  console.log('Built dist/intentbridge.mjs');
}
