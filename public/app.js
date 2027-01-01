import { profiles, examples } from './profiles.js';
import { analyze, detect, generatePrompt, reviewResponse, lengths, targets } from './engine.js';
import { icon, drawBridge } from './art.js';
import { languages } from './languages.js';
import { compareUsage } from './evidence.js';

const $ = id => document.getElementById(id);
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const button = (label, fn, style = 'secondary', symbol) => {
  const b = el('button',label,style);
  if (symbol) b.prepend(icon(symbol));
  b.onclick = fn;
  return b;
};
const options = (id,values) => values.forEach(v => $(id).add(new Option(v,v)));
const answerFields = ['context','constraints','success','goal'];
const pages = {
  builder:['Prompt builder','Describe your idea and see your prompt take shape.'],
  review:['Response review','Compare an answer with your requirements and get a focused follow-up.'],
  library:['Saved prompts','Drafts you chose to save in this browser.']
};
const storageKey = 'intentbridge.saved.v1';
const statusNames = {
  mentioned:'Mentioned', 'not-evidenced':'No match', planned:'Planned', partial:'Partial match',
  'check-context':'Check wording', 'within-limit':'Within limit', 'over-limit':'Over limit'
};
let focusIds, category, active, toastTimer, draftId, revision = 0, demo;
// Track sample values independently from the unsaved-edits confirmation.
const sampleFields = new Set();
let pending, claudeEnabled = false, saved = [];

document.querySelectorAll('[data-icon]').forEach(node => node.prepend(icon(node.dataset.icon)));
drawBridge($('bridge'));
options('target',targets);
options('length',lengths);
for (const [id,label] of Object.entries(languages)) $('language').add(new Option(label,id));
for (const [key,p] of Object.entries(profiles)) $('domain').add(new Option(p.label,key));

function toast(text) {
  clearTimeout(toastTimer);
  $('toast').textContent = text;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3900);
}

function dialog(title,content,actions=[],wide=false) {
  const modal = $('dialog');
  $('dialog-title').textContent = title;
  $('dialog-body').replaceChildren(...content);
  $('dialog-actions').replaceChildren(...actions);
  modal.classList.toggle('wide',wide);
  if (!modal.open) modal.showModal();
  $('dialog-body').scrollTop = 0;
}
const closeDialog = () => $('dialog').close();
$('close').onclick = closeDialog;
$('dialog').onclick = event => {
  if (event.target !== $('dialog')) return;
  const box = event.target.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeDialog();
};

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); }
  catch {
    const area = el('textarea');
    area.value = text;
    area.readOnly = true;
    area.rows = 10;
    area.setAttribute('aria-label','Text to copy');
    dialog('Select and copy manually',[area]);
    area.select();
  }
}

function empty(title,caption,symbol) {
  const node = el('div','','empty');
  node.append(icon(symbol),el('h3',title),el('p',caption));
  return node;
}

function values() {
  return {
    request:$('request').value, domain:$('domain').value, target:$('target').value,
    length:$('length').value, language:$('language').value, answers:Object.fromEntries(answerFields.map(id=>[id,$(id).value])),
    ...(focusIds ? {focus:[...focusIds]} : {})
  };
}

function invalidateReview() {
  $('correction').hidden = true;
  $('fix').textContent = '';
  $('gap-count').textContent = '';
  $('evidence').replaceChildren(empty('Ready to check','Paste a response to see which requirements it addresses and where it needs work.','check'));
}

function cancelPending() {
  revision++;
  pending?.abort();
  pending = undefined;
  $('refine').textContent = 'Refine with Claude';
  $('refine').prepend(icon('spark'));
  $('ai-review').textContent = 'Ask Claude';
  $('ai-review').prepend(icon('spark'));
  $('ai-guide').textContent='Ask Claude to clarify';
  $('ai-guide').prepend(icon('spark'));
}

