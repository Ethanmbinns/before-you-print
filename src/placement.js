// Project a unit square onto four ordered corners in image coordinates.
export function projection(q) {
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q;
  const dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2;
  const dx=x0-x1+x2-x3,dy=y0-y1+y2-y3,k=dx1*dy2-dx2*dy1;
  const g=(dx*dy2-dx2*dy)/k,h=(dx1*dy-dx*dy1)/k;
  return [x1-x0+g*x1,x3-x0+h*x3,x0,y1-y0+g*y1,y3-y0+h*y3,y0,g,h,1];
}
export function validCorners(q, minimumArea = .001) {
  return q.every(([x,y],i)=>{
    const b=q[(i+1)%4],c=q[(i+2)%4];
    return x>=0&&x<=1&&y>=0&&y<=1&&(b[0]-x)*(c[1]-b[1])-(b[1]-y)*(c[0]-b[0])>minimumArea;
  });
}
// Resample only the part of the original artwork facing the camera. Preview
// and PNG export use the same texture and the same per-view quadrilateral.
const curvedTextures = new WeakMap();
export function printTexture(artwork, arc) {
  if (!arc) return artwork;
  let cache = curvedTextures.get(artwork);
  if (!cache) { cache = new Map(); curvedTextures.set(artwork, cache); }
  const key = arc.join(',');
  if (cache.has(key)) return cache.get(key);
  const [start, end, left, right] = arc;
  const texture = document.createElement('canvas');
  texture.width = Math.max(1, Math.ceil(Math.min(768, artwork.width) * (right-left) / (end-start)));
  texture.height = Math.min(768, artwork.height);
  const ctx = texture.getContext('2d');
  function sourceX(x) {
    const sine = Math.max(-1, Math.min(1, left + (right-left) * x / texture.width));
    return artwork.width * Math.max(0, Math.min(1, (Math.asin(sine)-start) / (end-start)));
  }
  let first = sourceX(0);
  for (let x = 0; x < texture.width; x++) {
    const last = sourceX(x+1);
    ctx.drawImage(artwork, first, 0, last-first, artwork.height, x, 0, 1, texture.height);
    first = last;
  }
  if (cache.size >= 16) cache.delete(cache.keys().next().value);
  cache.set(key, texture);
  return texture;
}
export function cssProjection(q,w,h) {
  const [a,b,c,d,e,f,g,k]=projection(q.map(([x,y])=>[x*w,y*h]));
  // The overlay is 100 CSS pixels square before its projective transform.
  return 'matrix3d('+[a/100,d/100,0,g/100,b/100,e/100,0,k/100,0,0,1,0,c,f,0,1].join(',')+')';
}
export function mappedImage(photo,ink,corners,finish='normal') {
  const canvas=document.createElement('canvas');canvas.width=photo.width; canvas.height=photo.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(photo,0,0);
  const base=ctx.getImageData(0,0,canvas.width,canvas.height);
  const sw=ink.width,sh=ink.height;
  const source=document.createElement('canvas');source.width=sw;source.height=sh;
  const sc=source.getContext('2d');sc.drawImage(ink,0,0);const pixels=sc.getImageData(0,0,sw,sh).data;
  const [a,b,c,d,e,f,g,h]=projection(corners.map(([x,y])=>[x*canvas.width,y*canvas.height]));
  const xs=corners.map(p=>p[0]*canvas.width),ys=corners.map(p=>p[1]*canvas.height);
  for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++)for(let x=Math.floor(Math.min(...xs));x<Math.ceil(Math.max(...xs));x++){
    const xx=x+.5,yy=y+.5,p=a-g*xx,q=b-h*xx,r=d-g*yy,s=e-h*yy,t=xx-c,v=yy-f,k=p*s-r*q;
    const u=(t*s-v*q)/k,w=(p*v-r*t)/k;
    if(!(u>=0&&u<1&&w>=0&&w<1))continue;
    const src=4*(Math.floor(w*sh)*sw+Math.floor(u*sw)),dst=4*(y*canvas.width+x),alpha=pixels[src+3]/255;
    const dstAlpha=base.data[dst+3]/255,outAlpha=alpha+dstAlpha*(1-alpha);
    if(outAlpha===0)continue;
    for(let ch=0;ch<3;ch++){
      const paper=base.data[dst+ch],pigment=pixels[src+ch];
      const mixed=finish==='multiply'?pigment*((1-dstAlpha)+dstAlpha*paper/255):pigment;
      base.data[dst+ch]=(mixed*alpha+paper*dstAlpha*(1-alpha))/outAlpha;
    }
    base.data[dst+3]=outAlpha*255;
  }
  ctx.putImageData(base,0,0);return canvas;
}
