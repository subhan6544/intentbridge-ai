import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,generatePrompt,reviewResponse,targets,lengths} from '../public/engine.js';
import {examples,profiles} from '../public/profiles.js';
import {compareUsage} from '../public/evidence.js';
import {enhance} from '../src/claude.js';
import {standalone} from '../src/build.js';
import {createAppServer} from '../src/server.js';

test('all translated profiles, focus choices, formats and detail levels produce usable prompts',()=>{
  for (const language of ['es','ur']) for(const domain of Object.keys(profiles)) {
    const input={request:'Keep <raw> & original.',language,domain,focus:profiles[domain].options.map(o=>o.id)};
    for(const target of targets) for(const length of lengths) {
      const result=generatePrompt({...input,target,length});
      assert.equal(result.language,language);
      assert.match(result.prompt,language==='ur'?/جواب اردو میں دیں/:/Responde en español/);
      assert.ok(result.prompt.includes(target==='Claude'?'Keep &lt;raw&gt; &amp; original.':input.request));
      assert.doesNotMatch(result.prompt,/undefined|\[object Object\]/);
      assert.equal(result.sections.find(s=>s.tag==='approach').text.split('\n').length,input.focus.length);
    }
  }
  assert.throws(()=>analyze({request:'A task',language:'constructor'}),/language/);
  assert.throws(()=>analyze({request:'A task',language:['es']}),/language/);
});

test('Spanish and Urdu preserve ambiguity, then narrow racing physics without adding visuals',()=>{
  for(const [language,request,selected,text] of [
    ['es','Haz mi juego de carreras más realista.','Mejora la física de mi juego de carreras.',/frenado/],
    ['ur','میری ریسنگ گیم کو حقیقت پسند بنائیں۔','میری ریسنگ گیم کی فزکس بہتر کریں۔',/بریک/]
  ]) {
    const vague=generatePrompt({language,request});
    assert.equal(vague.domain,'game');
    assert.deepEqual(vague.focus,[]);
    assert.ok(vague.sections.some(s=>s.tag==='clarify_first'));
    const result=generatePrompt({language,request:selected});
    assert.deepEqual(result.focus,['physics']);
    assert.match(result.prompt,text);
  }
});

const cases=[
  [3,'location','Findings compare solar and wind in Iceland. Source: a report.','Findings compare solar and wind in Pakistan. See https://example.org/research.'],
  [3,'citation','Findings compare solar and wind in Pakistan. Source: a report.','Source: https://example.org/research'],
  [4,'figures','The summary covers trends.','Revenue fell from 40 to 25 across two months.'],
  [5,'lighting-test','Light and shadows look natural at 400 px.','Two lighting setups from the same camera angle produce different shadows.'],
  [6,'worked','What next? An example and an exercise.','Example: 100 grows to 110 after one year.'],
  [7,'people','Step one. Check the schedule with 11 volunteers.','Allocate 10 volunteers across the sites.'],
  [7,'schedule','Step one. Check the schedule on Sunday morning.','Schedule the cleanup for Saturday morning.']
];
for (const [i,id,miss,hit] of cases) test(examples[i].name+' checks '+id+' against negative and positive examples',()=>{
  const review=response=>reviewResponse({...examples[i],response});
  const problem=review(miss);
  const failed=problem.findings.find(f=>f.id===id);
  assert.equal(failed.status,'not-evidenced');
  assert.ok(problem.gapCount>0);
  assert.ok(problem.followUp.includes(failed.instruction));
  const evidence=review(hit).findings.find(f=>f.id===id);
  assert.equal(evidence.status,'mentioned');
  assert.ok(evidence.excerpt && hit.includes(evidence.excerpt));
});

const scopeFinding=(index,context,response,id)=>reviewResponse({
  ...examples[index],answers:{context},response
}).findings.find(item=>item.id===id);

