import {Engine} from './runtime/engine.js';
import {validEdition,checkCatalogue,assess} from './fit.js';
import cfg from './config.json' with {type:'json'};
const byId=id=>document.getElementById(id), box=byId('agent-app'),status=byId('agent-status');
box.innerHTML=`<form id="agent-form"><div class="agent-grid"><label>Provider API base URL<input id="api-base" type="url" required value="https://openrouter.ai/api/v1"></label><label>Model ID<input id="api-model" required value="openai/gpt-4o-mini"></label><label>Provider key<input id="api-key" type="password" autocomplete="off" required placeholder="Held in this tab"></label></div><label>Catalogue question<input id="agent-question" maxlength="600" required value="Which published bottle and cut measurements explain the sample fit?"></label><button class="primary" id="agent-run">Ask the agent network</button></form><div id="agent-answer" aria-live="polite"></div>`;
status.textContent='Choose your provider for model-assisted catalogue lookup. The guided fit check is free to use without a key.';
function permission(info){
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog'),title=document.createElement('h2'),body=document.createElement('p'),actions=document.createElement('div');
    title.textContent='Contact '+info.peerLabel+'?';body.textContent=info.peerOrigin+' · '+info.requestText;actions.className='dialogactions';
    for(const [text,decision] of [['Decline','decline'],['Allow this read','allow']]){const button=document.createElement('button');button.textContent=text;button.onclick=()=>dialog.close(decision);actions.append(button)}
    dialog.addEventListener('close',()=>{resolve(dialog.returnValue||'decline');dialog.remove()},{once:true});dialog.append(title,body,actions);document.body.append(dialog);dialog.showModal();
  });
}
function record(c){
  const title=document.createElement('h3');title.textContent=c.publisher+' · '+c.revision;
  const list=document.createElement('ul');for(const item of c.items){const li=document.createElement('li');li.textContent=c.kind==='bottle'?item.name+' · '+(item.wall??'unverified')+' mm usable height · '+item.diameter+' mm diameter':item.name+' · '+item.width+' × '+item.height+' mm trim · '+item.bleed+' mm bleed';list.append(li)}
  byId('agent-answer').append(title,list);
}
async function callRead(engine,base,network,args={}){
  const ref=base+'/'+network+'#read_catalogue',entry=engine.actions.entries.get(ref);
  if(!entry || entry.effect!=='read')throw new Error('The published catalogue read is unavailable.');
  const plan=engine.actions.prepare({kind:'action',action:ref,arguments:args});const [receipt]=await engine.actions.execute(plan,async()=>true,crypto.randomUUID());
  if(receipt.status!=='succeeded')throw new Error('The publisher could not confirm its catalogue.');
  if(!['bottle','print'].includes(receipt.result?.kind))throw new Error('Unknown catalogue format.');
  return checkCatalogue(receipt.result,receipt.result.kind);
}
byId('agent-form').onsubmit=async e=>{
  e.preventDefault();const run=byId('agent-run'),out=byId('agent-answer');run.disabled=true;out.replaceChildren();
  try{
    const router=new URL(byId('api-base').value);
    if(router.username||router.password||router.search||router.hash||!(router.protocol==='https:' || router.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(router.hostname)))throw new Error('Use an HTTPS provider URL or a local loopback provider.');
    const base=new URL('./',import.meta.url).href.replace(/\/$/,'');
    const engine=new Engine({originUrl:base,byokKey:byId('api-key').value,routerOverride:router.href.replace(/\/$/,''),modelOverride:byId('api-model').value.trim()});
    status.textContent='Opening the published agent networks…';await engine.loadTop();
    const name=engine.top.network.name,results=[];
    if(name==='label_workbench'){
      for(const [kind,net] of [['bottle','bottle_profiles'],['print','printer_dies']]){
        const endpoint=cfg[kind];
        const consent=await permission({peerLabel:kind==='bottle'?'Form Bottle Works':'Margin Print Room',peerOrigin:new URL(endpoint).host,requestText:'Read its public catalogue. The question and artwork stay off the supplier site.'});
        if(consent!=='allow')continue;
        const peer=await engine.resolveRemote(endpoint+'/'+net,[],null,engine.top.manifest);
        const ed=new URL(location.href).searchParams.get('edition');
        results.push(await callRead(engine,peer.base,peer.network.name,kind==='bottle'&&validEdition(ed)?{edition:ed}:{}));
      }
    }else{const ed=new URL(location.href).searchParams.get('edition');results.push(await callRead(engine,engine.top.base,name,name==='bottle_profiles'&&validEdition(ed)?{edition:ed}:{}))}
    for(const c of results)record(c);
    if(results.length===2){
      const b=results[0].items.find(i=>i.id===byId('bottles').value)||results[0].items[0],d=results[1].items.find(i=>i.id===byId('dies').value)||results[1].items[0];
      const fit=assess(b,d,{width:byId('artW').valueAsNumber,height:byId('artH').valueAsNumber}),p=document.createElement('p');
      p.textContent=b.name+' / '+d.name+' · '+(fit.heightExcess?fit.heightExcess+' mm too tall':fit.state==='pass'?'Nominal dimensions fit':fit.state==='unknown'?'Manual proof required':'The selected dimensions do not fit');out.prepend(p);
    }
    if(!results.length){status.textContent='No supplier catalogue was approved.';return}
    status.textContent='Publisher records verified. The model is selecting a relevant record…';
    const items=results.flatMap(c=>c.items.map(i=>({id:i.id,name:i.name,publisher:c.publisher})));
    const model=byId('api-model').value.trim();
    const completion=await engine.top.llm.chat({model,messages:[{role:'system',content:'Select the single most relevant published item for this question. Return its exact id alone. Never invent an id. /no_think'},{role:'user',content:JSON.stringify({question:byId('agent-question').value,records:items})}],tools:[],origin:location.host,signal:AbortSignal.timeout(50000)});
    const choice=items.find(i=>i.id===completion.content.trim().replace(/^["`']|["`']$/g,''));
    status.textContent=choice?'Model selection: '+choice.name+' · '+choice.publisher+'. Measurements below come from the publishers.':'The model did not select a published item. The verified records are shown below.';
  }catch{status.textContent=out.children.length?'Provider selection unavailable. The verified publisher records remain below.':'Catalogue lookup unavailable. Check the provider and supplier connections.'}
  finally{run.disabled=false}
};