function renderFocus(key, selected) {
  const profile = profiles[key];
  $('detected').textContent = $('domain').value === 'auto' ? 'Auto · ' + profile.label : profile.label;
  $('context-label').textContent = profile.context;
  $('context').placeholder = profile.hint;
  const realism = /realis|lifelike|real[ -]world/i.test($('request').value);
  $('focus-title').textContent = key === 'game' && realism ? 'What should feel more realistic?' : profile.question;
  const signature = key + '|' + selected.join(',');
  if ($('focus').dataset.signature === signature) return;
  $('focus').dataset.signature = signature;
  $('focus').replaceChildren(...profile.options.map(option => {
    const on = selected.includes(option.id);
    const b = button(option.name, () => {
      demo = undefined;
      sampleFields.delete('focus');
      focusIds = on ? selected.filter(id => id !== option.id) : [...selected,option.id];
      update();
      $('focus').querySelector('[data-id="' + option.id + '"]').focus({preventScroll:true});
    },'',on ? 'tick' : 'plus');
    b.dataset.id = option.id;
    b.setAttribute('aria-pressed',String(on));
    b.title = option.action;
    return b;
  }));
}

function renderPrompt() {
  const out = $('output');
  out.dir=active?.language==='ur'?'rtl':'ltr';
  out.lang=active?.language||'en';
  out.replaceChildren();
  const valid = Boolean(active);
  for (const id of ['copy','download','save','expand','review-now','refine','ai-review','guide','ai-guide']) $(id).disabled = !valid;
  if (!valid) {
    $('stats').textContent = 'Waiting for an idea';
    out.append(empty('Start with a request','Write a rough idea or load an example to see a prompt here.','pen'));
    return;
  }
  const count = active.prompt.trim().split(/\s+/).length;
  $('stats').textContent = count + ' words · ' + (active.mode === 'claude' ? 'Claude revision' : active.length);
  if (active.mode === 'claude' || active.target === 'Claude') {
    out.append(el('p',active.prompt,'plain'));
  } else {
    for (const {heading,text} of active.sections) {
      out.append(el('h3',heading));
      if (text.startsWith('- ') && text.split('\n').every(line=>line.startsWith('- '))) {
        const list = el('ul');
        for (const item of text.split('\n')) list.append(el('li',item.slice(2)));
        out.append(list);
      } else out.append(el('p',text));
    }
  }
  out.scrollTop = 0;
}

function update() {
  cancelPending();
  invalidateReview();
  const raw = values();
  const key = raw.domain === 'auto' ? detect(raw.request.trim(),raw.answers.context) : raw.domain;
  if (category !== key) {
    if (category) { focusIds = undefined; delete raw.focus; }
    category = key;
  }
  $('characters').textContent = raw.request.length.toLocaleString('en-US') + ' / 8,000';
  $('clear').disabled = !raw.request;
  $('input-error').hidden = true;
  active = null;
  if (raw.request.trim()) {
    try { active = generatePrompt(raw); }
    catch (err) { $('input-error').textContent = err.message; $('input-error').hidden = false; }
  }
  renderFocus(key,active?.focus || focusIds || []);
  renderPrompt();
  $('summary').textContent = active ? [active.request,...Object.values(active.answers).filter(Boolean)].join('\n') : 'Start in Builder and add your request first.';
  $('foot').firstElementChild.hidden = false;
}

function load(data={}, savedItem, navigate=true) {
  category = undefined;
  focusIds = data.focus ? [...data.focus] : undefined;
  $('domain').value = data.domain ?? 'auto';
  $('request').value = data.request || '';
  $('reply').value = '';
  for (const id of answerFields) $(id).value = data.answers?.[id] || '';
  $('extra').open = Boolean($('goal').value || $('success').value);
  $('target').value = data.target || targets[0];
  $('length').value = data.length || 'Balanced';
  $('language').value = data.language || 'en';
  draftId = savedItem?.id;
  demo = examples.includes(data) ? data : undefined;
  sampleFields.clear();
  if (demo) {
    for (const field of answerFields) if (data.answers?.[field]) sampleFields.add(field);
    if (data.focus) sampleFields.add('focus');
  }
  update();
  if (savedItem?.mode === 'claude' && active) {
    active = {...active,mode:'claude',prompt:savedItem.prompt};
    renderPrompt();
    $('foot').firstElementChild.hidden=true;
  }
  if (navigate && location.hash !== '#builder') location.hash = 'builder';
}

