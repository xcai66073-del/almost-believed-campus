import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from '../src/state.js';
test('匿名函数校验请求、清理字段，并在数据库成功后返回回执', async()=>{
  let handler, rpc, dbStatus=204;
  globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://test.invalid':k==='SUPABASE_SERVICE_ROLE_KEY'?'stub':undefined},serve:f=>handler=f};
  await import('../supabase/functions/record/index.ts');
  globalThis.fetch=async(_,o)=>{rpc=JSON.parse(o.body);return new Response(dbStatus===204?null:'{"message":"rate_session"}',{status:dbStatus})};
  const p={...fresh(),revision:1,campaign:'course-test-v1'};
  const send=(body,origin='https://xcai66073-del.github.io')=>handler(new Request('https://test.invalid/record',{
    method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)}));
  assert.equal((await send(p,'https://example.org')).status,403);
  assert.equal((await send({...p,rating:5})).status,400);
  assert.equal((await send({...p,campaign:'demo-v1'})).status,400);
  assert.equal((await send({...p,extra:'x'.repeat(4100)})).status,413);
  assert.deepEqual(await (await send(p)).json(),{ok:true,id:p.id,revision:1});
  assert.notEqual(rpc.p_hash,p.token);assert.equal(rpc.p_data.token,undefined);
  assert.equal(rpc.p_data.intern.step,undefined);
  dbStatus=429;assert.equal((await send(p)).status,429);
});
