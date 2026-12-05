import test from 'node:test';
import assert from 'node:assert/strict';
import {makeAllowance,meteredRequest} from '../src/spin-allowance.mjs';

function ledger(){
  let value={version:1,entries:[]},revision=1,now=Date.UTC(2026,11,31);
  const allowance=makeAllowance({
    async read(){return {value:structuredClone(value),etag:String(revision)}},
    async replace(etag,next){if(etag!==String(revision))return false;revision++;value=next;return true}
  },()=>now);
  return {allowance,tick:days=>{now+=days*86400000},value:()=>value};
}
test('parallel visitors share one allowance across a calendar rollover and usage refunds only their own hold',async()=>{
  const {allowance,tick,value}=ledger();
  const attempts=await Promise.allSettled(Array.from({length:8},()=>allowance.reserve('turntable')));
  const held=attempts.filter(v=>v.status==='fulfilled'&&v.value).map(v=>v.value);
  assert.equal(held.length,4);assert.equal(value().entries.length,4);
  tick(1);assert.equal(await allowance.reserve('turntable'),null);
  await allowance.settle(held[0],14);assert.equal(value().entries[0].cents,14);
  assert.ok(await allowance.reserve('turntable'));tick(33);assert.equal(await allowance.status(),'ready');
});
test('no paid call when the store fails or the limit is reached; incomplete usage retains its full hold',async()=>{
  for(const [reserve,status] of [[async()=>{throw Error()},503],[async()=>null,429]]) {
    assert.equal((await meteredRequest({reserve},'turntable',()=>assert.fail('paid call'))()).status,status);
  }
  const {allowance,value}=ledger();
  const request=payload=>meteredRequest(allowance,'turntable',async()=>Response.json(payload))('https://api.openai.com/v1/images/edits',{});
  await request({});assert.equal(value().entries[0].cents,150);
  await request({usage:{input_tokens:2000,output_tokens:5000}});assert.equal(value().entries[1].cents,22);
});
