'use strict';
const one=s=>document.querySelector(s);
function switches(name,cb){
 const group=[...document.querySelectorAll('[data-'+name+']')];
 group.forEach(b=>{
   b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')==='true'));
   b.addEventListener('click',()=>{group.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));cb(b.dataset[name]);});
 });
}
switches('x',x=>{
 const t=Math.exp(-(x-200)/76);
 one('#point').setAttribute('cx',x);
 one('#point').setAttribute('cy',82+157*(2*t-t*t));
 one('#force').textContent=({
  151:'Released from rest, the nuclei accelerate apart. Increasing the separation lowers the energy here.',
  200:'At the minimum the attractions and repulsions balance. The net force along this coordinate is zero.',
  312:'The force pulls the nuclei together. Moving towards the minimum lowers the energy.',
  514:'At very large separation the energy approaches our chosen zero. The attraction is very weak.'
 })[x];
});
const water=one('#separated svg');
const original=water?.getAttribute('aria-label');
switches('phase',p=>{
 const far=p==='gas';
 one('#pairA').setAttribute('transform',far?'translate(-55,0)':'translate(0,0)');
 one('#pairB').setAttribute('transform',far?'translate(80,0)':'translate(0,0)');
 one('#contact').style.display=far?'none':'';
 water.setAttribute('aria-label',far?'Two separated water molecules retain their four O–H bonds and partial charges. The dashed contact has gone.':original);
 one('#phase').textContent=far?'The dashed contact has gone. Both molecules retain their shape and partial charges. Count all four solid bonds again.':'Count four solid O–H bonds and one dashed hydrogen bond. The two dots show one of the acceptor’s lone pairs.';
});
let prior;
window.addEventListener('beforeprint',()=>{prior=[...document.querySelectorAll('article details:not([open])')];prior.forEach(e=>e.open=true);});
window.addEventListener('afterprint',()=>{prior?.forEach(e=>e.open=false);});
