import test from 'node:test';
import assert from 'node:assert/strict';
import {studioHandler} from '../src/openai-studio.mjs';

const local={OPENAI_API_KEY:'fixture-only',BYP_STUDIO_CODE:'local-contract-test-only'};
const request={method:'POST',headers:{'content-type':'application/json','x-studio-code':local.BYP_STUDIO_CODE},body:{operation:'illustrate',brief:'Bitter-orange leaves'}};
async function run(handler,req=request){
  const out={status(n){this.code=n;return this},json(v){this.value=v},setHeader(){}};
  await handler(req,out);return out;
}
const review={...request,body:{operation:'review',brief:'Preserve the artwork',art:'data:image/jpeg;base64,YQ==',choices:[{id:'bottle',label:'Change bottle'}]}};
test('public capability and access gates make no external request',async()=>{
  const handler=studioHandler({},()=>assert.fail('unexpected call'));
  assert.deepEqual((await run(handler,{method:'GET'})).value,{available:false});assert.equal((await run(handler)).code,503);
  assert.equal((await run(studioHandler(local,()=>assert.fail('unexpected call')),{...request,headers:{}})).code,403);
});
test('image request uses bounded size, quality and count, and only returns image data',async()=>{
  const handler=studioHandler(local,async(url,opt)=>{assert.match(url,/\/images\/generations$/);let data=JSON.parse(opt.body);assert.equal(data.n,1);assert.equal(data.size,'1536x768');assert.equal(data.quality,'low');return Response.json({data:[{b64_json:'YQ=='}]})});
  assert.deepEqual((await run(handler)).value,{art:'data:image/webp;base64,YQ=='});
});
test('review carries visual input, disables storage and limits the proposed choice',async()=>{
  const answer={choice:'bottle',observation:'The centre is readable.',revision:'Increase the descriptor contrast.'};
  const handler=studioHandler(local,async(url,opt)=>{assert.match(url,/\/responses$/);const data=JSON.parse(opt.body);assert.equal(data.store,false);assert.equal(data.input[0].content[1].type,'input_image');assert.deepEqual(data.text.format.schema.properties.choice.enum,['bottle']);return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(answer)}]}]})});
  assert.deepEqual((await run(handler,review)).value,answer);
});
test('unsupported physical claims or an unknown choice are withheld',async()=>{
  for(const answer of [{choice:'bottle',observation:'Add 5 mm',revision:'Rework the edge'},{choice:'made-up',observation:'Readable',revision:'Keep it'}]){
    const handler=studioHandler(local,async()=>Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(answer)}]}]}));
    assert.equal((await run(handler,review)).code,502);
  }
});
test('bad brief, image and choices fail before calling a provider; upstream errors are redacted',async()=>{
  const reject=studioHandler(local,()=>assert.fail('unexpected call'));
  for(const body of [{...review.body,brief:''},{...review.body,art:'http://example.com/image'},{...review.body,choices:[]}]){
    assert.equal((await run(reject,{...request,body})).code,400);
  }
  const fail=studioHandler(local,async()=>new Response('private provider details',{status:429}));
  const out=await run(fail);assert.equal(out.code,502);assert.ok(!JSON.stringify(out.value).includes('private provider details'));
});
