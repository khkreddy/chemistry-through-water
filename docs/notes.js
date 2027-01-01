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
    const ref = chosen.join(', ');
    const focus = (selector ? n+'.'+lesson.selectedIndex : n) + ' · ' + lesson.selectedOptions[0].textContent;
    const title = '[Chapter '+n+(selector?'.'+lesson.selectedIndex:'')+'] '+(ref.length<=92?'9701 '+ref+' · ':'')+'Teacher note';
    el('send').href = "https://github.com/khkreddy/chemistry-through-water/issues/new?template=teacher-note.yml&title="+encodeURIComponent(title)+'&lesson='+encodeURIComponent(focus)+'&syllabus='+encodeURIComponent(ref)+'&chapter='+encodeURIComponent(ch.selectedOptions[0].textContent);
    el('status').textContent='';
  }
  pick.onchange=sync;
  sync();
}
const query = new URLSearchParams(location.search);
choose(ch.value);
if (query.has('chapter')) choose(query.get('chapter'), query.get('lesson'));
ch.addEventListener('change', () => choose(ch.value));
for (const a of document.querySelectorAll('a.pick')) a.addEventListener('click', () => choose(a.dataset.n, a.dataset.i));
function openChapter() {
  const d = el(location.hash.slice(1));
  if (d && d.matches('details')) { d.open = true; d.scrollIntoView(); }
}
openChapter();
window.addEventListener('hashchange',openChapter);
lesson.addEventListener('change',()=>choose(ch.value,lesson.selectedIndex));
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
form.addEventListener('input', () => {el('status').textContent = ''; form.elements.note.setCustomValidity('');});
form.addEventListener('submit', e => {
  e.preventDefault();
  const data = new FormData(form);
  if (!data.get('note').trim()) {form.elements.note.setCustomValidity('Please add your note.');form.reportValidity();return;}
  const lines = ['# Teacher note',ch.selectedOptions[0].textContent, '## Focus',lesson.selectedOptions[0].textContent, '## Cambridge 9701 · 2025–2027', el('reference').value || [...el('reference').options].slice(1).map(o=>o.value).join(', '), ...[...el('refpage').querySelectorAll('a')].map(a=>a.href)];
  for (const [k,h] of Object.entries({kind:'Kind',note:'Note',check:'Check for understanding',source:'Source and limits',credit:'Credit'})) {
    if (data.get(k).trim()) lines.push('## '+h,data.get(k).trim());
  }
  lines.push('Local draft. No permission to publish has been granted.');
  const a = document.createElement('a');
  a.download = 'teacher-note-'+ch.value+'.md';
  a.href = URL.createObjectURL(new Blob([lines.join('\n\n')+'\n'], {type:'text/markdown;charset=utf-8'}));
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  el('status').textContent = ' Download requested. Nothing sent.';
});

if(query.has('ref')){el('find').value=query.get('ref');filter();}
