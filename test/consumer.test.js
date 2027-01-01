import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as library from 'intentbridge-ai';
import { standaloneModule } from '../src/build.js';
import { examples } from '../public/profiles.js';

const expected=['analyze','compareUsage','detect','domains','generatePrompt','languages','lengths','reviewResponse','targets'];

test('the package entry point exposes only the documented local API',async()=>{
  assert.deepEqual(Object.keys(library).sort(),expected);
  const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
  assert.equal(pkg.private,true);
  assert.ok(!pkg.dependencies);
  assert.ok(!pkg.scripts.install && !pkg.scripts.preinstall && !pkg.scripts.postinstall);
  assert.ok(pkg.files.every(path=>path==='index.js'||path==='INTEGRATIONS.md'||path.startsWith('public/')));
  for (const path of pkg.files) assert.ok((await readFile(new URL('../'+path,import.meta.url))).length);
});

test('portable module has a version and license and no server, UI or external imports',async()=>{
  const js=await standaloneModule();
  assert.equal(js,await standaloneModule());
  const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
  assert.ok(js.startsWith('// IntentBridge AI '+pkg.version+'\n// MIT License'));
  assert.match(js,/Permission is hereby granted/);
  assert.doesNotMatch(js,/^\s*import\b|\b(?:fetch|require|eval)\s*\(|\b(?:localStorage|process\.env|document\.|ANTHROPIC_API_KEY|api\.anthropic\.com)\b/m);
});

test('an isolated ESM consumer runs the published example without a package tree',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'intentbridge-consumer-'));
  const engine=join(dir,'intentbridge.mjs');
  const demo=join(dir,'example.mjs');
  t.after(async()=>{
    for (const file of [engine,demo]) await unlink(file).catch(err=>{if(err.code!=='ENOENT') throw err;});
    await rmdir(dir);
  });
  await writeFile(engine,await standaloneModule());
  const guide=await readFile(new URL('../INTEGRATIONS.md',import.meta.url),'utf8');
  const snippet=guide.match(/```js\r?\n([\s\S]+?)\r?\n```/);
  assert.ok(snippet,'Missing runnable example in the integration guide');
  await writeFile(demo,snippet[1]);
  const {prompt,issues}=await import(pathToFileURL(demo).href);
  assert.match(prompt,/under 5 words/i);
  assert.deepEqual(issues,['over-limit']);
  const bundled=await import(pathToFileURL(engine).href);
  assert.deepEqual(Object.keys(bundled).sort(),expected);
  for (const example of examples) for (const language of Object.keys(library.languages)) {
    const request={...example,language};
    assert.deepEqual(bundled.analyze(request),library.analyze(request));
    assert.deepEqual(bundled.generatePrompt(request),library.generatePrompt(request));
    const reply={...request,response:'This example needs a manual review.'};
    assert.deepEqual(bundled.reviewResponse(reply),library.reviewResponse(reply));
  }
  assert.throws(()=>bundled.analyze({request:''}),/required/);
  assert.equal(bundled.compareUsage({tokens:100},{tokens:125}).tokens.saved,-25);
});
