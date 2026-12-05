import {Engine} from './runtime/engine.js';
import {assess,alternatives,validEdition,checkCatalogue} from './fit.js';
import {labelCanvas,drawBottle} from './art.js';
import {makeProof} from './proof.js';
import {originalDesign,typeset,illustrationReady} from './studio.js';
import {connectLiveStudio} from './live-studio.js';
import {connectTurntable} from './turntable.js';
import config from './config.json' with {type:'json'};
const $=id=>document.getElementById(id);
const manifestEngine=new Engine({originUrl:new URL('./',import.meta.url).href.replace(/\/$/,'')});
let topReady,approved=false, sources=null, selected=null, result=null,variant=null, img=null, art=labelCanvas(),busy=false, uploadSequence=0;
const requestedEdition=new URL(location.href).searchParams.get('edition')||'';
let design={...originalDesign},generatedIllustration=null;
let turntable;
function artworkBounds(){const a=selectedArt();return a.width>=1&&a.width<=250&&a.height>=1&&a.height<=250?a:{width:110,height:52}}
function readDraft(){return {brand:$('brand').value.trim(),product:$('product').value.trim(),descriptor:$('descriptor').value.trim(),style:$('direction').value,image:generatedIllustration}}
function renderDesign(d){const a=artworkBounds();return typeset(d,a.width,a.height)}
function updateFlat(){const preview=renderDesign(readDraft()),c=$('flat');c.width=preview.width;c.height=preview.height;c.getContext('2d').drawImage(preview,0,0)}
$('design').onclick=()=>{for(const k of ['brand','product','descriptor'])$(k).value=design[k];$('direction').value=design.style;updateFlat();$('designer').showModal()};
$('layout-form').oninput=updateFlat;$('discard').onclick=()=>$('designer').close();
$('layout-form').onsubmit=e=>{e.preventDefault();const draft=readDraft();if(!draft.product||!draft.brand||!draft.descriptor)return;design=draft;uploadSequence++;img?.close();img=null;art=renderDesign(design);$('artname').textContent=design.product;$('artinfo').textContent='Editable label · '+(design.style==='generated'?'new AI illustration':design.style==='woodcut'?'botanical woodcut':'citrus linework');$('designer').close();redraw();showReport()};
illustrationReady.then(()=>{if(!img){art=renderDesign(design);redraw()}}).catch(()=>{$('artinfo').textContent='Editable citrus linework'});
function selectedArt(){return {width:$('artW').valueAsNumber,height:$('artH').valueAsNumber}}
function redraw(){drawBottle($('bottle'),art,selected?.b,selected?.d,result,Number($('turn').value));turntable?.redraw();const g=$('thumb').getContext('2d');g.clearRect(0,0,165,78);g.drawImage(art,0,0,165,78)}
function fmt(n){return String(Number(n.toFixed(2)))}
function sourceInfo(){
  $('sources').replaceChildren();
  for(const [kind,title] of [['bottle','Form Bottle Works'],['print','Margin Print Room']]){
    const section=document.createElement('div');section.className='source';
    const name=document.createElement('strong');name.textContent=title;
    const info=document.createElement('small');const s=sources?.[kind];
    if(!s)info.textContent='Awaiting public catalogue';
    else if(kind==='bottle')info.textContent=s.revision+' · '+selected.b.name+' · '+(selected.b.wall??'unknown')+' mm usable height · '+selected.b.diameter+' mm diameter';
    else info.textContent=s.revision+' · '+selected.d.width+' × '+selected.d.height+' mm trim · '+selected.d.bleed+' mm bleed / edge';
    const link=document.createElement('a');link.href=config[kind]+(kind==='bottle'&&validEdition(requestedEdition)?'/?edition='+requestedEdition:'/');link.target='_blank';link.rel='noopener';link.textContent='Open supplier catalogue ↗';
    section.append(name,info,link);$('sources').append(section);
  }
}
function showReport(){
  if(!sources)return;
  const b=sources.bottle.items.find(i=>i.id===$('bottles').value),d=sources.print.items.find(i=>i.id===$('dies').value);
  const a=selectedArt();selected={b,d};result=assess(b,d,a);
  if(!$('artW').validity.valid||!$('artH').validity.valid)result={state:'unknown',reason:'Enter valid artwork trim dimensions in the range 1–250 mm.'};
  if(img && Math.abs((img.width/img.height)/(a.width/a.height)-1)>.012 && result.state!=='unknown')result={...result,state:'fail',ratioMismatch:true};
  const pass=result.state==='pass',unknown=result.state==='unknown';
  $('result').hidden=false;$('result').className='result '+result.state;$('resultk').textContent=pass?'Fit confirmed':unknown?'Needs a measurement':'Fit check failed';
  let title,body;
  if(unknown){title='Manual proof required';body=result.reason}
  else if(result.heightExcess){title=fmt(result.heightExcess)+' mm too tall';body='The '+d.height+' mm cut extends past the '+b.wall+' mm straight wall when aligned at the base.'}
  else if(result.widthExcess){title=fmt(result.widthExcess)+' mm too wide';body='The wrap leaves less than the supplier’s '+b.gap+' mm seam gap.'}
  else if(result.artMismatch){title='Artwork and cut differ';body='The artwork trim is '+a.width+' × '+a.height+' mm. The selected printer’s cut is '+d.width+' × '+d.height+' mm.'}
  else if(result.ratioMismatch){title='Image proportions differ';body='The uploaded image aspect ratio differs from the declared trim. Load a trim-only image with matching proportions.'}
  else{title='This combination fits';body=fmt(result.spareHeight)+' mm vertical clearance and '+fmt(result.spareWidth)+' mm spare wrap width after the '+b.gap+' mm seam gap.'}
  $('resultTitle').textContent=title;$('resultText').textContent=body;
  $('resultActions').replaceChildren();variant=!pass&&!unknown&&!result.ratioMismatch?alternatives(sources.bottle.items,d,a,b.id)[0]:null;
  if(variant || pass){const action=document.createElement('button');action.id=pass?'download':'fix';action.textContent=pass?'Download 1:1 proof ↓':'Use '+variant.name+' →';action.onclick=pass?download:()=>{$('bottles').value=variant.id;showReport();$('resultTitle').focus?.()};$('resultActions').append(action)}
  if(!pass&&!unknown&&!img){
    const candidates=sources.print.items.filter(c=>c.id!==d.id&&assess(b,c,c).state==='pass').sort((l,r)=>Math.abs(l.width*l.height-a.width*a.height)-Math.abs(r.width*r.height-a.width*a.height));
    if(candidates.length){const cut=candidates[0],button=document.createElement('button');button.id='refit';button.textContent='Keep bottle · refit to '+cut.width+' × '+cut.height+' mm';
      button.onclick=()=>{$('dies').value=cut.id;$('artW').value=cut.width;$('artH').value=cut.height;art=renderDesign(design);showReport()};$('resultActions').append(button)}
  }
  $('viewLabel').textContent=unknown?'Profile unverified':'Base-aligned cut';$('evidenceStatus').textContent='2 publisher responses';sourceInfo();redraw();
}
function download(){
  if(result?.state!=='pass'||busy)return;
  const file=makeProof(art,selected.d,selected.b,[sources.bottle.revision,sources.print.revision]);const url=URL.createObjectURL(file),a=document.createElement('a');
  a.href=url;a.download='Before-You-Print-'+selected.b.id+'-1to1.pdf';a.click();$('status').textContent='A4 proof prepared. Print at 100% and check the 50 mm scale bar.';setTimeout(()=>URL.revokeObjectURL(url),20000);
}
globalThis.currentFit=()=>sources&&result?{...result, bottle:selected.b,cut:selected.d,artwork:selectedArt(),revisions:[sources.bottle.revision,sources.print.revision]}:{state:'unchecked'};
function fillSelect(id,items,describe){
  const el=$(id),previous=el.value;el.replaceChildren();
  for(const i of items)el.add(new Option(describe(i),i.id));if(items.some(i=>i.id===previous))el.value=previous;
}
async function read(kind) {
  const endpoint=config[kind],network=kind==='bottle'?'bottle_profiles':'printer_dies';
  const session=await manifestEngine.resolveRemote(endpoint+'/'+network,[],null,manifestEngine.top.manifest);
  const ref=session.base+'/'+session.network.name+'#read_catalogue';
  const entry=manifestEngine.actions.entries.get(ref);
  if(entry?.effect!=='read'||entry.availability!=='bridge')throw new Error('Supplier has no public read action.');
  const args=kind==='bottle'&&requestedEdition?{edition:requestedEdition}:{};
  const plan=manifestEngine.actions.prepare({kind:'action',action:ref,arguments:args});
  const [receipt]=await manifestEngine.actions.execute(plan,async()=>approved,crypto.randomUUID());
  if(receipt.status!=='succeeded')throw new Error('The supplier did not return its measurements.');
  return checkCatalogue(receipt.result,kind);
}
async function inspect(){
  turntable?.drawing();
  if(busy)return;busy=true;$('inspect').disabled=true;$('status').textContent='Reading both supplier networks…';$('result').hidden=true;
  sources=null;selected=null;result=null;$('evidenceStatus').textContent='Checking sources';sourceInfo();redraw();
  try{
    if(requestedEdition&&!validEdition(requestedEdition))throw new Error('Invalid bottle edition. Open the base workbench and try again.');
    topReady??=manifestEngine.loadTop().catch(e=>{topReady=null;throw e});await topReady;
    const [bottle,print]=await Promise.all([read('bottle'),read('print')]);sources={bottle,print};
    fillSelect('bottles',bottle.items,i=>i.name);fillSelect('dies',print.items,i=>i.name+' · '+i.width+' × '+i.height+' mm');
    showReport();$('status').textContent='Both public catalogues checked. Recheck to refresh.';
  }catch(e){sources=null;selected=null;result=null;$('result').hidden=true;$('viewLabel').textContent='Illustrative preview';$('evidenceStatus').textContent='Inspection incomplete';$('status').textContent=e.message+' A fit could not be verified.';sourceInfo();redraw()}
  finally{busy=false;$('inspect').disabled=false;$('inspect').firstChild.textContent='Recheck label fit ';}
}
$('inspect').onclick=()=>{if(approved){inspect();return}$('consent').showModal()};
$('cancel').onclick=()=>$('consent').close();$('allow').onclick=()=>{approved=true;$('consent').close();inspect()};
for(const kind of ['bottle','print']){const li=document.createElement('li');li.textContent=config[kind];$('hosts').append(li)}
for(const id of ['bottles','dies'])$(id).onchange=showReport;
for(const id of ['artW','artH'])$(id).oninput=()=>{if(!img){art=renderDesign(design);redraw()}showReport()};
$('turn').oninput=()=>{$('angle').textContent=$('turn').value+'°';redraw()};
$('upload').onchange=async e=>{
  const file=e.target.files?.[0],generation=++uploadSequence;if(!file)return;
  try{if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw new Error('Choose a PNG, JPEG or WebP image under 8 MB.');
    const next=await createImageBitmap(file).catch(()=>{throw new Error('This image could not be decoded. Choose another PNG, JPEG or WebP.')});if(generation!==uploadSequence){next.close();return}
    if(next.width*next.height>32000000){next.close();throw new Error('Please use an image under 32 megapixels.')}
    const drawing=labelCanvas(next);img?.close();img=next;art=drawing;$('artname').textContent=file.name;$('artinfo').textContent=img.width+' × '+img.height+' px · enter the trim dimensions';redraw();showReport();
  }catch(err){if(generation===uploadSequence)$('status').textContent=err.message}
};
for(const a of document.querySelectorAll('[data-open]'))a.onclick=()=>{$('assistant').open=true};
new ResizeObserver(redraw).observe($('bottle'));sourceInfo();redraw();$('inspect').disabled=false;
turntable=connectTurntable(()=>({art,bottle:selected?.b,cut:selected?.d}));
connectLiveStudio({artwork:()=>img?art:renderDesign(readDraft()),options:()=>{
  if(!result||busy)return [];
  const opts=[];
  if(result.state==='pass')opts.push({id:'retain',label:'Keep the verified bottle and cut'});
  if(variant)opts.push({id:'bottle',label:'Keep the artwork and change to '+variant.name});
  if($('refit'))opts.push({id:'cut',label:$('refit').textContent});
  return opts.length?opts:[{id:'manual',label:'Obtain a physical sample or verified measurements'}];
},apply:im=>{generatedIllustration=im;const select=$('direction');if(!select.querySelector('option[value="generated"]'))select.add(new Option('New AI illustration','generated'));select.value='generated';updateFlat()}});

