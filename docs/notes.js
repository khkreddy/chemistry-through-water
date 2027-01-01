'use strict';
const el = id => document.getElementById(id);
const ch = el('ch'), lesson = el('lesson'), form = el('card');
function choose(n, i = 0) {
  const d = el('chapter-' + n);
  if (!d || !d.matches('details')) return;
  ch.value = n;
  lesson.replaceChildren(new Option('Whole chapter'));
  for (const a of d.querySelectorAll('li a')) lesson.add(new Option(a.textContent));
  lesson.selectedIndex = +i >= 0 && +i < lesson.length ? +i : 0;
  el('prompt').textContent = d.querySelector('.ask').textContent;
  el('status').textContent = '';
  el('send').href = "https://github.com/khkreddy/chemistry-through-water/issues/new?template=teacher-note.yml&title="+encodeURIComponent('[Chapter '+n+(lesson.selectedIndex?'.'+lesson.selectedIndex:'')+'] Teacher note');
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
function filter(){
  const q=el('find').value.trim().toLowerCase();
  let total=0;
  for (const row of document.querySelectorAll('.chapter')){
    row.hidden=!!q && !row.textContent.toLowerCase().includes(q);
    if (!row.hidden)total++;
  }
  for (const p of document.querySelectorAll('.part,#as,#more')) p.hidden=!!q;
  el('count').textContent=q?total+' of 21 chapters. Clear the search to see all chapters.':'';
}
el('find').addEventListener('input',filter);
window.addEventListener('hashchange',()=>{
 if(['#as','#more','#chapters'].includes(location.hash)||location.hash.startsWith('#chapter-')){
   el('find').value='';filter();
   const d=el(location.hash.slice(1)); if (d)d.scrollIntoView();
 }
});
form.addEventListener('input', () => {el('status').textContent = ''; form.elements.note.setCustomValidity('');});
form.addEventListener('submit', e => {
  e.preventDefault();
  const data = new FormData(form);
  if (!data.get('note').trim()) {form.elements.note.setCustomValidity('Please add your note.');form.reportValidity();return;}
  const lines = ['# Teacher note',ch.selectedOptions[0].textContent, '## Focus',lesson.selectedOptions[0].textContent];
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
