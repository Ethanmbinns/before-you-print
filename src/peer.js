import {readCatalogue} from './site-actions.js';
import {validEdition} from './fit.js';
import config from './config.json' with {type:'json'};
const get=id=>document.getElementById(id);
async function draw(){
  const edition=new URL(location.href).searchParams.get('edition')||'';
  const c=await readCatalogue({edition});
  get('revision').textContent=c.revision+' · mm';
  const table=document.createElement('table');
  const keys=c.kind==='bottle'?['name','diameter','wall','gap','shape']:['name','width','height','bleed'];
  const titles=c.kind==='bottle'?['Profile','Diameter','Usable height','Seam gap','Shape']:['Cut','Trim width','Trim height','Bleed / edge'];
  const head=table.createTHead().insertRow();
  for(const t of titles){const th=document.createElement('th');th.textContent=t;head.append(th);}
  const body=table.createTBody();
  for(const i of c.items){const tr=body.insertRow();for(const k of keys){tr.insertCell().textContent=i[k]??'Unverified';}}
  get('records').replaceChildren(table);
  if(get('wall')){
    get('wall').value=c.items[0].wall;
    if(edition){get('return').hidden=false;get('return').href=config.home+'/?edition='+encodeURIComponent(edition);get('saved').textContent='Sample edition '+c.revision+' is ready. Its address can be shared.';}
  }
}
get('publish')?.addEventListener('click',async()=>{
  const val=get('wall').value;
  if(!validEdition(val)){get('saved').textContent='Enter 20–90 mm to one decimal place.';return}
  const url=new URL(location.href);url.searchParams.set('edition',val);history.pushState({},'',url);await draw();
});
window.addEventListener('popstate',()=>draw().catch(showError));
function showError(e){get('records').textContent=e.message}
draw().catch(showError);