function replaceDraft(next) {
  if ((demo && !$('reply').value) || ![...answerFields,'request','reply'].some(id=>$(id).value)) return next();
  dialog('Replace current draft?', [el('p','Unsaved edits and the pasted response will be cleared.')], [
    button('Cancel',closeDialog), button('Replace',()=>{ closeDialog(); next(); },'primary')
  ]);
}

$('examples').onclick = () => dialog('Choose an example',examples.map(item => {
  const b = button(item.name,()=>{ closeDialog(); replaceDraft(()=>load(item)); },'sample');
  b.append(el('small',item.request));
  return b;
}));
$('new').onclick = () => replaceDraft(()=>{ load(); $('request').focus(); });
$('clear').onclick = () => {
  $('request').value='';
  focusIds=undefined;
  $('request').dispatchEvent(new Event('input'));
  $('request').focus();
};
for (const id of ['request','domain','target','length','language',...answerFields]) {
  $(id).addEventListener(['domain','target','length','language'].includes(id) ? 'change' : 'input', () => {
    if (id === 'request') {
      for (const field of sampleFields) {
        if (field === 'focus') focusIds = undefined;
        else $(field).value = '';
      }
      sampleFields.clear();
    } else {
      sampleFields.delete(id);
    }
    demo = undefined;
    if (id === 'domain') focusIds = undefined;
    update();
  });
}
$('copy').onclick = () => copy(active.prompt);
$('expand').onclick = () => dialog('Exact prompt',[el('div',active.prompt,'plain')],[
  button('Copy prompt',()=>{ closeDialog(); copy(active.prompt); },'primary','copy')],true);
$('download').onclick = () => {
  const file = new Blob([active.prompt+'\n'],{type:'text/markdown;charset=utf-8'});
  const link = el('a');
  link.href=URL.createObjectURL(file);
  link.download='intentbridge-'+active.domain+'.md';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};

function runReview(result) {
  if (!active) return toast('Add a request in Builder first.');
  if (!$('reply').value.trim()) { $('reply').focus(); return toast('Paste an AI response first.'); }
  let review;
  try { review = result || reviewResponse(reviewInput()); }
  catch (error) { return toast(error.message); }
  const container = $('evidence');
  container.replaceChildren();
  $('gap-count').textContent = review.gapCount + (review.gapCount===1?' point to check':' points to check');
  if (review.aiAnalysis) container.append(el('div',review.aiAnalysis,'plain assessment'));
  for (const f of review.findings) {
    const row=el('div','','finding');
    const head=el('div','','spread');
    head.append(el('strong',(f.optional?'Optional · ':'')+f.title),el('span',statusNames[f.status],'flag '+f.status));
    row.append(head);
    if (f.excerpt) row.append(el('p',f.line ? 'Line '+f.line+' · “'+f.excerpt+'”' : f.excerpt));
    else if (!f.explicit) row.append(el('p',f.check || f.instruction));
    if (f.detail) row.append(el('p',f.detail));
    container.append(row);
  }
  $('correction').hidden=false;
  $('fix').textContent=review.followUp;
  if (matchMedia('(max-width:850px)').matches) $('evidence').parentElement.scrollIntoView({block:'start'});
}
$('review-now').onclick = ()=>{ cancelPending(); runReview(); };
$('reply').oninput = ()=>{ cancelPending(); invalidateReview(); };
$('copy-fix').onclick = ()=>copy($('fix').textContent);

