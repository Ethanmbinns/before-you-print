export async function connectLiveStudio({artwork,options,apply}){
  const section=document.querySelector('#live-studio');
  let supported=false;
  try{const r=await fetch('./api/studio',{cache:'no-store'});supported=r.ok&&(await r.json()).available===true}catch{}
  if(!supported)return;
  section.hidden=false;
  const get=id=>document.getElementById(id);
  for(const btn of section.querySelectorAll('button'))btn.onclick=async()=>{
    const review=btn.dataset.job==='review',eligible=options(),brief=get('brief').value.trim();
    const state=get('studio-status');
    if(!brief||!get('studio-key').value){state.textContent='Enter a design brief and the private studio access code.';return}
    if(review&&!eligible.length){state.textContent='Check the label fit before requesting a review.';return}
    const buttons=[...section.querySelectorAll('button')];for(const b of buttons)b.disabled=true;
    const draft=artwork();
    state.textContent=review?'Reviewing the artwork and eligible changes…':'Generating a new illustration…';
    try{
      const body={operation:btn.dataset.job,brief};
      if(review){const c=document.createElement('canvas'),scale=Math.min(1,700/Math.max(draft.width,draft.height));c.width=Math.max(1,Math.round(draft.width*scale));c.height=Math.max(1,Math.round(draft.height*scale));c.getContext('2d').drawImage(draft,0,0,c.width,c.height);body.art=c.toDataURL('image/jpeg',.75);body.choices=eligible}
      const res=await fetch('./api/studio',{method:'POST',headers:{'Content-Type':'application/json','x-studio-code':get('studio-key').value},body:JSON.stringify(body)});const data=await res.json();if(!res.ok)throw Error(data.error||'Studio request failed.');
      if(review){const option=eligible.find(c=>c.id===data.choice);if(!option)throw Error('Unable to verify the proposed option.');state.textContent=option.label+' — '+data.observation+' '+data.revision}
      else{const im=new Image();im.src=data.art;await im.decode();apply(im);state.textContent='New illustration ready. Use this design to apply it.'}
    }catch(e){state.textContent=e.message}finally{for(const b of buttons)b.disabled=false}
  }
}
