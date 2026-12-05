const botanical=new Image();
botanical.src=new URL('./citrus-woodcut.webp',import.meta.url).href;
export const illustrationReady=botanical.decode();
export const originalDesign={brand:'VELL',product:'Citrus Rind',descriptor:'AROMATIC WASH',style:'woodcut'};

export function typeset(design,width,height){
  const canvas=document.createElement('canvas');
  const unit=Math.min(18,2200/Math.max(width,height));canvas.width=Math.round(width*unit);canvas.height=Math.round(height*unit);
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,m=w/2;
  g.fillStyle='#fcf0d4';g.fillRect(0,0,w,h);
  if(design.style==='woodcut'&&botanical.complete&&botanical.naturalWidth){
    const scale=Math.max(w/botanical.width,h/botanical.height);
    g.drawImage(botanical,(w-botanical.width*scale)/2,(h-botanical.height*scale)/2,botanical.width*scale,botanical.height*scale);
  }else{
    g.fillStyle='#ff814c';g.fillRect(0,0,w*.28,h);g.fillRect(w*.72,0,w*.28,h);
    g.strokeStyle='#264a36';g.lineWidth=h*.007;
    for(const x of [0,w])for(let r=h*.09;r<h*.84;r+=h*.051){g.beginPath();g.arc(x,h*.65,r,0,2*Math.PI);g.stroke()}
  }
  function line(text,y,size,font,maxWidth){
    g.font=font.replace('SIZE',size+'px');
    if(g.measureText(text).width>maxWidth)g.font=font.replace('SIZE',(size*maxWidth/g.measureText(text).width)+'px');
    g.fillStyle='#203726';g.textAlign='center';g.fillText(text,m,y);
  }
  line(design.brand.toUpperCase(),h*.20,h*.065,'bold SIZE Georgia',w*.32);
  g.fillStyle='#40563c';g.fillRect(w*.40,h*.26,w*.20,Math.max(1,h*.003));
  const words=design.product.trim().split(/\s+/),mid=Math.ceil(words.length/2);
  if(words.length>1){line(words.slice(0,mid).join(' '),h*.51,h*.176,'italic SIZE Georgia',w*.32);line(words.slice(mid).join(' '),h*.70,h*.176,'italic SIZE Georgia',w*.32)}
  else line(design.product,h*.60,h*.19,'italic SIZE Georgia',w*.32);
  line(design.descriptor.toUpperCase(),h*.85,h*.046,'bold SIZE Arial',w*.33);
  return canvas;
}
