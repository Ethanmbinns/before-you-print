import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {assess,alternatives,applyEdition,checkCatalogue,validEdition} from '../src/fit.js';
const read=k=>JSON.parse(fs.readFileSync(new URL('../src/'+k+'.json',import.meta.url)));
const catalogue=read('bottle'), bottles=catalogue.items,[short,tall,mini,taper]=bottles,[die]=read('print').items,art={width:110,height:52};
test('4 mm overhang and correct compatible bottle',()=>{assert.equal(assess(short,die,art).heightExcess,4);assert.deepEqual(alternatives(bottles,die,art,short.id).map(i=>i.id),[tall.id]);assert.equal(assess(tall,die,art).state,'pass')});
test('wrap width reserves seam gap',()=>{let r=assess(mini,die,art);assert.ok(r.widthExcess>12);assert.equal(r.state,'fail')});
test('exact height passes and undersized art fails',()=>{assert.equal(assess({...short,wall:52},die,art).state,'pass');assert.equal(assess(tall,die,{width:109,height:52}).artMismatch,true)});
test('unknown shapes, null, NaN and negative measurements stay unknown',()=>{for(const b of [taper,null,{...short,wall:0},{...short,gap:-1},{...short,diameter:NaN}])assert.equal(assess(b,die,art).state,'unknown')});
test('editions are bounded independent snapshots',()=>{const v=applyEdition(catalogue,'55.5');assert.equal(v.items[0].wall,55.5);assert.equal(catalogue.items[0].wall,48);assert.equal(v.revision,'FB-SAMPLE-55.5');for(const bad of ['NaN','91','19','-25','90.1','48.25','<'])assert.equal(validEdition(bad),false);assert.throws(()=>applyEdition(catalogue,'91'));assert.throws(()=>applyEdition(read('print'),'52'))});
test('rejects duplicate or malformed supplier entries and incorrect units',()=>{for(const broken of [{...catalogue,unit:'inch'},{...catalogue,items:[short,short]},{}])assert.throws(()=>checkCatalogue(broken,'bottle'));assert.equal(checkCatalogue(catalogue,'bottle').revision,'FB-01')});

