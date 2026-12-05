import test from 'node:test';
import assert from 'node:assert/strict';
import {tileBounds,spinPrompt} from '../src/spin-format.js';
import {projection,validCorners} from '../src/placement.js';
import {studioHandler} from '../src/openai-studio.mjs';

test('fifteen adjacent frame crops cover an odd-sized sheet exactly',()=>{
  const tiles=Array.from({length:15},(_,i)=>tileBounds(1619,971,i));
  assert.equal(tiles.reduce((n,[,,w,h])=>n+w*h,0),1619*971);
  assert.deepEqual(tiles[0].slice(0,2),[0,0]);assert.throws(()=>tileBounds(900,900,0));assert.throws(()=>tileBounds(1600,960,15));
});
test('projective mapping lands all four original corners and rejects crossed placements',()=>{
  const q=[[.15,.3],[.75,.14],[.8,.7],[.2,.84]],m=projection(q);
  assert.ok(validCorners(q));assert.equal(validCorners([q[0],q[2],q[1],q[3]]),false);
  [[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],i)=>{
    const k=m[6]*u+m[7]*v+1;
    assert.ok(Math.abs((m[0]*u+m[1]*v+m[2])/k-q[i][0])<1e-10);
    assert.ok(Math.abs((m[3]*u+m[4]*v+m[5])/k-q[i][1])<1e-10);
  });
});
const env={OPENAI_API_KEY:'contract-test',BYP_STUDIO_CODE:'contract-test-local-code'};
async function post(body,fetcher,code=env.BYP_STUDIO_CODE){
  const res={status(value){this.code=value;return this},json(body){this.body=body},setHeader(){}};
  await studioHandler(env,fetcher)({method:'POST',headers:{'x-studio-code':code,'content-type':'application/json'},body},res);
  return res;
}
test('one edit carries selected photo references and the exact fifteen-angle instruction',async()=>{
  const refs=['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAAIAAgBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAB//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8Af3//2Q=='];
  const result=await post({operation:'turntable',references:refs},async(url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/images/edits');
    const b=JSON.parse(options.body);assert.deepEqual(b.images.slice(0,-1),[{image_url:refs[0]}]);assert.match(b.images.at(-1).image_url,/^data:image\/png;base64,/);assert.ok(b.prompt.startsWith(spinPrompt));assert.equal(b.size,'2400x1440');assert.equal(b.n,1);
    return Response.json({data:[{b64_json:'dGVzdA=='}]});
  });
  assert.equal(result.code,200);
});
test('invalid or unauthorized spin requests make no paid call',async()=>{
  const deny=()=>assert.fail('provider called');
  for(const refs of [[],Array(5).fill('fake'),['https://example.com/test.jpg'],['data:image/png;base64,YQ==']])
    assert.equal((await post({operation:'turntable',references:refs},deny)).code,400);
  assert.equal((await post({operation:'print-art',brief:'Tide'},deny,'wrong')).code,403);
});
test('print art requests a transparent standalone graphic and handles provider failure',async()=>{
  const result=await post({operation:'print-art',brief:'Original tide mark'},async(url,options)=>{
    assert.match(url,/images\/generations$/);const body=JSON.parse(options.body);assert.equal(body.background,'transparent');assert.match(body.prompt,/Original tide mark/);
    return new Response('',{status:429});
  });assert.equal(result.code,502);
});