test('research preserves accented place names and quotes the actual matching line',()=>{
  const location=response=>scopeFinding(3,'Use recent public data for São Paulo.',response,'location');
  for(const city of ['São Paulo','SÃO PAULO','são paulo','São Paulo'.normalize('NFD')]) {
    const evidence='The survey covers '+city+'.';
    const finding=location('Other material.\n'+evidence);
    assert.equal(finding?.title,'Requested scope · São Paulo');
    assert.equal(finding.status,'mentioned');
    assert.equal(finding.excerpt,evidence);
    assert.equal(finding.line,2);
  }
  for(const response of ['Data for Rio de Janeiro.','São Pauloç','I will compare São Paulo.','No data for São Paulo.']) {
    assert.equal(location(response)?.status,'not-evidenced',response);
  }
});

test('location checks respect accented boundaries and ignore ambiguous instructions',()=>{
  const location=(context,response)=>scopeFinding(3,context,response,'location');
  assert.equal(location('Use data from Bogotá.','BOGOTÁ survey.').status,'mentioned');
  assert.equal(location('Use data for Rio de Janeiro.','Rio Grande survey.').status,'not-evidenced');
  assert.equal(location('Compare the options for each year.','Regional comparison.'),undefined);
  assert.equal(location('Compare results for Each year.','Regional comparison.'),undefined);
});

test('research keeps short place prefixes with their full names and quotes the matching line',()=>{
  const location=response=>scopeFinding(3,'Use recent public data for La Paz.',response,'location');
  const evidence='The survey covers LA PAZ.';
  const finding=location('Initial findings.\n'+evidence);
  assert.equal(finding?.title,'Requested scope · La Paz');
  assert.equal(finding.status,'mentioned');
  assert.equal(finding.excerpt,evidence);
  assert.equal(finding.line,2);
  for(const place of ['Paz','Lima','La Pazón','Villa-La Paz']) {
    assert.equal(location('The survey covers '+place+'.')?.status,'not-evidenced',place);
  }
  assert.equal(scopeFinding(3,'Use data from El Paso.','El Paso survey.','location')?.status,'mentioned');
  for(const context of ['Results for La.','Check for An Example.','Compare the options for each year.']) {
    assert.equal(scopeFinding(3,context,'Regional comparison.','location'),undefined,context);
  }
});

test('a same-day explicit morning range counts as evidence and keeps its line number',()=>{
  for(const range of ['Saturday from 9 am to noon','SATURDAY 09:15am–11:30am','Saturday, 10 am to 12:00 pm']) {
    const evidence='Schedule 10 volunteers on '+range+'.';
    const finding=scopeFinding(7,'Ten volunteers and one Saturday morning.','Event plan.\n'+evidence,'schedule');
    assert.equal(finding.status,'mentioned',range);
    assert.equal(finding.excerpt,evidence);
    assert.equal(finding.line,2);
  }
});

test('24-hour morning ranges preserve the original evidence and line number',()=>{
  for(const range of ['Saturday 09:00–12:00','Saturday 09:15-11:30','SATURDAY: 10:00 — 11:00',
    'Saturday from 08:30 to 10:15','Saturday 11:59 until 12:00']) {
    const evidence='Schedule 10 volunteers on '+range+'.';
    const finding=scopeFinding(7,'Ten volunteers and one Saturday morning.','Plan.\n'+evidence,'schedule');
    assert.equal(finding.status,'mentioned',range);
    assert.equal(finding.excerpt,evidence);
    assert.equal(finding.line,2);
  }
});

test('24-hour ranges reject mismatched, reversed, malformed and non-morning times',()=>{
  for(const text of ['Sunday 09:00–12:00','Saturday 09:00–13:00','Saturday 09:00–12:01',
    'Saturday 12:00–12:30','Saturday 11:31–11:30','Saturday 10:15–10:15','Saturday 09:60–11:15',
    'Saturday 09:00–10:70','Saturday 09:00–11:000','Saturday 09:00–11:00:30','Saturday 09:00–11:00 pm',
    'Saturday 09:00–11:00 p.m.','Saturday 09:00–\n11:00','No volunteers on Saturday 09:00–11:00']) {
    assert.equal(scopeFinding(7,'One Saturday morning.',text,'schedule').status,'not-evidenced',text);
  }
});

