import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {library,productById} from '../src/product-library.js';
import {photoProfiles} from '../src/photo-profiles.js';
import {libraryCorners} from '../src/library-placement.js';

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
      assert.equal(profile[side].length,15,id);
      assert.ok(profile[side][face],id);
      assert.equal(profile[opposite][face],null,id);
      for(const width of [120,1200])for(let i=0;i<15;i++){
        const q=libraryCorners(profile,i,side,{width,height:300},{x:42,y:-38,scale:100});
        if(profile[side][i])assert.ok(q.flat().every(v=>Number.isFinite(v)&&v>=0&&v<=1),id+' '+i);
        else assert.equal(q,null);
      }
    }
  }
});
