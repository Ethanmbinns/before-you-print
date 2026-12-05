import {productById} from './product-library.js';
import {photoShelf} from './photo-shelf.js';
import {connectLibrary,connectWalkthrough} from './library-ui.js';
import {angles,tileBounds,spinPrompt} from './spin-format.js';
import {cssProjection,validCorners,mappedImage} from './placement.js';
import {getFrame,markAnchor,exportSpin,orderedSheet} from './spin-output.js';
const $=id=>document.getElementById(id);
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
  const shelf=photoShelf();
  let activeId=null,loadedId=null,custom=null,baked=null,routeSerial=0,libraryScreen=false,restoreTicket=0;
  const edits=new Map();
  const adjustmentIds=['shirt-side','shirt-colour','shirt-scale','shirt-x','shirt-y'];
  const uploadDialog=$('add-product'), uploadForm=$('add-product-form');
  let inputPhotos=[],frontIndex=0;
  const gallery=connectLibrary(shelf,()=>{uploadForm.reset();$('front-picker').hidden=true;$('upload-error').textContent='';uploadDialog.showModal()});
  connectWalkthrough();
  function persist(){
    if(!custom||custom.id!==activeId)return;
    Object.assign(custom,{points:[...placements],states,observed,source,canRetry,finish:$('photo-finish').value,inkUrl,inkName:$('ink-name').textContent});
    const id=activeId;
    return shelf.save({...custom}).then(saved=>{if(!saved&&id===activeId)note('Browser storage is unavailable. This product is available in the current session.');return saved});
  }
  const placements=new Map(), sample=asImage('./products/camera-spin.webp'),initialInk=asImage('./products/tide-club.webp');
  let states=null,observed=null,publicSpins=false,liveSpins=false,canRetry=false,guestLimited=false;
  const note=text=>{$('turn-status').textContent=text};
  const readyInk=initialInk.then(i=>{if(!ink){ink=i;inkUrl=i.src}});
  const frameCount=()=>source==='originals'?originals.length:angles;
  const key=()=>source+'-'+frame;
  function generationControls(){
    $('launch-walk').disabled=generatedBusy;$('remove-custom').disabled=generatedBusy;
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
    overlay.hidden=!q||!ink;pins.hidden=!q;$('clear-pins').hidden=!q;$('pin-help').hidden=!q;$('ink-finish').hidden=!q;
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
    pin.onpointerup=persist;pin.onkeyup=persist;
    pin.onkeydown=e=>{const delta={ArrowLeft:[-.005,0],ArrowRight:[.005,0],ArrowUp:[0,-.005],ArrowDown:[0,.005]}[e.key];if(!delta)return;e.preventDefault();const p=placements.get(key())?.[index];if(p)movePin(index,p[0]+delta[0],p[1]+delta[1])};
  }
  function layoutPhoto(){
    const c=$('turn-photo'),s=$('turn-surface'),mat=$('photo-mat');
    if(!s.clientWidth||!s.clientHeight)return;
    const scale=Math.min(s.clientWidth/c.width,s.clientHeight/c.height);
    mat.style.width=c.width*scale+'px';mat.style.height=c.height*scale+'px';positionInk();
  }
  function drawPhoto(){
    const c=$('turn-photo'),isOriginal=source==='originals',image=isOriginal?originals[frame]:source==='sample'?sampleImage:source==='baked'?baked:sheet;
    if(!image)return;
    const [x,y,w,h]=isOriginal?[0,0,image.width,image.height]:tileBounds(image.width,image.height,frame);
    c.width=w;c.height=h;c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);layoutPhoto();setupRange();
  }
  let sampleImage;
  sample.then(im=>{sampleImage=im;if(mode==='photos')drawPhoto()}).catch(()=>note('The sample photo spin could not be opened. Choose your own photos.'));
  function updatePhoto(){
    frame=0;stop();
    $('turn-origin').textContent=source==='originals'?'Original photographs':source==='baked'?'Product views':'Generated views';
    $('spin-choices').hidden=!sheet||!originals.length;
    $('save-sheet').hidden=source==='originals';$('save-frames').hidden=source==='originals';$('view-export').disabled=false;
    generationControls();frameReport();
    $('show-originals').setAttribute('aria-pressed',String(source==='originals'));$('show-generated').setAttribute('aria-pressed',String(source==='sheet'));
    setupRange();drawPhoto();
  }
  function readPlacement(){return {image:ink,cloth:$('shirt-colour').value,side:$('shirt-side').value,scale:+$('shirt-scale').value/100,x:+$('shirt-x').value/100,y:+$('shirt-y').value/100}}
  function drawModel(){
    if(!scene)return;
    const {art,bottle,cut}=current(),id=studio?model:'proof';
    if(libraryScreen||studio&&mode!=='models'||!studio&&!home3d||studio&&!ink)return;
    const ticket=++sceneTask;
    scene.attach($(studio?'turn-model':'home-model'));
    scene.show(id,art,bottle,cut,readPlacement()).then(shown=>{
      if(ticket!==sceneTask||!shown)return;scene.turn(studio?modelAngle:+$('turn').value);
      if(studio){$('turn-model').dataset.ready=id;enableExports(true);note('')}else $('home-model').hidden=false;
    }).catch(()=>{if(ticket===sceneTask){if(studio)useBaked();else drawing()}});
  }
  function drawing(){home3d=false;$('home-model').hidden=true;$('scene-toggle').textContent='3D view';++sceneTask}
  async function enableScene(){
    if(!scenePromise)scenePromise=import('./product-renderer.js').then(m=>m.makeScene());
    try{scene=await scenePromise;await readyInk;$('scene-toggle').hidden=false;drawModel()}
    catch{drawing();$('scene-toggle').hidden=true;if(studio&&!libraryScreen&&mode==='models')useBaked()}
  }
  function enableExports(ready){for(const id of ['view-export','save-sheet','save-frames'])$(id).disabled=!ready}
  async function useBaked(){
    const id=activeId,ticket=routeSerial;if(!productById.has(id)||id==='camera')return;
    try{const image=await asImage('./products/spins/'+id+'.webp');if(ticket!==routeSerial)return;
      baked=image;source='baked';switchMode('photos');note('Using the saved product views. Place artwork on each view with the four corner handles.');
    }catch{if(ticket===routeSerial)note('This product could not load. Return to the library and choose it again.')}
  }
  function switchMode(next){
    mode=next;stop();note('');const photos=mode==='photos';++sceneTask;
    delete $('turn-model').dataset.ready;
    $('photo-tools').hidden=!photos;$('model-tools').hidden=photos;$('turn-model').hidden=photos;$('photo-mat').hidden=!photos;
    $('fabric-field').hidden=model!=='shirt';$('generation-tools').hidden=!custom;
    $('remove-custom').hidden=!custom;
    $('save-sheet').hidden=false;$('save-frames').hidden=false;enableExports(photos);
    if(photos){updatePhoto();return}
    $('frame-state').hidden=true;$('alignment-summary').hidden=true;
    $('turn-origin').textContent='3D preview';setupRange();enableScene();
  }
  async function route(){
    const hash=location.hash,chosen=hash.startsWith('#studio/')?hash.substring(8):'';
    const isProof=['#workbench','#evidence','#assistant'].includes(hash)||(!hash&&new URL(location.href).searchParams.has('edition'));
    if(generatedBusy&&chosen!==activeId){history.replaceState(null,'','#studio/'+activeId);note('Your spin is being prepared. The editor will be ready when it finishes.');return}
    const ticket=++routeSerial;++sceneTask;stop();
    studio=!isProof;libraryScreen=studio&&!chosen;document.body.dataset.screen=isProof?'fit':libraryScreen?'library':'editor';
    $('product-studio').hidden=!studio;$('workbench').hidden=studio;$('product-library').hidden=!libraryScreen;$('product-editor').hidden=!studio||libraryScreen;
    $('studio-nav').setAttribute('aria-current',studio?'page':'false');$('fit-nav').setAttribute('aria-current',isProof?'page':'false');
    if(!studio||libraryScreen){
      if(!studio){if(home3d)enableScene();if(hash==='#assistant')$('assistant').open=true}
      if(hash==='#assistant'||hash==='#evidence')document.getElementById(hash.slice(1))?.scrollIntoView();
      else window.scrollTo(0,0);
      if(libraryScreen)gallery.refresh();return;
    }
    if(chosen===loadedId&&chosen===activeId){switchMode(mode);window.scrollTo(0,0);return}
    const item=productById.get(chosen),record=!item?await shelf.get(chosen):null;
    if(ticket!==routeSerial)return;
    if(!item&&!record){location.replace('#product-studio');return}
    if(activeId&&activeId===loadedId&&!custom)edits.set(activeId,{adjustments:adjustmentIds.map(id=>$(id).value),angle:modelAngle,points:[...placements]});
    ++photoVersion;++inkVersion;activeId=chosen;loadedId=null;custom=record;model=item?.id||'custom';baked=null;
    placements.clear();originals=[];sheet=null;states=null;observed=null;canRetry=false;modelAngle=0;frame=0;
    const saved=edits.get(chosen),adjustments=saved?.adjustments||['front','#e6dac3',84,0,23];
    adjustmentIds.forEach((id,i)=>{$(id).value=adjustments[i]});
    modelAngle=saved?.angle||0;for(const [k,v] of saved?.points||[])placements.set(k,v);
    $('turn-subject').textContent=item?.name||record.name;$('editor-category').textContent=item?.category||'My products';
    if(record){
      enableExports(false);
      try{
        const [images,generated,artwork]=await Promise.all([Promise.all(record.photos.map(asImage)),record.sheet?asImage(record.sheet):null,record.inkUrl?asImage(record.inkUrl):null]);
        if(ticket!==routeSerial)return;
        originals=images;sheet=generated;source=record.source==='sheet'&&sheet?'sheet':'originals';states=record.states||null;observed=record.observed||null;canRetry=!!record.canRetry;
        for(const [k,v] of record.points||[])placements.set(k,v);
        $('photo-finish').value=record.finish||'normal';
        if(artwork){ink=artwork;inkUrl=record.inkUrl;$('ink-thumb').src=inkUrl;$('ink-name').textContent=record.inkName;$('ink-sub').textContent='Saved design'}
        switchMode('photos');$('ai-spin-tools').open=true;
      }catch{if(ticket===routeSerial){activeId=null;note('The saved photos could not be opened. Return to the library to try again.')}return}
    }else if(item.photo){source='sample';switchMode('photos')}
    else{source='model';switchMode('models')}
    loadedId=chosen;window.scrollTo(0,0);
  }
  $('scene-toggle').onclick=()=>{if(home3d)drawing();else{home3d=true;$('scene-toggle').textContent='Fit drawing';$('home-model').hidden=false;enableScene()}};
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

  function setInk(image,url,title,sub){
    ink=image;inkUrl=url;$('ink-thumb').src=url;$('ink-name').textContent=title;$('ink-sub').textContent=sub;
    if(mode==='photos')positionInk();else drawModel();persist();
  }
  $('use-label').onclick=()=>{inkVersion++;const image=current().art;setInk(image,image.toDataURL('image/png'),'Workbench label','Original artwork')};
  $('ink-upload').onchange=async e=>{const file=e.target.files?.[0],ticket=++inkVersion;e.target.value='';if(!file)return;try{const im=await readPhoto(file,1600);if(ticket===inkVersion)setInk(im,im.toDataURL('image/png'),file.name,'Uploaded design')}catch(err){if(ticket===inkVersion)note(err.message)}};
  function clearMaps(prefix){for(const k of placements.keys())if(k.startsWith(prefix))placements.delete(k)}
  async function placeDesign(){await readyInk;stop();const c=$('turn-photo'),w=.44,h=Math.min(.68,w*(ink.height/ink.width)*(c.width/c.height)),pw=h*(ink.width/ink.height)*(c.height/c.width);
    if(source==='sheet'&&states)states[frame]='visible';
    placements.set(key(),[[.5-pw/2,.5-h/2],[.5+pw/2,.5-h/2],[.5+pw/2,.5+h/2],[.5-pw/2,.5+h/2]]);positionInk();persist()};
  $('pin-design').onclick=placeDesign;
  $('front-placement').onclick=async()=>{if(!originals.length)return;source='originals';updatePhoto();if(!placements.has(key()))await placeDesign();note('Drag the four corners to the print area. Generate when the front looks right.')};
  $('clear-pins').onclick=()=>{placements.delete(key());if(source==='sheet'&&states)states[frame]='hidden';positionInk();persist()};
  $('photo-finish').onchange=()=>{positionInk();persist()};
  $('view-export').onclick=()=>{
    if(mode==='models'){if(scene)download(scene.snapshot(),model+'-view.png');return}
    const photo=$('turn-photo'),corners=placements.get(key());
    download((corners?mappedImage(photo,ink,corners,$('photo-finish').value):photo).toDataURL('image/png'),'product-view-'+(frame+1)+'.png');
  };
  for(const b of uploadDialog.querySelectorAll('.close-dialog'))b.onclick=()=>uploadDialog.close();
  function clearInputPhotos(){
    for(const item of inputPhotos)URL.revokeObjectURL(item.url);
    inputPhotos=[];frontIndex=0;$('front-strip').replaceChildren();
  }
  $('spin-upload').onchange=e=>{
    clearInputPhotos();
    const files=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
    const file=files[0];
    if(file&&!$('custom-name').value)$('custom-name').value=file.name.replace(/\.[^.]+$/,'').replace(/^\d+[-_ ]*/,'').replace(/[-_]+/g,' ').trim().slice(0,64)||'My product';
    $('front-picker').hidden=files.length<2||files.length>15;
    if(files.length>15){$('upload-error').textContent='Choose up to 15 photos.';return}
    $('upload-error').textContent='';
    inputPhotos=files.map(f=>({file:f,url:URL.createObjectURL(f)}));
    inputPhotos.forEach((item,i)=>{
      const button=document.createElement('button'),img=new Image();
      button.type='button';button.setAttribute('aria-label','Use '+item.file.name+' as the front');button.setAttribute('aria-pressed',String(i===0));
      img.src=item.url;img.alt='';button.append(img);
      button.onclick=()=>{frontIndex=i;[...$('front-strip').children].forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))};
      $('front-strip').append(button);
    });
  };
  uploadForm.onsubmit=async e=>{
    e.preventDefault();
    const files=inputPhotos.map(item=>item.file);
    if(files.length)files.unshift(...files.splice(frontIndex,1));
    const name=$('custom-name').value.trim();
    if(!name||!files.length||files.length>15){$('upload-error').textContent='Enter a name and choose 1–15 photos.';return}
    $('add-to-library').disabled=true;$('upload-error').textContent='Opening photos…';
    const token=++restoreTicket;
    try{
      const photos=[];let thumb;
      for(const file of files){const im=await readPhoto(file,1400);thumb??=referenceJPEG(im,320);photos.push(im.toDataURL('image/webp',.94))}
      if(!uploadDialog.open||token!==restoreTicket)return;
      const id='mine-'+crypto.randomUUID(),saved=await shelf.save({id,name,thumb,photos,source:'originals'});
      await gallery.refresh();uploadDialog.close();location.hash='#studio/'+id;
      if(!saved)note('The product is available for this session. Browser storage is unavailable.');
    }catch(err){$('upload-error').textContent=err.message}finally{$('add-to-library').disabled=false}
  };
  uploadDialog.addEventListener('close',()=>{restoreTicket++;clearInputPhotos()});
  $('remove-custom').onclick=()=>{if(custom&&!generatedBusy){$('remove-message').textContent='This removes '+custom.name+' and its saved placements from this browser.';$('remove-product').showModal()}};
  $('keep-product').onclick=()=>$('remove-product').close();
  $('confirm-remove').onclick=async()=>{
    if(!custom)return;
    try{await shelf.remove(custom.id);custom=null;activeId=null;loadedId=null;await gallery.refresh();location.hash='#product-studio'}
    catch{note('The product could not be removed. Please try again.')}
    $('remove-product').close();
  };
  $('show-originals').onclick=()=>{source='originals';updatePhoto()};$('show-generated').onclick=()=>{source='sheet';updatePhoto()};
  function setSheet(im){tileBounds(im.width,im.height,0);if(custom)custom.sheet=im.toDataURL?im.toDataURL('image/webp',.96):im.src;sheet=im;states=null;observed=null;canRetry=Boolean(originals.length&&placements.has('originals-0'));source='sheet';clearMaps('sheet-');updatePhoto();note('15 generated views ready. Check the corners and unseen details against your originals.');persist()}
  $('sheet-upload').onchange=async e=>{const file=e.target.files?.[0],ticket=++photoVersion;e.target.value='';if(!file)return;try{const im=await readPhoto(file,3000);if(ticket===photoVersion)setSheet(im)}catch(err){if(ticket===photoVersion)note(err.message)}};
  async function saveViews(format){
    const buttons=[$('save-sheet'),$('save-frames')];buttons.forEach(b=>b.disabled=true);
    const serial=routeSerial;note(format==='zip'?'Preparing 15 PNG files…':'Preparing the contact sheet…');
    try{
      await readyInk;const points=new Map(placements),prefix=source+'-';
      const image=mode==='models'?scene?.sheet():source==='sample'?sampleImage:source==='baked'?baked:sheet;if(!image)throw Error();
      const blob=await exportSpin(image,i=>points.get(prefix+i),ink,$('photo-finish').value,format,source==='sheet'?observed:null);
      const url=URL.createObjectURL(blob);download(url,'turntable-15-views.'+(format==='zip'?'zip':'png'));setTimeout(()=>URL.revokeObjectURL(url),60000);
      if(serial===routeSerial)note('Download ready.');
    }catch{if(serial===routeSerial)note('The export could not finish. Your views are still available.')}finally{if(serial===routeSerial)buttons.forEach(b=>b.disabled=false)}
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
      sheet=orderedSheet(sheet,order);if(custom)custom.sheet=sheet.toDataURL('image/webp',.97);observed=order.map(i=>data.frames[i].angle);
      states=order.map(i=>data.frames[i].visibility);clearMaps('sheet-');
      order.forEach((original,i)=>{
        const k='sheet-'+i,previous='sheet-'+original,f=data.frames[original];
        if(edits.get(previous)!==before.get(previous)){const updated=edits.get(previous);states[i]=updated?'visible':'hidden';if(updated)placements.set(k,updated);return}
        if(f.visibility==='visible')placements.set(k,f.corners);
      });
      source='sheet';canRetry=false;updatePhoto();const saved=await persist();
      note(saved?'15 views ready. Review the placement, then download the sheet or all 15 PNGs.':'15 views ready for this session. Download them before closing the page.');
    }catch(err){if(ticket===photoVersion){await persist();note(err.message)}}finally{generatedBusy=false;generationControls()}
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
