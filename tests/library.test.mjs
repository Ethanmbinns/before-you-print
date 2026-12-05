import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {library,productById} from '../src/product-library.js';

test('each of the twenty library choices ships a real preview and a WebGL-independent spin',async()=>{
  assert.equal(library.length,20);assert.equal(productById.size,20);
  assert.equal(new Set(library.map(item=>item.name)).size,20);
  for(const {id,photo} of library){
    const paths=['thumbs/'+id+'.webp',photo?'camera-spin.webp':'spins/'+id+'.webp'];
    for(const path of paths){
      const image=await readFile(new URL('../src/products/'+path,import.meta.url));
      assert.equal(image.toString('ascii',8,12),'WEBP',path);assert.ok(image.length>500,path);
    }
  }
});
