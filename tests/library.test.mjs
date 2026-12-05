import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {library,productById} from '../src/product-library.js';
import {photoProfiles} from '../src/photo-profiles.js';
import {libraryPlacement} from '../src/library-placement.js';

test('each of the twenty library choices ships a real preview and a WebGL-independent spin',async()=>{
  assert.equal(library.length,20);assert.equal(productById.size,20);
  assert.equal(new Set(library.map(item=>item.name)).size,20);
  for(const {id} of library){
    const paths=['thumbs/'+id+'.webp',id==='camera'?'camera-spin.webp':'spins/'+id+'.webp'];
    if(id==='shirt')paths.push('spins/shirt-graphite.webp','spins/shirt-sage.webp');
    for(const path of paths){
      const image=await readFile(new URL('../src/products/'+path,import.meta.url));
      assert.equal(image.toString('ascii',8,12),'WEBP',path);assert.ok(image.length>500,path);
    }
  }
});

test('photographic products register front and back artwork to visible surfaces',()=>{
  for(const {id} of library){
    const profile=photoProfiles[id];
    for(const [side,opposite] of [['front','back'],['back','front']]){
      const face=side==='front'?0:profile.backView;
      assert.equal((profile.wall||profile[side]).length,15,id);
      const image={width:300,height:300},settings={x:0,y:0,scale:84};
      assert.ok(libraryPlacement(profile,face,side,image,settings),id);
      assert.equal(libraryPlacement(profile,face,opposite,image,settings),null,id);
      for(const width of [120,1200])for(let i=0;i<15;i++){
        const print=libraryPlacement(profile,i,side,{width,height:300},{x:42,y:-38,scale:100});
        if(print)assert.ok(print.corners.flat().every(v=>Number.isFinite(v)&&v>=0&&v<=1),id+' '+i);
      }
    }
  }
});

test('the coaster print narrows across the photographed front and stays off its reverse',()=>{
  const p=photoProfiles.coaster,ink={width:400,height:300},style={x:0,y:0,scale:84};
  const frames=Array.from({length:15},(_,i)=>libraryPlacement(p,i,'front',ink,style)?.corners);
  assert.deepEqual(frames.flatMap((q,i)=>q?[i+1]:[]),[1,2,3,4,5,13,14,15]);
  const widths=frames.slice(0,5).map(q=>q[1][0]-q[0][0]);
  assert.ok(widths.every((w,i)=>w>0&&(!i||w<widths[i-1])));
  // Measured bounds of the exposed cork face in photo four, excluding the rim.
  for(const [x,y] of frames[3]){assert.ok(x>41/150&&x<93/150);assert.ok(y>.15&&y<.85)}
  for(let i=0;i<15;i++)assert.equal(Boolean(libraryPlacement(p,i,'back',ink,style)),!frames[i]);
});

test('a cylindrical label shows only its visible artwork when its centre passes the silhouette',()=>{
  const p=photoProfiles.can,ink={width:800,height:300},settings={x:0,y:0,scale:100};
  const print=libraryPlacement(p,4,'front',ink,settings);
  const [start,end,left,right]=print.arc;
  assert.ok((start+end)/2 < -Math.PI/2);
  assert.equal(left,-1);
  assert.ok(right>left&&right<0);
  assert.ok((Math.asin(left)-start)/(end-start)>0);
  assert.equal(libraryPlacement(p,7,'front',ink,settings),null);
  assert.equal(libraryPlacement(p,4,'front',ink,{...settings,scale:25,x:-48}),null);
});