function readSaved() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey)||'[]');
    if (!Array.isArray(data)) throw new Error();
    for (const row of data) {
      if (!row || typeof row.id!=='string' || typeof row.prompt!=='string' || !row.input) throw new Error();
      analyze(row.input);
    }
    saved = data;
    return true;
  } catch { toast('Saved prompts are unavailable. Check browser storage permissions.'); return false; }
}
function commitSaved(rows) {
  try { localStorage.setItem(storageKey,JSON.stringify(rows)); }
  catch { toast('Could not save locally. Download the prompt instead.'); return false; }
  saved=rows;
  renderLibrary();
  return true;
}
$('save').onclick = () => {
  if (!active || !readSaved()) return;
  const item = {id:draftId || crypto.randomUUID?.() || String(Date.now()), input:values(), prompt:active.prompt, mode:active.mode, date:Date.now()};
  const rows=saved.filter(s=>s.id!==item.id);
  if (rows.length>=50) return toast('Saved prompts are full. Remove a draft before saving another.');
  if (commitSaved([item,...rows])) {
    draftId=item.id;
    toast('Saved in this browser');
  }
};
function renderLibrary() {
  $('count').textContent=saved.length;
  $('count').hidden=!saved.length;
  const query=$('search').value.toLowerCase().trim();
  const list=$('saved-list');
  list.replaceChildren();
  for (const item of saved) {
    if (!item.prompt.toLowerCase().includes(query) && !item.input.request.toLowerCase().includes(query)) continue;
    const card=el('article','','panel saved-card');
    const top=el('div','','spread');
    const remove=button('',()=>dialog('Delete saved prompt?', [el('p',item.input.request)], [
      button('Cancel',closeDialog),button('Delete',()=>{
        closeDialog();
        if (readSaved() && commitSaved(saved.filter(s=>s.id!==item.id)) && draftId===item.id) draftId=undefined;
      },'primary')
    ]),'icon','trash');
    remove.setAttribute('aria-label','Delete '+item.input.request.slice(0,50));
    top.append(el('small',new Date(item.date).toLocaleDateString()+' · '+item.input.target),remove);
    const actions=el('div','','spread');
    actions.append(button('Open',()=>replaceDraft(()=>load(item.input,item)),'secondary','pen'),button('Copy',()=>copy(item.prompt),'quiet','copy'));
    card.append(top,el('h3',item.input.request),actions);
    list.append(card);
  }
  if (!list.childElementCount) list.append(empty(saved.length?'No matches':'No saved prompts yet',saved.length?'Try another search.':'Save a prompt in Builder to return to it here.','bookmark'));
}
$('search').oninput=renderLibrary;
window.addEventListener('storage',()=>{ if (readSaved()) renderLibrary(); });

function page() {
  const name=Object.hasOwn(pages,location.hash.slice(1)) ? location.hash.slice(1) : 'builder';
  for (const key of Object.keys(pages)) {
    $(key).hidden=key!==name;
    const a=document.querySelector('nav a[href="#'+key+'"]');
    if (key===name) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  }
  $('foot').hidden=name!=='builder';
  $('title').textContent=pages[name][0];
  $('subtitle').textContent=pages[name][1];
  document.title=pages[name][0]+' · IntentBridge AI';
  if (name==='library') renderLibrary();
  if (name==='builder') $('foot').firstElementChild.hidden=active?.mode==='claude';
  window.scrollTo(0,0);
}
window.onhashchange=()=>{ cancelPending(); page(); };