test('ambiguous, unrelated or invalid times still need review',()=>{
  for(const text of ['Saturday evening','Sunday from 9 am to noon','Saturday 9 to 11',
    'Saturday 11 am to 9 am','Saturday 9 am to 12:30 pm','Saturday 9 am to 1 pm',
    'Saturday 9:75 am to noon','Saturday 9 am to 9 am','Saturday.\nSunday 9 am to noon',
    'I will help on Saturday from 9 am to noon','No volunteers on Saturday 9 am to noon']) {
    assert.equal(scopeFinding(7,'One Saturday morning.',text,'schedule').status,'not-evidenced',text);
  }
  assert.equal(scopeFinding(7,'On Saturday evening.','Saturday 9 am to noon.','schedule').status,'not-evidenced');
  assert.equal(scopeFinding(7,'On Saturday.','Saturday 9 am to noon.','schedule').status,'mentioned');
});

test('scope checks ignore planned references and respect deselection',()=>{
  const planned=reviewResponse({...examples[3],response:'I will compare the results for Pakistan.'});
  assert.equal(planned.findings.find(f=>f.id==='location').status,'not-evidenced');
  assert.ok(!reviewResponse({...examples[5],focus:[],response:'Use natural light.'}).findings.some(f=>f.id==='lighting-test'));
});

test('usage shows savings and overhead without guessing missing figures',()=>{
  const r=compareUsage({seconds:90,tokens:200,turns:0},{seconds:60,tokens:300,turns:2});
  assert.equal(r.seconds.percent,33.3);
  assert.equal(r.tokens.saved,-100);
  assert.equal(r.turns.percent,null);
  assert.deepEqual(Object.keys(compareUsage({tokens:1},{tokens:1})),['tokens']);
  assert.throws(()=>compareUsage({},{}));
  for(const n of [NaN,-1,Infinity,0.5,undefined,'30']) assert.throws(()=>compareUsage({tokens:n},{tokens:3}));
});

test('Claude clarification receives only brief data and cannot choose arbitrary input fields',async()=>{
  const input={request:'Make it better',language:'ur',response:'unrelated response',tokens:100,acceptedPrompt:'old revision'};
  const run=clarifications=>enhance('analyze',input,{env:{ANTHROPIC_API_KEY:'mock',ANTHROPIC_MODEL:'mock'},fetchImpl:async(url,options)=>{
    const task=JSON.parse(JSON.parse(options.body).messages[0].content.split('Task data (JSON)\n')[1]);
    assert.equal(task.language,'ur');
    assert.ok(task.localQuestions.length);
    for(const key of ['response','tokens','acceptedPrompt']) assert.ok(!(key in task));
    const text=JSON.stringify({analysis:'Clarify your goal.',clarifications});
    return Response.json({content:[{type:'text',text}]});
  }});
  const question={field:'goal',question:'What should change?'};
  const validated=await run([question]);
  assert.deepEqual(validated.questions,[{id:'goal',question:question.question}]);
  assert.equal(validated.answers.goal,'');
  for(const invalid of [[question,question],[{...question,field:'request'}],[{...question,question:' '}],[null],{}]) {
    await assert.rejects(()=>run(invalid),/invalid clarification/);
  }
});

test('server and standalone bundle both ship the language and comparison modules',async t=>{
  const server=createAppServer({env:{}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url='http://127.0.0.1:'+server.address().port;
  for(const path of ['/languages.js','/evidence.js']) {
    const res=await fetch(url+path);
    assert.equal(res.status,200);
    assert.match(res.headers.get('content-type'),/javascript/);
  }
  const html=await standalone();
  assert.match(html,/function localizedSections/);
  assert.match(html,/function compareUsage/);
  assert.match(html,/جواب اردو میں دیں/);
  assert.doesNotMatch(html,/^import |^export /m);
});
