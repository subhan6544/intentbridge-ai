import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, detect, generatePrompt, reviewResponse, targets, lengths } from '../src/engine.js';
import { profiles, examples } from '../public/profiles.js';
import { enhance } from '../src/claude.js';
import { createAppServer } from '../src/server.js';
import { standalone } from '../src/build.js';

const game = {request:'Make my racing game realistic',focus:['physics']};
const writing = {request:'Write a welcome email',focus:['warm']};
const fake = {ANTHROPIC_API_KEY:'key-placeholder',ANTHROPIC_MODEL:'model-placeholder'};

test('all examples are runnable across target formats and detail settings',()=>{
  assert.deepEqual(new Set(examples.map(e=>analyze(e).domain)),new Set(Object.keys(profiles)));
  for (const item of examples) for (const target of targets) for (const length of lengths) {
    const result = generatePrompt({...item,target,length});
    assert.ok(result.prompt.includes(item.request));
    assert.ok(result.criteria.some(c=>c.check && !c.optional));
    assert.ok(!result.prompt.includes('undefined'));
  }
});

test('a vague request can be grounded by context and narrowed to physical behavior',()=>{
  assert.equal(detect('Make it more realistic'),'general');
  const input={request:'Make it more realistic',answers:{context:'A Unity racing game'}};
  assert.equal(analyze(input).domain,'game');
  assert.match(generatePrompt(input).prompt,/What should feel more realistic/);
  const output=generatePrompt({...input,focus:['physics']});
  assert.match(output.prompt,/stopping distance/);
  assert.doesNotMatch(output.prompt,/shadow|sound|npc/i);
  assert.ok(!output.criteria.some(c=>c.id==='visuals'));
});

test('does not force unselected suggestions into an ambiguous task',()=>{
  const input={request:'Make my game realistic',focus:[]};
  const spec=generatePrompt(input);
  assert.ok(spec.criteria.filter(c=>c.check).every(c=>c.optional));
  assert.doesNotMatch(spec.prompt,/tune|reaction times|friction/i);
  assert.equal(reviewResponse({...input,response:'I tested the game.'}).gapCount,0);
});

test('selected content, limits, and explicit domain survive prompt formatting',()=>{
  const input={request:'Make it clearer <note> & shorter',domain:'creative',answers:{constraints:'Under 80 words.\nNo sales pitch.'}};
  const result=generatePrompt({...input,target:'Claude'});
  assert.match(result.prompt,/&lt;note&gt; &amp;/);
  assert.match(result.prompt,/Under 80 words\.\nNo sales pitch\./);
  assert.notEqual(generatePrompt({...input,target:'ChatGPT'}).prompt,result.prompt);
  assert.ok(generatePrompt({...input,length:'Detailed'}).prompt.length>generatePrompt({...input,length:'Concise'}).prompt.length);
});

test('planned, negative and past claims have different labels and supporting quotes',()=>{
  const response='I will change tire grip.\nI didn’t test it.';
  const {findings,followUp}=reviewResponse({...game,response});
  assert.equal(findings[0].status,'planned');
  assert.equal(findings[0].line,1);
  assert.equal(findings[1].status,'check-context');
  assert.equal(findings[1].line,2);
  assert.equal(findings[1].excerpt,'I didn’t test it.');
  assert.match(followUp,/only proposed/);
  assert.equal(reviewResponse({...game,response:'I adjusted tire grip. No tests were run.'}).findings[0].status,'mentioned');
});

test('substring lookalikes are ignored, and missing or mismatched numbers are flagged',()=>{
  const input={request:'Build an app',focus:['performance'],answers:{success:'Latency under 200 ms'}};
  const review=reviewResponse({...input,response:'Latest latency was 350 ms.'});
  assert.equal(review.findings[0].status,'partial');
  assert.equal(review.findings.at(-1).status,'not-evidenced');
  assert.ok(review.followUp.includes('Latency under 200 ms'));
});

test('word caps handle strict and inclusive limits',()=>{
  for(const [line,expected] of [['Under 3 words.','over-limit'],['At most 3 words','within-limit']]) {
    const result=reviewResponse({...writing,answers:{constraints:line},response:'Hello new reader'});
    assert.equal(result.findings[0].status,expected);
  }
});

test('invalid values and overlong answers are rejected without silent truncation',()=>{
  for (const invalid of [{target:'x'},{length:'x'},{focus:['__proto__']},{domain:['game']},
    {answers:{success:'x'.repeat(4001)}},{answers:{constraints:Array.from({length:33},(_,i)=>i).join('\n')}}]) {
    assert.throws(()=>analyze({...game,...invalid}),TypeError);
  }
});

test('provider receives only validated fields and never unrelated pasted text',async()=>{
  const fetchImpl=async (url,options)=>{
    const body=JSON.parse(options.body);
    assert.equal(options.redirect,'error');
    assert.ok(!options.body.includes('unrelated-secret'));
    assert.equal(body.model,fake.ANTHROPIC_MODEL);
    return Response.json({content:[{type:'text',text:'{"prompt":"Revised prompt"}'}]});
  };
  const result=await enhance('prompt',{...game,response:'unrelated-secret',extra:'unrelated-secret'},{env:fake,fetchImpl});
  assert.equal(result.prompt,'Revised prompt');
});

test('invalid provider replies fail without exposing server errors or raw results',async()=>{
  for (const fetchImpl of [
    async()=>{throw new TypeError('sensitive-value');},
    async()=>new Response('sensitive-value',{status:429}),
    async()=>Response.json({stop_reason:'max_tokens',content:[]}),
    async()=>Response.json({content:[{type:'text',text:'{}'}]})
  ]) {
    await assert.rejects(()=>enhance('review',{...game,response:'sample'},{env:fake,fetchImpl}),err=>{
      assert.match(err.message,/^Claude/);
      return !err.message.includes('sensitive-value');
    });
  }
});

test('server exposes all browser modules and rejects malformed or unconfigured requests',async t=>{
  const server=createAppServer({env:{}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  for (const path of ['/','/index.html','/app.js','/art.js','/engine.js','/profiles.js','/style.css']) {
    const r=await fetch(base+path);
    assert.equal(r.status,200);
    assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
    assert.ok((await r.text()).length>50);
  }
  for (const path of ['/.env','/src/claude.js','/.git/config']) assert.equal((await fetch(base+path)).status,404);
  const post=(body,type='application/json')=>fetch(base+'/api/prompt',{method:'POST',body,headers:{'content-type':type}});
  assert.equal((await post('not-json')).status,400);
  assert.equal((await post('{}','application/jsonx')).status,400);
  assert.equal((await post('x'.repeat(180001))).status,400);
  assert.equal((await post(JSON.stringify({...game,mode:'claude'}))).status,503);
});

test('standalone HTML is deterministic and contains its own assets',async()=>{
  const page=await standalone();
  assert.equal(page,await standalone());
  assert.doesNotMatch(page,/<script[^>]+src=|<link[^>]+stylesheet|^import /m);
  assert.match(page,/function reviewResponse/);
  assert.match(page,/function drawBridge/);
  assert.doesNotMatch(page,/x-api-key/);
});
