import {zipSync} from 'fflate';
import {tileBounds} from './spin-format.js';
import {mappedImage} from './placement.js';

export function getFrame(image,index){
  const [x,y,w,h]=tileBounds(image.width,image.height,index),c=document.createElement('canvas');
  c.width=w;c.height=h;c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);return c;
}
export function visibleInk(ink,slice){
  if(!slice||(slice[0]===0&&slice[1]===1))return ink;
  const left=Math.floor(ink.width*slice[0]),right=Math.max(left+1,Math.ceil(ink.width*slice[1]));
  const c=document.createElement('canvas');c.width=right-left;c.height=ink.height;
  c.getContext('2d').drawImage(ink,left,0,c.width,c.height,0,0,c.width,c.height);return c;
}
export function markAnchor(photo,corners){
  const c=document.createElement('canvas'),ratio=Math.min(1,640/Math.max(photo.width,photo.height));
  c.width=Math.max(1,Math.round(photo.width*ratio));c.height=Math.max(1,Math.round(photo.height*ratio));
  const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(photo,0,0,c.width,c.height);
  const pts=corners.map(([x,y])=>[x*c.width,y*c.height]);g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.lineWidth=3;g.strokeStyle='#ff00d0';g.stroke();
  pts.forEach(([x,y],i)=>{g.fillStyle=['#ff273b','#00d45b','#176aff','#ffdf00'][i];g.beginPath();g.arc(x,y,4,0,2*Math.PI);g.fill()});
  return c.toDataURL('image/jpeg',.78);
}
export async function exportSpin(image,lookup,ink,finish,format){
  const sheet=document.createElement('canvas');sheet.width=image.width;sheet.height=image.height;
  const ctx=sheet.getContext('2d'),files={};
  for(let i=0;i<15;i++){
    const view=getFrame(image,i),{corners,slice}=lookup(i);
    const rendered=corners?mappedImage(view,visibleInk(ink,slice),corners,finish):view;
    if(format==='zip'){
      const blob=await new Promise(resolve=>rendered.toBlob(resolve,'image/png'));
      files['view-'+String(i+1).padStart(2,'0')+'-'+String(i*24).padStart(3,'0')+'deg.png']=new Uint8Array(await blob.arrayBuffer());
    }else{const [x,y]=tileBounds(sheet.width,sheet.height,i);ctx.drawImage(rendered,x,y)}
  }
  return format==='zip'?new Blob([zipSync(files,{level:0})],{type:'application/zip'}):new Promise(resolve=>sheet.toBlob(resolve,'image/png'));
}