$('privacy').onclick = () => dialog('Processing and privacy',[
  el('p','Prompt building and text checks run in your browser. Only Save writes a draft to this browser’s local storage. A saved draft includes your brief, its settings and prompt. Pasted responses are excluded.'),
  el('p',claudeEnabled?'Claude is available on this local server. You choose whether to send each request.':'Optional Claude actions require the local Node.js server with ANTHROPIC_API_KEY and ANTHROPIC_MODEL set.'),
  el('p','The target assistant changes the prompt format. Choosing a target never sends your text to it.')
]);
function reviewInput() {
  return {...values(),response:$('reply').value,
    ...(active?.mode==='claude' ? {acceptedPrompt:active.prompt} : {})};
}
function askClaude(action) {
  const review = action==='review';
  if (review && !$('reply').value.trim()) return toast('Paste a response first.');
  const buttonId=review?'ai-review':action==='analyze'?'ai-guide':'refine';
  const requestBody={...(review ? reviewInput() : values()), mode:'claude'};
  dialog('Send to Anthropic?',[
    el('p','This sends your request, settings, answers and local checks'+(review?' plus the pasted response':'')+(requestBody.acceptedPrompt?' and the displayed Claude revision':'')+' to Claude through your local server. API charges may apply. Remove private data before sending.'),
    el('p','The local version will remain available if the request fails.')
  ],[button('Cancel',closeDialog),button('Send once',async()=>{
    closeDialog();
    cancelPending();
    const version=revision;
    pending=new AbortController();
    const control=$(buttonId);
    control.textContent='Waiting for Claude…';
    control.disabled=true;
    try {
      const res=await fetch('./api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(requestBody),signal:pending.signal});
      const result=await res.json();
      if (version!==revision) return;
      if (!res.ok) throw new Error(result.error);
      if (review) runReview(result);
      else if (action==='analyze') showGuide(result);
      else {
        active=result; renderPrompt();
        $('foot').firstElementChild.hidden=true;
        toast('Claude revision ready. Changing the brief restores the local preview.');
      }
    } catch (err) { if (version===revision) toast(err.message || 'Claude request failed.'); }
    finally { if (version===revision) cancelPending(); control.disabled=!active; }
  },'primary')]);
}
// Keep suggestions separate from the brief until the user applies their answers.
function showGuide(spec) {
  const body=[el('div',spec.aiAnalysis || spec.interpretation,'guide-info')];
  const selected=new Set(spec.focus);
  const choices=el('div','','choices');
  const area=el('div','','field guide-edit');
  area.append(el('strong',profiles[spec.domain].question),choices);
  body.push(area);
  for (const option of profiles[spec.domain].options) {
    const chip=button(option.name,()=>{
      if (selected.has(option.id)) selected.delete(option.id); else selected.add(option.id);
      chip.setAttribute('aria-pressed',String(selected.has(option.id)));
    },'');
    chip.setAttribute('aria-pressed',String(selected.has(option.id)));
    choices.append(chip);
  }
  const fieldsToAsk=spec.questions.filter(q=>answerFields.includes(q.id));
  if(!spec.aiAnalysis && !fieldsToAsk.some(q=>q.id==='success') && !spec.answers.success) {
    fieldsToAsk.push({id:'success',question:'What should the answer demonstrate?'});
  }
  const edits=[];
  for (const q of fieldsToAsk.slice(0,3)) {
    const wrapper=el('div','','field guide-edit');
    const label=el('label',q.question);
    const edit=el(['context','goal'].includes(q.id)?'input':'textarea');
    edit.id='guided-'+q.id;
    edit.dir='auto';
    edit.maxLength=4000;
    edit.value=spec.answers[q.id];
    label.htmlFor=edit.id;
    wrapper.append(label,edit);
    body.push(wrapper);
    edits.push([q.id,edit]);
  }
  const error=el('p','','error');
  error.setAttribute('role','alert');
  body.push(error);
  dialog(spec.aiAnalysis?'Claude’s interpretation':'Clarify your idea',body,[
    button('Cancel',closeDialog),
    button('Apply answers',()=>{
      const next=values();
      const changes=edits.filter(([k,e])=>e.value!==next.answers[k]);
      for(const [k,e] of changes) next.answers[k]=e.value;
      const focusChanged=selected.size!==spec.focus.length || spec.focus.some(id=>!selected.has(id));
      if (!focusChanged && !changes.length) return closeDialog();
      const categoryChanged=next.domain==='auto' && detect(next.request.trim(),next.answers.context)!==spec.domain;
      if (categoryChanged) delete next.focus;
      else if(focusChanged) next.focus=[...selected];
      try { analyze(next); } catch(err) { error.textContent=err.message; return; }
      for(const [k,e] of changes) {
        $(k).value=e.value;
        sampleFields.delete(k);
        if (k==='success'||k==='goal') $('extra').open=true;
      }
      if(focusChanged) { focusIds=next.focus; sampleFields.delete('focus'); }
      demo=undefined;
      closeDialog();
      update();
      if(categoryChanged) toast('Category updated from context. Confirm the focus for this task.');
    },'primary')
  ]);
}
$('guide').onclick=()=>showGuide(active);
$('sample-review').onclick=()=>replaceDraft(()=>{
  load(examples[0],undefined,false);
  $('reply').value='I kept the existing controls and camera. I changed gravity. All tests passed except braking.';
  runReview();
});

// Only numeric trial totals live here, in memory. No prompts or responses are recorded.
const trials=[{},{}];
const labelsForUsage={seconds:'Seconds',tokens:'Total tokens',turns:'AI replies'};
$('compare').onclick=()=>{
  const intro=el('p','Run the same task with the same assistant twice. Include all retries, clarification and refinement in your totals. Use reported tokens only. Leave unknown pairs blank.');
  const grid=el('div','','measure');
  const display=el('div','','comparison');
  display.setAttribute('role','status');
  const entries=[];
  for(const key of Object.keys(labelsForUsage)) {
    for(const [index,name] of ['Original','Guided'].entries()) {
      const label=el('label',name+' · '+labelsForUsage[key]);
      const field=el('input');
      field.type='number';
      field.min='0';
      field.step='1';
      field.id='trial-'+index+'-'+key;
      field.value=trials[index][key]??'';
      field.oninput=()=>{display.textContent='';};
      label.append(field);
      grid.append(label);
      entries.push({field,index,key});
    }
  }
  const compare=()=>{
    const values=[{},{}];
    for(const {field,index,key} of entries) {
      if (!field.checkValidity()) return field.reportValidity();
      if(field.value!=='') values[index][key]=field.valueAsNumber;
    }
    try {
      const changes=compareUsage(...values);
      [trials[0],trials[1]]=values;
      display.textContent=Object.entries(changes).map(([key,m])=>
        labelsForUsage[key]+' · '+m.before+' → '+m.after+' — '+(m.saved===0?'unchanged':
          Math.abs(m.saved)+(m.percent===null?'':' ('+Math.abs(m.percent)+'%)')+(m.saved>0?' saved':' extra'))).join('\n');
    } catch(err) { display.textContent=err.message; }
  };
  const reset=()=>{
    for(const {field} of entries) field.value='';
    trials[0]={}; trials[1]={}; display.textContent='';
  };
  dialog('Compare two attempts',[intro,grid,display,el('p','Compared totals stay in this tab until reset or reload.')],
    [button('Reset',reset),button('Compare',compare,'primary')]);
};
$('refine').onclick=()=>askClaude('prompt');
$('ai-guide').onclick=()=>askClaude('analyze');
$('ai-review').onclick=()=>askClaude('review');

load(examples[0],undefined,false);
readSaved();
page();
renderLibrary();
if (['127.0.0.1','localhost'].includes(location.hostname)) {
  fetch('./api/status').then(r=>r.json()).then(status=>{
    claudeEnabled=status.claudeConfigured===true;
    $('refine').hidden=$('ai-review').hidden=$('ai-guide').hidden=!claudeEnabled;
  }).catch(()=>{ /* Static mode has no server adapter. */ });
}
