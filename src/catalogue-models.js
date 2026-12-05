import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const standard=(color,roughness=.72,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const cotton=()=>standard('#c2a67e',.96);
function body(group,geometry,material,x=0,y=0,z=0,printable=false){
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.userData.printable=printable;group.add(mesh);return mesh;
}
function box(g,w,h,d,m,x=0,y=0,z=0,round=.035,print=false){
  return body(g,new RoundedBoxGeometry(w,h,d,3,round),m,x,y,z,print);
}
function turned(g,profile,m,print=false){
  return body(g,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),80),m,0,0,0,print);
}
function path(g,points,r,m){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return body(g,new T.TubeGeometry(curve,36,r,9,false),m);
}
function ring(g,rad,y,r,m){
  const rim=body(g,new T.TorusGeometry(rad,r,10,72),m,0,y);rim.rotation.x=Math.PI/2;return rim;
}
function bag(g,pouch){
  const paper=pouch?standard('#375c49',.9):cotton(),seam=standard(pouch?'#284535':'#a38764',.9);
  // Tapered cross-sections give the pouch its gussets and the tote a soft bottom.
  const layers=pouch?[[-1,.61,.27],[-.87,.71,.33],[.38,.66,.25],[.76,.60,.09],[.93,.61,.055]]:[[-.95,.70,.17],[-.85,.82,.22],[.63,.89,.17],[.70,.88,.16]];
  const positions=[],indices=[];
  for(const [y,w,d] of layers){
    const corners=[[-w+.09,d],[w-.09,d],[w,d*.6],[w,-d*.6],[w-.09,-d],[-w+.09,-d],[-w,-d*.6],[-w,d*.6]];
    for(const [x,z] of corners)positions.push(x,y,z);
  }
  for(let l=0;l<layers.length-1;l++)for(let n=0;n<8;n++){
    const a=l*8+n,b=l*8+(n+1)%8;indices.push(a,b,b+8,a,b+8,a+8);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
  body(g,geo,paper,0,0,0,true);
  const [topY,w,d]=layers.at(-1);
  box(g,w*2,.04,d*2,paper,0,topY,0,.014);
  if(pouch){
    for(const y of [.78,.86,.92])box(g,1.20,.018,.125,seam,0,y,0,.005);
    for(const sign of [-1,1])path(g,[[sign*.60,-.94,.26],[sign*.64,-.78,.32],[sign*.60,.33,.24],[sign*.55,.73,.10]],.009,seam);
  }else{
    for(const z of [-.12,.12]){
      const ribbon=new T.Shape();ribbon.moveTo(-.39,.56);ribbon.lineTo(-.39,1.05);ribbon.bezierCurveTo(-.39,1.63,.39,1.63,.39,1.05);ribbon.lineTo(.39,.56);ribbon.lineTo(.29,.56);ribbon.lineTo(.29,1.05);ribbon.bezierCurveTo(.29,1.49,-.29,1.49,-.29,1.05);ribbon.lineTo(-.29,.56);ribbon.closePath();
      body(g,new T.ExtrudeGeometry(ribbon,{depth:.026,bevelEnabled:false,curveSegments:24}),cotton(),0,0,z);
    }
    box(g,1.73,.074,.329,cotton(),0,.651,0,.012,true);
    for(const x of [-.34,.34]){
      box(g,.099,.20,.019,seam,x,.54,.167,.005);
      path(g,[[x-.038,.62,.179],[x+.038,.46,.179]],.005,cotton());
      path(g,[[x+.038,.62,.179],[x-.038,.46,.179]],.005,cotton());
    }
  }
}
function notebook(g){
  const cloth=standard('#344d6c'),paper=standard('#eee8d9'),band=standard('#162e49');
  box(g,1.39,2.04,.15,paper,.02,0,0,.04);
  for(const z of [-.105,.105])box(g,1.48,2.13,.045,cloth,0,0,z,.022,true);
  box(g,.10,2.10,.235,cloth,-.696,0,0,.045);
  for(const z of [-.136,.136])box(g,.075,2.10,.017,band,.51,0,z,.008);
  box(g,.072,.19,.012,standard('#d9aa48'),.20,-1.06,0,.003);
}
function cap(g){
  const fabric=standard('#455a46',.98);
  const dome=body(g,new T.SphereGeometry(1,64,36,0,2*Math.PI,0,Math.PI/2),fabric,0,-.04,0,true);dome.scale.set(.91,.76,.88);
  const visor=body(g,new T.SphereGeometry(1,60,16),fabric,0,-.06,.65);visor.scale.set(.86,.075,.73);visor.rotation.x=.11;
  const thread=standard('#364a37',.95);
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3+.5,points=[];
    for(let i=0;i<=10;i++){const t=i*Math.PI/20;points.push([.914*Math.sin(t)*Math.cos(a),.764*Math.cos(t)-.04,.884*Math.sin(t)*Math.sin(a)])}
    path(g,points,.007,thread);
  }
  const stud=body(g,new T.SphereGeometry(.07,20,12),thread,0,.72);stud.scale.y=.5;
}
export function catalogueModel(id){
  const g=new T.Group(),steel=standard('#c9cbd0',.27,.87),dark=standard('#303638',.46),ivory=standard('#eee5d4');
  if(id==='tote'||id==='pouch')bag(g,id==='pouch');
  else if(id==='notebook')notebook(g);
  else if(id==='cap')cap(g);
  else if(id==='mug'){
    const glaze=standard('#ad6048',.29);
    turned(g,[[0,-.72],[.54,-.72],[.66,-.67],[.70,-.50],[.72,.63],[.70,.69],[.65,.69],[.63,.62],[.60,-.51],[.52,-.58],[0,-.58]],glaze,true);
    path(g,[[.67,.41,0],[1.07,.39,0],[1.20,.12,0],[1.12,-.18,0],[.68,-.39,0]],.101,glaze);
  }else if(id==='can'){
    turned(g,[[0,-1],[.48,-1],[.57,-.86],[.58,-.73],[.58,.74],[.56,.85],[.49,.97],[0,.97]],standard('#879dae',.30,.56),true);
    ring(g,.49,.97,.028,steel);turned(g,[[0,.955],[.47,.955],[.47,.973],[0,.973]],steel);
    const tab=ring(g,.104,.991,.024,dark);tab.scale.x=.70;
  }else if(id==='candle'){
    const glass=standard('#79503c',.24,.13);
    turned(g,[[0,-.68],[.61,-.68],[.70,-.60],[.70,.55],[.67,.62],[.62,.62],[.60,.49],[0,.49]],glass,true);
    turned(g,[[0,.49],[.60,.49],[.60,.51],[0,.51]],ivory);
    path(g,[[0,.51,0],[.006,.58,0],[.022,.65,0]],.014,dark);
  }else if(id==='studio'){
    turned(g,[[0,-1.07],[.53,-1.07],[.62,-.97],[.62,.34],[.58,.47],[.36,.61],[.29,.68],[.29,.81],[0,.81]],standard('#96532b',.22,.15),true);
    turned(g,[[0,.72],[.34,.72],[.35,.77],[.35,1.06],[.32,1.10],[0,1.10]],dark);
    for(let i=0;i<56;i++){const a=i*2*Math.PI/56;box(g,.015,.27,.015,dark,.352*Math.sin(a),.91,.352*Math.cos(a),.002)}
  }else if(id==='cup'){
    turned(g,[[0,-1],[.39,-1],[.45,-.94],[.64,.73],[.63,.78],[0,.78]],standard('#b88c58',.92),true);
    turned(g,[[0,.74],[.65,.74],[.69,.76],[.69,.84],[.61,.85],[.58,.96],[.54,.98],[0,.98]],ivory);
    const sip=body(g,new T.SphereGeometry(1,20,8),dark,0,.984,.39);sip.scale.set(.105,.007,.033);
  }else if(id==='tube'){
    const tube=turned(g,[[0,-.86],[.37,-.86],[.56,-.65],[.65,.51],[.66,.88],[.64,.94],[0,.94]],standard('#c7a0a2',.57),true);
    const pos=tube.geometry.attributes.position;for(let i=0;i<pos.count;i++){const y=pos.getY(i);pos.setZ(i,pos.getZ(i)*Math.max(.055,.61-.29*(y+.75)))}tube.geometry.computeVertexNormals();
    box(g,1.28,.065,.08,standard('#ab8387'),0,.91,0,.018);
    turned(g,[[0,-1.11],[.36,-1.11],[.37,-1.08],[.37,-.84],[0,-.84]],ivory);
  }else if(id==='soap'){
    box(g,1.04,1.35,.66,standard('#768c88',.30),0,-.27,0,.17,true);
    turned(g,[[0,.38],[.24,.38],[.24,.58],[.19,.60],[0,.60]],dark);
    box(g,.11,.25,.11,dark,0,.68);box(g,.70,.11,.20,dark,.21,.82,0,.05);
  }else if(id==='tin'){
    turned(g,[[0,-.43],[.72,-.43],[.78,-.38],[.78,.24],[0,.24]],standard('#82908b',.37,.62),true);
    turned(g,[[0,.20],[.80,.20],[.81,.28],[.80,.39],[.74,.43],[0,.43]],steel);
    ring(g,.77,-.365,.018,steel);
  }else if(id==='mailer'||id==='carton'){
    const mail=id==='mailer',w=mail?2.05:1.02,h=mail?.83:1.87,d=mail?1.25:.69;
    const board=standard(mail?'#c29970':'#abc3ab',.95),edge=standard(mail?'#a87c50':'#79977c',.90);
    box(g,w,h,d,board,0,0,0,.025,true);
    if(mail){box(g,w+.035,.18,d+.045,board,0,h*.42,0,.023);box(g,.31,.12,.024,edge,0,h*.25,d/2,.016)}
    else{box(g,.36,.007,d,edge,0,h/2+.004,0,.002);box(g,.105,.07,.014,edge,0,h/2-.026,d/2,.008)}
  }else if(id==='coaster'){
    const cork=standard('#b68b58',1);
    const geom=new T.CylinderGeometry(.97,.97,.105,96);geom.rotateX(Math.PI/2);body(g,geom,cork,0,0,0,true);
    // Flecks use an original deterministic cork-grain texture.
    const canvas=document.createElement('canvas');canvas.width=canvas.height=192;const ctx=canvas.getContext('2d');ctx.fillStyle='#ead4ad';ctx.fillRect(0,0,192,192);
    let seed=3;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let j=0;j<3500;j++){ctx.fillStyle=rand()>.5?'#d0b38c':'#f8ead3';ctx.fillRect(rand()*192,rand()*192,1+rand()*2,.8+rand()*2)}
    cork.map=new T.CanvasTexture(canvas);cork.map.colorSpace=T.SRGBColorSpace;
  }else if(id==='card'){
    const stock=standard('#dfb89c',.98);
    for(const sign of [-1,1]){const panel=box(g,1.4,1.92,.021,stock,0,0,sign*.12,.009,true);panel.rotation.x=-sign*.12}
  }else throw Error('Unknown product geometry');
  return g;
}
