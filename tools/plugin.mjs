import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {head,desk,logo,footh} from '../src/shell.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const dest=path.join(root,'supplier-plugin/before-you-print/site');
fs.cpSync(path.join(root,'sites/bottle'),dest,{recursive:true});
const put=(file,v)=>fs.writeFileSync(path.join(dest,file),v);
put('index.html',head('Published bottle catalogue')+`<header><a class="brand" href="./">${logo} Bottle catalogue</a></header><main class="peer"><p class="eyebrow">Supplier measurements</p><h1>Bottle profiles<span>.</span></h1><div class="sectionhead"><h2 id="publisher">Published specifications</h2><span id="revision"></span></div><div id="records"></div><p><a href="catalogue.json">Read catalogue JSON ↗</a> · <a href="agent-manifest.json">Agent manifest ↗</a></p>${desk}</main>${footh}<script type="module" src="peer.js"></script><script type="module" src="assistant.js"></script></body></html>`);
put('peer.js',`import {readCatalogue} from './site-actions.js';
try{const c=await readCatalogue();document.querySelector('#publisher').textContent=c.publisher+(c.demo?' · sample catalogue':'');document.querySelector('#revision').textContent=c.revision;
for (const i of c.items){const p=document.createElement('p');p.className='source';p.textContent=i.name+' · diameter '+i.diameter+' mm · usable height '+(i.wall??'unknown')+' mm · seam gap '+i.gap+' mm · '+i.shape;document.querySelector('#records').append(p)}}catch(e){document.querySelector('#records').textContent=e.message}`);
for(const f of ['agent-manifest.json','bridge/agent-manifest.json','.well-known/nsdeploy.json','.well-known/nsdeploy-agent.json']){
  const file=path.join(dest,f);put(f,fs.readFileSync(file,'utf8').replaceAll('Form Bottle Works','Supplier bottle catalogue'));
}

