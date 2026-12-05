import {angles,tileBounds,spinPrompt} from './spin-format.js';
import {cssProjection,validCorners,mappedImage} from './placement.js';
import {getFrame,markAnchor,exportSpin,orderedSheet} from './spin-output.js';
const $=id=>document.getElementById(id);
const titles={studio:'Studio 100',shirt:'Classic T-shirt',waterbottle:'Steel flask',avocado:'Cut avocado'};
function asImage(url){const image=new Image();image.src=url;return image.decode().then(()=>image)}
function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
async function readPhoto(file,maxSide){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Choose JPEG, PNG or WebP files up to 8 MB each.');
  const url=URL.createObjectURL(file);
  try{
    const image=await asImage(url).catch(()=>{throw Error('One of the images could not be opened.')});
    if(image.width*image.height>32000000)throw Error('Choose images under 32 megapixels.');
    const c=document.createElement('canvas'),s=Math.min(1,maxSide/Math.max(image.width,image.height));
    c.width=Math.max(1,Math.round(image.width*s));c.height=Math.max(1,Math.round(image.height*s));c.getContext('2d').drawImage(image,0,0,c.width,c.height);return c;
  }finally{URL.revokeObjectURL(url)}
}
function referenceJPEG(photo,edge=512){
  const c=document.createElement('canvas'),s=Math.min(1,edge/Math.max(photo.width,photo.height));c.width=Math.max(1,Math.round(photo.width*s));c.height=Math.max(1,Math.round(photo.height*s));
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(photo,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.68);
}

