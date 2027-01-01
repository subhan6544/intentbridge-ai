// CI-only integration check. Uses the Chrome binary already present on the runner.
// No browser packages, driver downloads, account or connection to Claude.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAppServer } from './server.js';

const run = promisify(execFile);
const chrome = 'google-chrome';
const probe = await run(chrome, ['--version']).catch(()=>null);
if (!probe) throw new Error('Google Chrome is unavailable. No software was installed.');
console.log(probe.stdout.trim());

// Run the same user journey in the module build and the one-file distribution.
function journey() {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const frame = document.querySelector('iframe');
  const result = document.querySelector('output');
  const pause = () => new Promise(resolve=>setTimeout(resolve,80));
  frame.onload = async () => {
    try {
      const doc = frame.contentDocument;
      const get = id=>doc.getElementById(id);
      const fill = (id,value) => {
        const node=get(id);
        node.value=value;
        node.dispatchEvent(new Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}));
      };
      const fits=()=>assert(doc.documentElement.scrollWidth<=doc.documentElement.clientWidth+1,'Horizontal overflow');
      assert(get('output').textContent.includes('tire grip'),'Racing example did not load');
      fits();
    fill('context','My own test scene');
    fill('request','Make my racing game look more realistic with lighting only.');
    assert(get('context').value==='My own test scene','User context lost');
    assert(!get('output').textContent.includes('tire grip'),'Sample physics leaked into lighting');
    get('examples').click();
    get('dialog-body').querySelector('.sample').click();
    get('dialog-actions').querySelector('.primary').click();
    fill('target','Claude');
    fill('request','Write a welcome email in under 5 words.');
    assert(!get('output').textContent.includes('Unity') && !get('constraints').value,'Example leaked into a new task');
    assert(get('output').textContent.includes('<task>'),'Target was lost');
    doc.querySelector('nav a[href="#review"]').click();
    await pause();
    fill('reply','Hello and welcome to our new club.');
    get('review-now').click();
    assert(get('evidence').textContent.includes('Over limit'),'Inline limit missed');
    doc.querySelector('nav a[href="#builder"]').click();
    await pause();
    get('new').click();
    get('dialog-actions').querySelector('.primary').click();
      fill('request','Make my game more realistic');
      assert(get('output').textContent.includes('What should feel more realistic?'),'Missing clarification');
      doc.querySelector('[data-id="physics"]').click();
      assert(get('output').textContent.includes('friction'),'No physics details');
      fill('constraints','Keep existing controls.');
      fill('target','Claude');
      assert(get('output').textContent.includes('<task>'),'Target format missing');
      get('save').click();
      assert(get('count').textContent==='1','Save failed');
      doc.querySelector('nav a[href="#review"]').click();
      await pause();
      assert(!get('review').hidden,'Review navigation');
      fill('reply','I adjusted gravity. I did not test the changes.');
      get('review-now').click();
      assert(get('evidence').textContent.includes('Check wording'),'Negation missed');
      assert(get('evidence').textContent.includes('Line 1'),'Evidence missing');
      assert(get('fix').textContent.includes('Keep existing controls.'),'Follow-up lost constraint');
      fits();
      fill('reply','Changed answer');
      assert(get('correction').hidden,'Stale findings');
      doc.querySelector('nav a[href="#library"]').click();
      await pause();
      assert(get('saved-list').textContent.includes('Make my game'),'Saved item missing');
      assert(!get('saved-list').textContent.includes('Changed answer'),'Response stored');
      fill('search','no-match-here');
      assert(get('saved-list').textContent.includes('No matches'),'Search failed');
      fill('search','');
      fits();
      result.textContent='checks passed';
    } catch (error) { result.textContent='FAILED '+error.message; }
  };
  frame.src=location.pathname.endsWith('mobile') ? '/mobile.html' : '/desktop.html';
}

const client = createAppServer({env:{}});
const html=await readFile(new URL('../dist/IntentBridge-AI.html',import.meta.url));
const desktop=await readFile(new URL('../public/index.html',import.meta.url));
const profile=await mkdtemp(join(tmpdir(),'intentbridge-test-'));
const server = createServer((req,res)=>{
  if (req.url.startsWith('/journey')) {
    const width=req.url.endsWith('mobile') ? 375 : 1300;
    res.setHeader('Content-Type','text/html; charset=utf-8');
    return res.end('<!doctype html><output>waiting</output><iframe width="'+width+'" height="950"></iframe><script>('+journey.toString()+')()</script>');
  }
  // Only the isolated test page can embed the app. The real server denies framing.
  if (req.url==='/mobile.html' || req.url==='/desktop.html') {
    res.setHeader('Content-Type','text/html; charset=utf-8');
    return res.end(req.url==='/mobile.html' ? html : desktop);
  }
  client.emit('request',req,res);
});
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  for (const size of ['desktop','mobile']) {
    const {stdout}=await run(chrome,[
      '--headless','--disable-gpu','--disable-background-networking','--no-first-run',
      '--user-data-dir='+join(profile,size),'--virtual-time-budget=7000','--dump-dom',base+'/journey/'+size
    ],{timeout:30000,maxBuffer:1024*1024});
    const outcome = stdout.match(/<output>([^<]+)<\/output>/)?.[1];
    if (outcome!=='checks passed') throw new Error(size+': '+(outcome || 'No result from browser'));
    console.log(size+' '+outcome);
  }
} finally {
  server.close();
  await rm(profile,{recursive:true,force:true});
}
