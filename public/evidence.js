// Extra checks apply only to selected tasks. They flag missing text, never verify external facts.
const counts = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
function normalCount(text) {
  return text.toLowerCase().replace(/\b[a-z]+\b/g,w=>counts.includes(w)?String(counts.indexOf(w)):w);
}

// Only interpolate a weekday captured by the weekday rule below. Keep both
// endpoints on one line and require a consistent clock format.
function morningRange(weekday) {
  const prefix=String.raw`\b${weekday}\b[,:]?\s+(?:from\s+)?`;
  const separator=String.raw`\s*(?:to\b|until\b|[-–—])\s*`;
  const clock=String.raw`(0?[1-9]|1[01])(?::([0-5]\d))?\s*am\b`;
  const end=String.raw`(?:${clock}|noon\b|12(?::00)?\s*pm\b)`;
  const range12=new RegExp(prefix+clock+separator+end,'i');
  const hhmm=String.raw`([01]\d|2[0-3]):([0-5]\d)`;
  const range24=new RegExp(String.raw`${prefix}${hhmm}${separator}${hhmm}\b(?!:\d|\s*[ap]\.?m\b)`,'i');
  return text=>{
    const match=range12.exec(text) || range24.exec(text);
    if(!match) return false;
    const [,startHour,startMinute='0',endHour='12',endMinute='0']=match;
    const startMinutes=Number(startHour)*60+Number(startMinute);
    const endMinutes=Number(endHour)*60+Number(endMinute);
    return startMinutes < endMinutes && endMinutes <= 12*60;
  };
}

const placeWord=String.raw`\p{Lu}[\p{Ll}\p{M}]{2,}`;
// Accept a short article only before a full place word, never on its own.
const placeName=String.raw`(?:(?:La|El|Le|Al)[ -])?${placeWord}(?:[ -](?:(?:de|da|do|del|la) )?${placeWord}){0,2}`;
const placeBoundary=String.raw`[\p{L}\p{M}\p{N}_-]`;
const locationCue=String.raw`\b(?:for|in|across|from|within|region:|country:)[ \t]+`;
const locationPattern=new RegExp(String.raw`${locationCue}(${placeName})(?!${placeBoundary})`,'gu');

export function contextChecks(spec, lines) {
  const results=[];
  const {domain,focus,request,answers}=spec;
  const brief=[request,answers.context,answers.constraints,answers.success].join('\n');
  const report=lines.map(l=>l.text).join(' ');
  function record(id,title,instruction,line) {
    results.push({id,title,instruction,status:line?'mentioned':'not-evidenced',evidence:[],
      excerpt:line?.text||'',line:line?.number});
  }
  function check(id,title,instruction,ok,source) {
    record(id,title,instruction,ok ? (lines.find(l=>source.test(l.text)) || lines[0]) : undefined);
  }
  if (domain==='research') {
    // Restrict captures to letters, marks, spaces and hyphens. Normalize for
    // matching only, keeping the original evidence text for the quoted line.
    const locations=[...brief.normalize('NFC').matchAll(locationPattern)];
    const place=locations.find(m=>!['The','Use','Public','This','Each','English','Spanish','Urdu'].includes(m[1]))?.[1];
    if (place) {
      const match=new RegExp(String.raw`(?<!${placeBoundary})${place}(?!${placeBoundary})`,'iu');
      record('location','Requested scope · '+place,'Address '+place+' explicitly and flag any evidence from another location.',
        lines.find(line=>match.test(line.text.normalize('NFC'))));
    }
    if (focus.includes('sources')) {
      const citation=/https?:\/\/[^\s/]+\.[^\s/]+|10\.\d{4,9}\/\S+|\b(?:19|20)\d{2}\b.{0,90}\b(?:report|study|survey|journal)\b|\b(?:report|study|survey|journal)\b.{0,90}\b(?:19|20)\d{2}\b/i;
      check('citation','Identifiable source','Provide a link, DOI or dated study for each important claim. Verify the source independently.',citation.test(report),citation);
    }
  }
  if (domain==='general' && focus.includes('plan')) {
    const needed=normalCount(brief).match(/\b(\d+)\s+(volunteers?|people|workers?|staff|helpers?)\b/);
    if (needed) {
      const re=new RegExp('\\b'+needed[1]+'\\s+(?:volunteers?|people|workers?|staff|helpers?)\\b');
      const found=lines.find(l=>re.test(normalCount(l.text)));
      record('people','People available · '+needed[0],'Allocate the tasks across '+needed[0]+' and explain any shortfall.',found);
    }
    const day=brief.match(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?:\s+(morning|afternoon|evening|night))?\b/i);
    if (day) {
      const re=new RegExp('\\b'+day[0]+'\\b','i');
      const fits=day[2]?.toLowerCase()==='morning' ? morningRange(day[1]) : undefined;
      record('schedule','Time available · '+day[0],'Show how the plan fits '+day[0]+'.',
        lines.find(line=>re.test(line.text)||fits?.(line.text)));
    }
  }
  if (domain==='design' && focus.includes('light')) {
    const lighting=/\b(?:light|lighting|sunlight|daylight|backlit|shadows?)\b/i;
    const pair=/\b(?:two|2|both|versus|vs|compared|second|before and after)\b/i;
    const angle=/\b(?:same|fixed|identical|unchanged|locked)\s+(?:camera |viewing )?(?:view|viewpoint|angle|framing|camera|position)\b/i;
    check('lighting-test','Lighting comparison','Compare two lighting setups from the same camera angle. Include the effect on shadows and reflections.',
      lighting.test(report)&&pair.test(report)&&angle.test(report),lighting);
  }
  if(domain==='data' && focus.includes('trends')) {
    const data=/\d|(?:provide|send|need|share|upload|missing|unavailable).{0,40}(?:data|csv|file|records)/i;
    check('figures','Trend evidence','Give comparable values and periods, or ask for the missing dataset.',data.test(report),data);
  }
  if(domain==='learning' && focus.includes('examples')) {
    const example=/\b(?:example|suppose|imagine|instance)\b.{0,120}(?:\d|because|therefore|results? in|means|becomes)/i;
    check('worked','Worked steps','Show an example with an input, an explanation and the resulting output.',example.test(report),example);
  }
  return results;
}

// Compare totals supplied by the user. Do not infer model tokens from character counts.
export function compareUsage(before,after) {
  const changes={};
  for (const field of ['seconds','tokens','turns']) {
    const a=before[field], b=after[field];
    if (a==null && b==null) continue;
    if (![a,b].every(n=>Number.isSafeInteger(n) && n>=0)) throw new TypeError('Enter both totals as non-negative whole numbers.');
    changes[field]={before:a,after:b,saved:a-b,percent:a===0?null:Math.round((a-b)/a*1000)/10};
  }
  if (!Object.keys(changes).length) throw new TypeError('Enter both values for at least one measure.');
  return changes;
}
