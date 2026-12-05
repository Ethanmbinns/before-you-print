import test from 'node:test';
import assert from 'node:assert/strict';
import {checkRegistration,jpegReference} from '../src/spin-registration.mjs';
import {studioHandler} from '../src/openai-studio.mjs';
const records=()=>Array.from({length:15},(_,index)=>({index,visibility:index<4?'visible':'hidden',corners:index<4?[320,280,620,260,600,500,330,520]:[],angle:index*24}));
test('tracks observed angles by index and omits uncertain or reverse surfaces',()=>{
  const frames=checkRegistration(records().reverse());
  assert.equal(frames[3].angle,72);assert.deepEqual(frames[7],{visibility:'hidden',angle:168});
  assert.deepEqual(frames[0].corners[0],[.32,.28]);assert.throws(()=>checkRegistration(records().slice(0,14)));
  const collapsed=records();collapsed[2].corners.fill(101);assert.equal(checkRegistration(collapsed)[2].visibility,'review');
  collapsed[2].index=1;assert.throws(()=>checkRegistration(collapsed));
});
const jpeg='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAAIAAgBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAB//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8Af3//2Q==';
async function call(body,fetcher,method='POST'){
  const res={setHeader(){},status(n){this.code=n;return this},json(body){this.body=body;return this}};
  const allowance={status:async()=>'ready',reserve:async()=>'fixture',settle:async()=>{}};
  await studioHandler({OPENAI_API_KEY:'test-only',BYP_PUBLIC_SPINS:'true'},fetcher,allowance)({method,body,headers:{'content-type':'application/json'}},res);return res;
}
test('the guest adapter bounds decoded JPEG dimensions and rejects truncated headers',()=>{
  assert.ok(jpegReference(jpeg));
  assert.equal(jpegReference(jpeg,230000,7),false);
  assert.equal(jpegReference('data:image/jpeg;base64,/9j/////////////////////////////'),false);
});
test('public visitors can align a sheet, with no access to the private studio or arbitrary requests',async()=>{
  const deny=()=>assert.fail('unexpected request');
  assert.deepEqual((await call(null,deny,'GET')).body,{available:false,publicSpins:true,allowance:'ready'});
  for(const op of ['review','print-art','illustrate'])assert.equal((await call({operation:op},deny)).code,403);
  assert.equal((await call({operation:'align-turntable',anchor:jpeg,views:[jpeg]},deny)).code,400);
  const response=await call({operation:'align-turntable',anchor:jpeg,views:Array(15).fill(jpeg)},async(url,r)=>{
    assert.match(url,/\/responses$/);const data=JSON.parse(r.body);assert.equal(data.store,false);
    assert.equal(data.input[0].content.filter(c=>c.type==='input_image').length,16);
    return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify({frames:records()})}]}]});
  });assert.equal(response.code,200);assert.equal(response.body.frames.length,15);assert.equal(response.body.frames[5].angle,0);assert.equal(response.body.frames[0].angle,96);
});
