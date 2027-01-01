'use strict';
const pair=document.getElementById('separated'), feedback=document.getElementById('feedback');
pair.hidden=true;
for (const btn of document.querySelectorAll('[data-response]')){
  btn.addEventListener('click',()=>{
    const right=btn.dataset.response==='dashed';
    pair.hidden=!right;
    feedback.textContent=right?'Yes. Count the four solid lines in the two separated molecules.':'Breaking a solid line would change the chemical identity of a molecule. Look for the line that crosses from one molecule to the other.';
  });
}
