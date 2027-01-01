'use strict';
const el = id => document.getElementById(id);
const ch = el('ch'), lesson = el('lesson'), form = el('card');
function choose(n, i = 0) {
  const d = el('chapter-' + n);
  if (!d || !d.matches('details')) return;
  ch.value = n;
  lesson.replaceChildren(new Option('Whole chapter'));
  for (const a of d.querySelectorAll('li a.pick')) lesson.add(new Option(a.textContent));
  lesson.selectedIndex = +i >= 0 && +i < lesson.length ? +i : 0;
  el('prompt').textContent = d.querySelector('.ask').textContent;
  el('status').textContent = '';
  const ids = new Map();
  const selector = lesson.selectedIndex ? 'a.pick[data-i="' + lesson.selectedIndex + '"]' : null;
  const scope = selector ? d.querySelector(selector).closest('li') : d;
  for (const a of scope.querySelectorAll('.refs a')) {
    for (const ref of a.dataset.refs.split(' ')) ids.set(ref,a);
  }
  const pick = el('reference');
  pick.replaceChildren(new Option('All references for this ' + (selector?'lesson':'chapter'), ''));
  for (const [id,a] of ids) pick.add(new Option(id+' · '+a.textContent.split(' · ')[0],id));
  const target = el('find').value.trim();
  if (ids.has(target)) pick.value=target;
  else if (ids.size===1) pick.selectedIndex=1;
  el('referenceBox').hidden=false;
  function sync() {
    const chosen = pick.value ? [pick.value] : [...ids.keys()];
    const links = new Set(chosen.map(id=>ids.get(id)));
    el('refpage').replaceChildren(...[...links].map(a=>a.cloneNode(true)));
    el('transfer').hidden=true;
    el('status').textContent='';
  }
  pick.onchange=()=>{sync();saveDraft();};
  sync();
}
const query = new URLSearchParams(location.search);
choose(ch.value);
if (query.has('chapter')) choose(query.get('chapter'), query.get('lesson'));
ch.addEventListener('change', () => switchTo(ch.value));
for (const a of document.querySelectorAll('a.pick')) a.addEventListener('click', () => switchTo(a.dataset.n,a.dataset.i));
function openChapter() {
  const d = el(location.hash.slice(1));
  if (d && d.matches('details')) { d.open = true; d.scrollIntoView(); }
}
openChapter();
window.addEventListener('hashchange',openChapter);
lesson.addEventListener('change',()=>switchTo(ch.value,lesson.selectedIndex));
const starting = new Set([...document.querySelectorAll('.chapter[open]')]);
function filter(){
  const q=el('find').value.trim().toLowerCase();
  const sub=el('subsection').value;
  const active=Boolean(q||sub);
  const numeric=/^\d+(?:\.\d+){0,2}$/.test(q);
  let total=0, lessons=0;
  for (const row of document.querySelectorAll('.chapter')){
    let matches=0;
    const heading=row.querySelector('summary').textContent.toLowerCase();
    for(const li of row.querySelectorAll('li')){
      const sources=[...li.querySelectorAll('.refs a')];
      const inside=sources.filter(a=>!sub||a.dataset.section===sub);
      const found=numeric ? inside.some(a=>a.dataset.refs.split(' ').some(id=>id===q||id.startsWith(q+'.'))) :
        !q || heading.includes(q) || li.textContent.toLowerCase().includes(q);
      li.hidden=!found||!inside.length;
      if(!li.hidden) matches++;
    }
    row.hidden=matches===0;
    row.open=active ? !row.hidden : starting.has(row);
    if (!row.hidden)total++;
    lessons+=matches;
  }
  for (const p of document.querySelectorAll('.part,#as,#more')) p.hidden=active;
  el('count').textContent=active?(lessons? lessons+' lesson'+(lessons===1?'':'s')+' in '+total+' chapter'+(total===1?'':'s')+'.':'No matches. Clear the filters to try another topic.'):'';
}
function clearAll(){el('find').value='';el('subsection').value='';filter();}
el('subsection').addEventListener('change',()=>{el('find').value='';filter();});
el('clear').addEventListener('click',clearAll);
el('find').addEventListener('input',filter);
window.addEventListener('hashchange',()=>{
 if(['#as','#more','#chapters'].includes(location.hash)||location.hash.startsWith('#chapter-')){
   clearAll();
   if(location.hash==='#chapters' && query.has('ref')){el('find').value=query.get('ref');filter();}
   const d=el(location.hash.slice(1)); if (d){if(d.matches('details'))d.open=true;d.scrollIntoView();}
 }
});
if(query.has('ref')){el('find').value=query.get('ref');filter();}
const fields=['kind','note','check','source','credit'], f=form.elements;
const base='ctw.drafts.v2.', home='https://github.com/khkreddy/chemistry-through-water/issues/new';
const state=t=>el('saveState').textContent=t, report=t=>el('status').textContent=t;
const key=()=>ch.value+'.'+lesson.selectedIndex;
const memory=new Map();
function storeDraft(id,obj){
  memory.set(id,obj);
  try {
    if(obj){localStorage.setItem(base+id,JSON.stringify(obj));localStorage.setItem(base+'last',id);}
    else {localStorage.removeItem(base+id);if(localStorage.getItem(base+'last')===id)localStorage.removeItem(base+'last');}
    state(obj?'Draft saved in this browser · '+id:'No text saved for this selection.');
  }catch{state('Browser storage unavailable. Save a copy before leaving this page.');}
}
function getDraft(id){
  if(memory.has(id))return memory.get(id);
  try{return JSON.parse(localStorage.getItem(base+id)||'null');}catch{return null;}
}
function saveDraft(){
  const data=Object.fromEntries(fields.map(k=>[k,f[k].value]));
  data.reference=el('reference').value;
  storeDraft(key(),fields.slice(1).some(k=>data[k])?data:null);
}
function switchTo(n,i=0,obj=null){
  choose(n,i);
  const row=obj||getDraft(key());
  for(const k of fields) f[k].value=row?.[k]??(k==='kind'?f.kind.options[0].value:'');
  if(f.kind.selectedIndex<0)f.kind.selectedIndex=0;
  const ref=el('reference');
  if(row&&[...ref.options].some(o=>o.value===row.reference))ref.value=row.reference;
  el('publish').checked=el('listMe').checked=false;
  f.note.setCustomValidity('');el('publish').setCustomValidity('');
  el('transfer').hidden=true;el('ready').value='';report('');
  if(row){ref.onchange();state('Restored draft · '+key()+' · Nothing submitted');}
  else state('Drafts stay in this browser until you clear them.');
}
let initial='';
try {if(!query.has('chapter')&&!query.has('ref'))initial=localStorage.getItem(base+'last')||'';}catch{}
if(/^\d\d\.\d+$/.test(initial)&&getDraft(initial))switchTo(...initial.split('.'));
else switchTo(ch.value,lesson.selectedIndex);
el('inputs27').disabled=false;
form.addEventListener('input',e=>{
 if(e.target.matches('select:not([name=kind])')||e.target===el('ready'))return;
 f.note.setCustomValidity('');el('publish').setCustomValidity('');
 el('transfer').hidden=true;report('');
 if(e.target.type!=='checkbox')saveDraft();
});
function references(){return el('reference').value||[...el('reference').options].slice(1).map(o=>o.value).join(', ');}
const label=()=>ch.selectedOptions[0].textContent, focusName=()=>lesson.selectedOptions[0].textContent;
const labels=['Kind','Note','Check for understanding','Source and limits','Credit'];
el('download').onclick=()=>{
  const parts=['# Teacher note',label(),'## Focus',focusName(),'## Cambridge 9701 · 2025–2027',references(),...[...el('refpage').querySelectorAll('a')].map(a=>a.href)];
  fields.forEach((k,i)=>{if(f[k].value.trim())parts.push('## '+labels[i],f[k].value);});
  parts.push('Local draft. No permission to publish has been granted.');
  const a=document.createElement('a');
  a.download='teacher-note-'+key()+'.md';
  a.href=URL.createObjectURL(new Blob([parts.join('\n\n')+'\n'],{type:'text/markdown;charset=utf-8'}));
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  report('Copy requested. Nothing sent.');
};
el('discard').onclick=()=>{
 if(!confirm('Clear the draft for this selection from this browser? Saved files and posted issues will stay unchanged.'))return;
 storeDraft(key(),null);switchTo(ch.value,lesson.selectedIndex);state('Draft cleared.');
};
el('importBtn').onclick=()=>el('openFile').click();
el('openFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';
 try{
  if(file.size>200000)throw Error();
  const s=(await file.text()).replace(/\r\n?/g,'\n').replace(/\n+Local draft\. No permission to publish has been granted\.\s*$/,'');
  const n=s.match(/^# Teacher note\s+(\d\d) · /)?.[1];
  const d=el('chapter-'+n);
  if(!d)throw Error();
  const sections=s.split(/^## (Focus|Cambridge 9701 · 2025–2027|Kind|Note|Check for understanding|Source and limits|Credit)\s*$/m);
  const get=name=>{const i=sections.indexOf(name);if(sections.lastIndexOf(name)!==i)throw Error();return i<0?'':sections[i+1].trim();};
  const i=['Whole chapter',...[...d.querySelectorAll('li a.pick')].map(a=>a.textContent)].indexOf(get('Focus'));
  if(i<0||!get('Note'))throw Error();
  const obj=Object.fromEntries(fields.map((k,j)=>[k,get(labels[j])]));
  const r=get('Cambridge 9701 · 2025–2027').split('\n')[0];
  obj.reference=/^\d+\.\d+\.\d+$/.test(r)?r:'';
  if(getDraft(n+'.'+i)&&!confirm('Replace the existing browser draft for '+n+'.'+i+' with this file?'))return;
  switchTo(n,i,obj);saveDraft();state('Opened '+file.name+' · '+key()+' · Please check the fields.');
 }catch{state('Could not read this as a saved teacher note. Your draft is unchanged. Open the file as text and paste your note below.');}
};
function formatted(){
 const clean=x=>x.replace(/^### /gm,'\\### ').trim()||'_No response_';
 const rows=[['Chapter',label()],['Lesson or practical skill',key()+' · '+focusName()],['Cambridge 9701 syllabus reference',references()],['What are you sharing?',f.kind.value],['Your note',f.note.value],['What would convince you that the learner understood?',f.check.value],['Source and limitations',f.source.value],['Preferred credit in the book',f.credit.value],['Public sharing and permission','- [x] I understand this issue is public. My contribution contains no identifiable pupil details or restricted material.\n- [x] I have the right to share this note. Editors may review it for this book. They will check permission and credit with me before adapting it or sending it to an AI service.'],['Website contributor list','- ['+(el('listMe').checked?'x':' ')+'] Show my GitHub username and chapter on the website contributor list for this note.']];
 return rows.map(([h,v])=>'### '+h+'\n\n'+clean(v)).join('\n\n');
}
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('ready').value);report('Copied. Paste in the GitHub description and check it before choosing Create.');}
 catch{el('ready').focus();el('ready').select();report('Text selected. Choose Copy, then paste it into the GitHub description.');}
};
form.addEventListener('submit',e=>{
 e.preventDefault();
 if(!f.note.value.trim()){f.note.setCustomValidity('Please add your note.');form.reportValidity();return;}
 if(!el('publish').checked){el('publish').setCustomValidity('Please confirm public sharing first. You can save a private copy without ticking this box.');form.reportValidity();return;}
 saveDraft();
 const title='[Chapter '+key()+'] '+(el('reference').value?'9701 '+el('reference').value+' · ':'')+'Teacher note';
 const link=home+'?title='+encodeURIComponent(title);
 const body=formatted(),url=link+'&body='+encodeURIComponent(body);
 el('ready').value=body;el('manual').href=link;
 el('transfer').hidden=false;
 const long=url.length>5500;
 el('instructions').textContent=long?'This note is too long for a link. Copy the complete note below, then open GitHub and paste it into the description.':'If the new tab is blocked or GitHub loses the text at sign-in, copy this backup and paste it into the GitHub description.';
 report(long?'Nothing sent. Use the two steps below.':'Review the draft in the new tab. You still need to click Create on GitHub.');
 if(!long)window.open(url,'_blank','noopener,noreferrer');
 else el('copy').focus();
});
