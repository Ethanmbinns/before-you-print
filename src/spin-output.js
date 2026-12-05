import {zipSync} from 'fflate';
import {tileBounds} from './spin-format.js';
import {mappedImage,printTexture} from './placement.js';

export function getFrame(image,index){
  const [x,y,w,h]=tileBounds(image.width,image.height,index),c=document.createElement('canvas');
  c.width=w;c.height=h;c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);return c;
}
export function markAnchor(photo,corners){
  const c=document.createElement('canvas'),ratio=Math.min(1,640/Math.max(photo.width,photo.height));
  c.width=Math.max(1,Math.round(photo.width*ratio));c.height=Math.max(1,Math.round(photo.height*ratio));
  const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(photo,0,0,c.width,c.height);
  const pts=corners.map(([x,y])=>[x*c.width,y*c.height]);g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.lineWidth=3;g.strokeStyle='#ff00d0';g.stroke();
  pts.forEach(([x,y],i)=>{g.fillStyle=['#ff273b','#00d45b','#176aff','#ffdf00'][i];g.beginPath();g.arc(x,y,4,0,2*Math.PI);g.fill()});
  return c.toDataURL('image/jpeg',.78);
}
export function orderedSheet(image,order){
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d');
  order.forEach((original,i)=>ctx.drawImage(image,...tileBounds(image.width,image.height,original),...tileBounds(c.width,c.height,i)));return c;
}
export async function exportSpin(image,lookup,ink,finish,format,observed){
  const sheet=document.createElement('canvas');sheet.width=image.width;sheet.height=image.height;
  const ctx=sheet.getContext('2d'),files={},encodings=[];
  for(let i=0;i<15;i++){
    const view=getFrame(image,i),print=lookup(i);
    const rendered=print?mappedImage(view,printTexture(ink,print.arc),print.corners,finish):view;
    if(format==='zip'){
      const name='view-'+String(i+1).padStart(2,'0')+'-'+String(observed?.[i]??i*24).padStart(3,'0')+'deg.png';
      encodings.push(new Promise(resolve=>rendered.toBlob(resolve,'image/png')).then(async blob=>{files[name]=new Uint8Array(await blob.arrayBuffer())}));
    }else{const [x,y]=tileBounds(sheet.width,sheet.height,i);ctx.drawImage(rendered,x,y)}
  }
  await Promise.all(encodings);
  return format==='zip'?new Blob([zipSync(files,{level:0})],{type:'application/zip'}):new Promise(resolve=>sheet.toBlob(resolve,'image/png'));
}