export function connectTurntable(current){
  let studio=false,mode='models',model='shirt',home3d=true,scenePromise,scene,sceneTask=0,modelAngle=0,timer,frame=0;
  let originals=[],sheet=null,source='sample',photoVersion=0,inkVersion=0,ink,inkUrl,generatedBusy=false;
  const placements=new Map(), sample=asImage('./products/camera-spin.webp'),initialInk=asImage('./products/tide-club.webp');
  let states=null,observed=null,publicSpins=false,liveSpins=false,canRetry=false,guestLimited=false;
  const note=text=>{$('turn-status').textContent=text};
  const readyInk=initialInk.then(i=>{if(!ink){ink=i;inkUrl=i.src}});
  const frameCount=()=>source==='originals'?originals.length:source==='tee'?1:angles;
  const key=()=>source+'-'+frame;
  function generationControls(){
    $('front-placement').disabled=!originals.length||generatedBusy;
    $('spin-generate').disabled=generatedBusy||guestLimited||!placements.has('originals-0')||!originals.length;
    $('retry-alignment').hidden=!canRetry||!sheet||!originals.length||!placements.has('originals-0');$('retry-alignment').disabled=generatedBusy;
  }
  function frameReport(){
    const show=source==='sheet'&&!!states;$('frame-state').hidden=!show;$('alignment-summary').hidden=!show;
    if(!show)return;
    const placed=states.filter(s=>s==='visible').length,hidden=states.filter(s=>s==='hidden').length;
    $('alignment-summary').textContent=placed+' placed · '+hidden+' out of sight · '+(15-placed-hidden)+' to review';
    $('frame-state').textContent='Estimated '+observed[frame]+'° · '+{visible:'Artwork placed. Drag a corner to fine-tune it.',hidden:'The print area is out of sight in this view.',review:'Check this view and place the artwork if the print area is visible.'}[states[frame]];
  }
  function stop(){clearInterval(timer);timer=null;$('spin-play').textContent='Play';$('spin-play').setAttribute('aria-pressed','false')}
  function setupRange(){const photo=mode==='photos';$('spin-angle').max=photo?Math.max(0,frameCount()-1):359;$('spin-angle').disabled=photo&&frameCount()<2;$('spin-play').disabled=$('spin-angle').disabled;$('spin-angle').value=photo?frame:modelAngle;
    $('spin-position').textContent=photo?(frame+1)+' / '+frameCount():modelAngle+'°';}
  function positionInk(){
    const q=placements.get(key()),mat=$('photo-mat'),overlay=$('photo-ink'),pins=$('photo-pins');
    overlay.hidden=!q||!ink;pins.hidden=!q;$('clear-pins').hidden=!q;$('photo-export').hidden=!q;$('pin-help').hidden=!q;$('ink-finish').hidden=!q;
    $('pin-design').hidden=!!q;
    generationControls();frameReport();
    if(!q||!ink)return;
    overlay.src=inkUrl;overlay.style.mixBlendMode=$('photo-finish').value;overlay.style.transform=cssProjection(q,mat.clientWidth,mat.clientHeight);
    [...pins.children].forEach((pin,i)=>{pin.style.left=(100*q[i][0])+'%';pin.style.top=(100*q[i][1])+'%'});
  }
  function movePin(index,x,y){
    const q=placements.get(key());if(!q)return;
    const next=q.map(p=>p.slice());next[index]=[Math.max(0,Math.min(1,x)),Math.max(0,Math.min(1,y))];
    if(validCorners(next)){placements.set(key(),next);positionInk()}
  }
  for(const [index,name] of ['Top left','Top right','Bottom right','Bottom left'].entries()){
    const pin=document.createElement('button');pin.className='placement-pin';pin.setAttribute('aria-label',name+' artwork corner');pin.title=name+' corner';$('photo-pins').append(pin);
    pin.onpointerdown=e=>{e.stopPropagation();stop();pin.setPointerCapture(e.pointerId)};
    pin.onpointermove=e=>{if(!pin.hasPointerCapture(e.pointerId))return;const r=$('photo-mat').getBoundingClientRect();movePin(index,(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height)};
    pin.onkeydown=e=>{const delta={ArrowLeft:[-.005,0],ArrowRight:[.005,0],ArrowUp:[0,-.005],ArrowDown:[0,.005]}[e.key];if(!delta)return;e.preventDefault();const p=placements.get(key())?.[index];if(p)movePin(index,p[0]+delta[0],p[1]+delta[1])};
  }
  function layoutPhoto(){
    const c=$('turn-photo'),s=$('turn-surface'),mat=$('photo-mat');
    if(!s.clientWidth||!s.clientHeight)return;
    const scale=Math.min(s.clientWidth/c.width,s.clientHeight/c.height);
    mat.style.width=c.width*scale+'px';mat.style.height=c.height*scale+'px';positionInk();
  }
  function drawPhoto(){
    const c=$('turn-photo'),isOriginal=source==='originals'||source==='tee',image=source==='tee'?teeImage:source==='originals'?originals[frame]:source==='sample'?sampleImage:sheet;
    if(!image)return;
    const [x,y,w,h]=isOriginal?[0,0,image.width,image.height]:tileBounds(image.width,image.height,frame);
    c.width=w;c.height=h;c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);layoutPhoto();setupRange();
  }
  let sampleImage,teeImage;
  sample.then(im=>{sampleImage=im;if(mode==='photos')drawPhoto()}).catch(()=>note('The sample photo spin could not be opened. Choose your own photos.'));
  function updatePhoto(){
    frame=0;stop();$('turn-subject').textContent=source==='tee'?'Cotton T-shirt':source==='sample'?'Field camera':source==='originals'?'Your product photos':'Generated product spin';
    $('turn-origin').textContent=source==='tee'?'AI-generated product photo':source==='originals'?'Original photographs':'AI-generated views';
    $('spin-choices').hidden=!sheet||!originals.length;$('reset-photos').hidden=source==='sample'&&!originals.length&&!sheet;
    $('try-tee').hidden=source==='tee'||!!sheet||!!originals.length;
    $('save-sheet').hidden=source==='originals'||source==='tee';$('save-frames').hidden=$('save-sheet').hidden;generationControls();frameReport();
    $('show-originals').setAttribute('aria-pressed',String(source==='originals'));$('show-generated').setAttribute('aria-pressed',String(source==='sheet'));
    setupRange();drawPhoto();
  }
  function readPlacement(){return {image:ink,cloth:$('shirt-colour').value,side:$('shirt-side').value,scale:+$('shirt-scale').value/100,x:+$('shirt-x').value/100,y:+$('shirt-y').value/100}}
  function drawModel(){
    if(!scene)return;
    const {art,bottle,cut}=current(),id=studio?model:'studio';
    if(studio&&mode!=='models'||!studio&&!home3d||id==='shirt'&&!ink)return;
    const ticket=++sceneTask;
    scene.attach($(studio?'turn-model':'home-model'));
    scene.show(id,art,bottle,cut,readPlacement()).then(shown=>{
      if(ticket!==sceneTask||!shown)return;scene.turn(studio?modelAngle:+$('turn').value);
      if(studio){$('turn-model').dataset.ready=id;$('shirt-export').disabled=id!=='shirt';note('')}else $('home-model').hidden=false;
    }).catch(()=>{if(ticket===sceneTask){if(studio)note('The model could not be loaded. Try another model or Photo spin.');else drawing()}});
  }
  function drawing(){home3d=false;$('home-model').hidden=true;$('scene-toggle').textContent='3D view';++sceneTask}
  async function enableScene(){
    if(!scenePromise)scenePromise=import('./product-renderer.js').then(m=>m.makeScene());
    try{scene=await scenePromise;await readyInk;$('scene-toggle').hidden=false;drawModel()}
    catch{drawing();$('scene-toggle').hidden=true;if(studio&&mode==='models'){switchMode('photos');note('3D rendering is unavailable in this browser. Photo spins and four-corner placement are available.');}}
  }
  function switchMode(next){
    mode=next;stop();note('');const photos=mode==='photos';++sceneTask;
    delete $('turn-model').dataset.ready;
    $('shirt-export').disabled=true;
    $('photos-tab').setAttribute('aria-pressed',String(photos));$('models-tab').setAttribute('aria-pressed',String(!photos));
    $('photo-tools').hidden=!photos;$('model-tools').hidden=photos;$('turn-model').hidden=photos;$('photo-mat').hidden=!photos;
    $('print-tools').hidden=!photos&&model!=='shirt';$('shirt-placement').hidden=model!=='shirt';
    if(photos){updatePhoto();return}
    $('turn-subject').textContent=titles[model];$('turn-origin').textContent=model==='shirt'?'Mapped print':'3D model';setupRange();enableScene();
  }
  function route(){
    studio=['#product-studio','#photo-spin'].includes(location.hash);
    $('product-studio').hidden=!studio;$('workbench').hidden=studio;stop();
    if(studio){switchMode(location.hash==='#photo-spin'?'photos':mode);window.scrollTo(0,0)}
    else {if(home3d)enableScene();if(location.hash==='#assistant')$('assistant').open=true;if(location.hash&&location.hash!=='#product-studio')document.getElementById(location.hash.slice(1))?.scrollIntoView()}
  }
  $('scene-toggle').onclick=()=>{if(home3d)drawing();else{home3d=true;$('scene-toggle').textContent='Fit drawing';$('home-model').hidden=false;enableScene()}};
  $('models-tab').onclick=()=>switchMode('models');$('photos-tab').onclick=()=>switchMode('photos');
  for(const b of document.querySelectorAll('[data-model]'))b.onclick=()=>{
    model=b.dataset.model;modelAngle=model==='shirt'&&$('shirt-side').value==='back'?180:0;
    for(const p of document.querySelectorAll('[data-model]'))p.setAttribute('aria-pressed',String(p===b));switchMode('models');
  };
  function changeAngle(n){if(mode==='photos'){const count=frameCount();frame=(n%count+count)%count;drawPhoto()}else{modelAngle=(n%360+360)%360;setupRange();scene?.turn(modelAngle)}}
  $('spin-angle').oninput=()=>{stop();changeAngle(+$('spin-angle').value)};
  $('spin-play').onclick=()=>{if(timer){stop();return}timer=setInterval(()=>changeAngle(mode==='photos'?frame+1:modelAngle+3),mode==='photos'?160:60);$('spin-play').textContent='Pause';$('spin-play').setAttribute('aria-pressed','true')};
  const surface=$('turn-surface');let drag=null;
  surface.onpointerdown=e=>{if(e.target.closest('button'))return;stop();drag={x:e.clientX,angle:mode==='photos'?frame:modelAngle};surface.setPointerCapture(e.pointerId)};
  surface.onpointermove=e=>{if(drag){const steps=mode==='photos'?frameCount():360;changeAngle(drag.angle+Math.round((e.clientX-drag.x)*steps/Math.max(180,surface.clientWidth*.85)))}};
  surface.onlostpointercapture=()=>{drag=null};
  new ResizeObserver(()=>{if(studio&&mode==='photos')layoutPhoto()}).observe(surface);
  $('shirt-side').onchange=()=>{stop();changeAngle($('shirt-side').value==='back'?180:0);drawModel()};
  for(const id of ['shirt-x','shirt-y','shirt-scale'])$(id).oninput=drawModel;
  $('shirt-colour').onchange=drawModel;
  $('shirt-export').onclick=()=>{if(scene)download(scene.snapshot(),'shirt-'+$('shirt-side').value+'.png')};
  function setInk(image,url,title,sub){
    ink=image;inkUrl=url;$('ink-thumb').src=url;$('ink-name').textContent=title;$('ink-sub').textContent=sub;
    if(mode==='photos')positionInk();else drawModel();
  }
  $('use-label').onclick=()=>{inkVersion++;const image=current().art;setInk(image,image.toDataURL('image/png'),'Workbench label','Original artwork')};
  $('ink-upload').onchange=async e=>{const file=e.target.files?.[0],ticket=++inkVersion;e.target.value='';if(!file)return;try{const im=await readPhoto(file,1600);if(ticket===inkVersion)setInk(im,im.toDataURL('image/png'),file.name,'Uploaded design')}catch(err){if(ticket===inkVersion)note(err.message)}};
  function clearMaps(prefix){for(const k of placements.keys())if(k.startsWith(prefix))placements.delete(k)}
  async function placeDesign(){await readyInk;stop();const c=$('turn-photo'),w=.44,h=Math.min(.68,w*(ink.height/ink.width)*(c.width/c.height)),pw=h*(ink.width/ink.height)*(c.height/c.width);
    if(source==='sheet'&&states)states[frame]='visible';
    placements.set(key(),[[.5-pw/2,.5-h/2],[.5+pw/2,.5-h/2],[.5+pw/2,.5+h/2],[.5-pw/2,.5+h/2]]);positionInk()};
  $('pin-design').onclick=placeDesign;
  $('front-placement').onclick=async()=>{if(!originals.length)return;source='originals';updatePhoto();if(!placements.has(key()))await placeDesign();note('Drag the four corners to the print area. Generate when the front looks right.')};
  $('clear-pins').onclick=()=>{placements.delete(key());if(source==='sheet'&&states)states[frame]='hidden';positionInk()};
  $('photo-finish').onchange=positionInk;
  $('photo-export').onclick=()=>download(mappedImage($('turn-photo'),ink,placements.get(key()),$('photo-finish').value).toDataURL('image/png'),'mapped-view-'+(frame+1)+'.png');
  $('spin-upload').onchange=async e=>{
    const files=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})),ticket=++photoVersion;e.target.value='';
    if(!files.length)return;if(files.length>15){note('Choose up to 15 photos.');return}
    try{note('Opening photos on this device…');const images=[];for(const f of files){if(ticket!==photoVersion)return;images.push(await readPhoto(f,1400))}
      if(ticket!==photoVersion)return;originals=images;sheet=null;states=null;observed=null;canRetry=false;source='originals';placements.clear();updatePhoto();if(liveSpins)$('ai-spin-tools').open=true;note(files.length+' original '+(files.length===1?'photo':'photos')+' ready.');}
    catch(err){if(ticket===photoVersion)note(err.message)}
  };
  $('reset-photos').onclick=()=>{++photoVersion;originals=[];sheet=null;states=null;observed=null;canRetry=false;source='sample';placements.clear();updatePhoto();note('')};
  $('try-tee').onclick=async()=>{
    const ticket=++photoVersion;
    try{teeImage??=await asImage('./products/cotton-tee.webp');await readyInk;if(ticket!==photoVersion)return;
      source='tee';const aspect=(ink.height/ink.width)*(teeImage.width/teeImage.height),w=Math.min(.24,.31/aspect),h=w*aspect;
      placements.set('tee-0',[[.50-w/2,.285],[.50+w/2,.28],[.50+w/2-.006,.28+h],[.50-w/2+.002,.285+h]]);
      $('photo-finish').value='multiply';updatePhoto();note('Drag the corners to adjust the chest print.');}
    catch{if(ticket===photoVersion)note('The sample T-shirt photo could not be opened.')}
  };
  $('show-originals').onclick=()=>{source='originals';updatePhoto()};$('show-generated').onclick=()=>{source='sheet';updatePhoto()};
  function setSheet(im){tileBounds(im.width,im.height,0);sheet=im;states=null;observed=null;canRetry=false;source='sheet';clearMaps('sheet-');updatePhoto();note('15 generated views ready. Check the corners and unseen details against your originals.')}
  $('sheet-upload').onchange=async e=>{const file=e.target.files?.[0],ticket=++photoVersion;e.target.value='';if(!file)return;try{const im=await readPhoto(file,3000);if(ticket===photoVersion)setSheet(im)}catch(err){if(ticket===photoVersion)note(err.message)}};
  async function saveViews(format){
    const image=source==='sample'?sampleImage:sheet;if(!image)return;
    await readyInk;const points=new Map(placements),prefix=source+'-';
    const buttons=[$('save-sheet'),$('save-frames')];buttons.forEach(b=>b.disabled=true);
    try{const blob=await exportSpin(image,i=>points.get(prefix+i),ink,$('photo-finish').value,format,source==='sheet'?observed:null);
      const url=URL.createObjectURL(blob);download(url,'turntable-15-views.'+(format==='zip'?'zip':'png'));setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch{note('The export could not finish. Your views are still available.')}finally{buttons.forEach(b=>b.disabled=false)}
  }
  $('save-sheet').onclick=()=>saveViews('sheet');$('save-frames').onclick=()=>saveViews('zip');
  $('copy-prompt').onclick=async()=>{try{await navigator.clipboard.writeText(spinPrompt);note('Turntable prompt copied.')}catch{const p=document.createElement('textarea');p.value=spinPrompt;p.readOnly=true;$('spin-transfer-help').replaceChildren(p);p.select();note('Select and copy the turntable prompt.')}};
  async function requestJSON(body,code){
    if(!code&&!(publicSpins&&['turntable','align-turntable'].includes(body.operation)))throw Error('Enter the private studio code.');
    const headers={'Content-Type':'application/json'};if(code)headers['x-studio-code']=code;
    const r=await fetch('./api/studio',{method:'POST',headers,body:JSON.stringify(body)});
    const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'The image service could not finish this request.');return data;
  }
  async function request(body,code){return asImage((await requestJSON(body,code)).art)}
  async function generateSpin(reuse){
    const front=placements.get('originals-0');
    if(generatedBusy||!originals.length||!front)return;
    const ticket=++photoVersion;generatedBusy=true;generationControls();const code=$('spin-code').value;
    try{
      const anchor=markAnchor(originals[0],front);
      if(!reuse){
        note('Generating 15 product views from your photos…');
        const n=Math.min(4,originals.length),refs=Array.from({length:n},(_,i)=>referenceJPEG(originals[Math.floor(i*originals.length/n)]));
        const im=await request({operation:'turntable',references:refs},code);if(ticket!==photoVersion)return;setSheet(im);
      }
      canRetry=true;
      note('Locating the front print area across all 15 views…');
      const before=new Map(placements);
      const views=Array.from({length:15},(_,i)=>referenceJPEG(getFrame(sheet,i),320));
      const data=await requestJSON({operation:'align-turntable',anchor,views},code);if(ticket!==photoVersion)return;
      if(front!==placements.get('originals-0'))throw Error('The front placement changed. Retry alignment to use the new position.');
      if(!Array.isArray(data.frames)||data.frames.length!==15)throw Error('Alignment was incomplete. Retry alignment only.');
      const edits=new Map(placements);
      const order=data.frames.map((_,i)=>i).sort((a,b)=>data.frames[a].angle-data.frames[b].angle);
      sheet=orderedSheet(sheet,order);observed=order.map(i=>data.frames[i].angle);
      states=order.map(i=>data.frames[i].visibility);clearMaps('sheet-');
      order.forEach((original,i)=>{
        const k='sheet-'+i,previous='sheet-'+original,f=data.frames[original];
        if(edits.get(previous)!==before.get(previous)){const updated=edits.get(previous);states[i]=updated?'visible':'hidden';if(updated)placements.set(k,updated);return}
        if(f.visibility==='visible')placements.set(k,f.corners);
      });
      source='sheet';canRetry=false;updatePhoto();note('15 views ready. Review the placement, then download the sheet or all 15 PNGs.');
    }catch(err){if(ticket===photoVersion)note(err.message)}finally{generatedBusy=false;generationControls()}
  }
  $('spin-generate').onclick=()=>generateSpin(false);$('retry-alignment').onclick=()=>generateSpin(true);
  $('generate-ink').onclick=async()=>{
    const brief=$('ink-brief').value.trim();if(!brief){note('Enter a print design brief.');return}
    const ticket=++inkVersion;$('generate-ink').disabled=true;note('Generating transparent print artwork…');
    try{const im=await request({operation:'print-art',brief},$('ink-code').value);if(ticket===inkVersion){setInk(im,im.src,'Generated artwork','OpenAI illustration');note('Print artwork ready.')}}
    catch(err){if(ticket===inkVersion)note(err.message)}finally{$('generate-ink').disabled=false}
  };
  $('copy-ink-brief').onclick=async()=>{
    const brief=$('ink-brief').value.trim();if(!brief){note('Enter a print design brief.');$('ink-brief').focus();return}
    const prompt='Generate a standalone print-ready illustration on a transparent background. Show the entire motif with a small clear margin. Keep the edges and lettering sharp. No T-shirt, model, packaging, cast shadow or mockup. Design brief: '+brief;
    try{await navigator.clipboard.writeText(prompt);note('Print prompt copied. Generate the image and upload it as your design.')}catch{const t=$('ink-prompt-fallback');t.hidden=false;t.value=prompt;t.select();note('Select and copy the print prompt.')}
  };
  fetch('./api/studio').then(r=>r.ok?r.json():null).then(data=>{publicSpins=data?.publicSpins===true;
    guestLimited=publicSpins&&['limited','unavailable'].includes(data.allowance);
    $('allowance-status').hidden=!guestLimited;
    if(guestLimited)$('allowance-status').textContent=data.allowance==='limited'?'The shared generation allowance is used up. Uploaded photos and the finished shirt proof are still available.':'Live generation is waiting for the shared allowance service. Your local photo tools are available.';
    liveSpins=publicSpins||data?.available===true;if(liveSpins){$('spin-live').hidden=false;$('spin-code-label').hidden=publicSpins;$('ink-live').hidden=!data.available;generationControls();if(originals.length)$('ai-spin-tools').open=true}}).catch(()=>{});
  window.addEventListener('hashchange',route);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});route();
  return {redraw(){if(!studio&&home3d)drawModel()},drawing};
}
