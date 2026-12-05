export function labelCanvas(image) {
  const c=document.createElement('canvas');c.width=1100;c.height=520;
  const g=c.getContext('2d');g.fillStyle='#f5efcf';g.fillRect(0,0,c.width,c.height);
  if(image){c.width=Math.max(1,Math.round(1300*Math.min(1,image.width/image.height)));c.height=Math.max(1,Math.round(1300*Math.min(1,image.height/image.width)));g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(image,0,0,c.width,c.height);return c}
  g.fillStyle='#fc713c';g.fillRect(0,0,314,520);g.fillRect(785,0,315,520);
  g.strokeStyle='#19392f';g.lineWidth=5;
  for(const cx of [0,1100]) for(let r=38;r<=380;r+=24){g.beginPath();g.arc(cx,345,r,0,Math.PI*2);g.stroke()}
  g.fillStyle='#19392f';g.textAlign='center';g.font='bold 32px Georgia';g.fillText('V E L L',550,92);g.fillRect(377,114,346,3);
  g.font='italic 91px Georgia';g.fillText('Citrus',550,250);g.fillText('Rind',550,328);
  g.font='bold 22px Arial';g.fillText('AROMATIC WASH',550,405);g.font='20px monospace';g.fillText('100 mL',550,462);return c;
}
export function drawBottle(canvas, art, bottle, die, result, angle) {
  const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);
  const g=canvas.getContext('2d');g.scale(d,d);
  const fit=Math.min(r.width/520,r.height/312);g.fillStyle='#19392f';g.fillRect(0,0,r.width,r.height);
  g.translate(r.width/2,r.height/2);g.scale(fit,fit);g.translate(-285,-189);
  g.strokeStyle='#355346';g.lineWidth=.8;
  for(let x=-400;x<1050;x+=36){g.beginPath();g.moveTo(x,-100);g.lineTo(x,520);g.stroke()}
  for(let y=-100;y<520;y+=36){g.beginPath();g.moveTo(-400,y);g.lineTo(1050,y);g.stroke()}
  const cx=285,scale=2.57,bodyW=(bottle?.diameter||45)*scale,wall=(bottle?.wall||48)*scale;
  const x=cx-bodyW/2,base=305,top=base-wall, capW=bodyW*.54;
  const shade=g.createRadialGradient(cx,319,3,cx,319,bodyW*.85);shade.addColorStop(0,'#0d2019bb');shade.addColorStop(1,'#0d201900');g.fillStyle=shade;g.save();g.translate(0,240);g.scale(1,.25);g.fillRect(cx-bodyW,243,bodyW*2,160);g.restore();
  const glass=g.createLinearGradient(x,0,x+bodyW,0);
  for(const [s,v] of [[0,'#421f12'],[.09,'#80481b'],[.19,'#ba7731'],[.24,'#a26428'],[.40,'#9e5720'],[.69,'#8c4719'],[.91,'#633312'],[1,'#351c10']])glass.addColorStop(s,v);
  g.fillStyle=glass;g.beginPath();g.moveTo(cx-capW/2,top-44);g.lineTo(cx+capW/2,top-44);g.bezierCurveTo(cx+capW/2,top-21,x+bodyW,top-22,x+bodyW,top);g.lineTo(x+bodyW,base);g.quadraticCurveTo(x+bodyW,base+12,x+bodyW-13,base+12);g.lineTo(x+12,base+12);g.quadraticCurveTo(x,base+12,x,base);g.lineTo(x,top);g.bezierCurveTo(x,top-24,cx-capW/2,top-23,cx-capW/2,top-44);g.fill();
  const cap=g.createLinearGradient(cx-capW/2,0,cx+capW/2,0);cap.addColorStop(0,'#131c17');cap.addColorStop(.33,'#60675b');cap.addColorStop(1,'#18221a');g.fillStyle=cap;g.fillRect(cx-capW/2,top-75,capW,32);
  g.strokeStyle='#89918488';for(let k=3;k<capW;k+=3){g.beginPath();g.moveTo(cx-capW/2+k,top-73);g.lineTo(cx-capW/2+k,top-46);g.stroke()}
  const labelH=(die?.height||52)*scale,ly=base-labelH;
  const diam=bottle?.diameter||45,wrap=(die?.width||110)/(Math.PI*diam)*Math.PI*2,theta=angle*Math.PI/180;
  for(let k=0;k<Math.ceil(bodyW);k++){const f=Math.max(-1,Math.min(1,(k+.5)/bodyW*2-1));const phi=Math.asin(f);const pos=Math.atan2(Math.sin(phi-theta),Math.cos(phi-theta))/wrap+.5;if(pos<0||pos>=1)continue;
    g.drawImage(art,Math.min(art.width-1,Math.floor(pos*art.width)),0,1,art.height,x+k,ly,1.2,labelH);g.fillStyle='rgba(19,31,17,'+(Math.abs(f)**2*.40)+')';g.fillRect(x+k,ly,1.2,labelH);}
  if(result?.heightExcess>0){g.save();g.beginPath();g.rect(x,ly,bodyW,top-ly);g.clip();g.fillStyle='#fc7457b8';g.fillRect(x,ly,bodyW,top-ly);g.strokeStyle='#7f230b';g.lineWidth=1.3;for(let k=x-20;k<x+bodyW+20;k+=7){g.beginPath();g.moveTo(k,ly);g.lineTo(k-20,ly+20);g.stroke()}g.restore()}
  function measure(y1,y2,xx,text,side){g.strokeStyle='#c7d7ba';g.lineWidth=1;g.beginPath();g.moveTo(xx,y1);g.lineTo(xx,y2);for(const yy of [y1,y2]){g.moveTo(xx-4,yy);g.lineTo(xx+4,yy)}g.stroke();g.fillStyle='#e2efcf';g.font='14px Consolas,monospace';g.textAlign=side;g.fillText(text,xx+(side==='left'?9:-9),(y1+y2)/2+4)}
  measure(ly,base,x-19,(die?.height||52)+' mm cut','right');
  if(bottle?.wall)measure(top,base,x+bodyW+18,bottle.wall+' mm wall','left');
  if(result?.heightExcess){g.fillStyle='#ffab82';g.font='bold 15px Consolas,monospace';g.textAlign='left';g.fillText('+'+Number(result.heightExcess.toFixed(1))+' mm',x+bodyW+18,ly-6)}
}
