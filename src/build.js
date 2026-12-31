// Package the dependency-free static app for opening directly from disk.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';

const source = file => readFile(new URL('../public/' + file,import.meta.url),'utf8');

export async function standalone() {
  const [html,css,...scripts] = await Promise.all(
    ['index.html','style.css','profiles.js','engine.js','art.js','app.js'].map(source)
  );
  // The project uses named exports and one-line imports in dependency order.
  const js = scripts.map(s => s.replace(/^import .*? from '\.\/[^']+';\s*$/gm,'')
    .replace(/^export (?=const |function )/gm,'')).join('\n');
  new Script(js, {filename:'intentbridge.js'});
  if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error('Invalid inline asset.');
  const page = html.replace('<link rel="stylesheet" href="./style.css">',()=>'<style>\n'+css+'</style>')
    .replace('<script type="module" src="./app.js"></script>','')
    .replace('</body>',()=>'<script>\n"use strict";\n'+js+'\n</script>\n</body>');
  if (page.includes('src="./') || page.includes('href="./')) throw new Error('An asset was not bundled.');
  return page;
}

if (fileURLToPath(import.meta.url)===process.argv[1]) {
  const page=await standalone();
  const dist=new URL('../dist/',import.meta.url);
  await mkdir(dist,{recursive:true});
  await writeFile(new URL('IntentBridge-AI.html',dist),page);
  console.log('Built dist/IntentBridge-AI.html');
}
