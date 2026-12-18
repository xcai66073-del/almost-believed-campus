import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from '../src/state.js';
import {config} from '../src/config.js';

test('离线重做、重开页面后两轮分别补传，只有匹配回执才显示云端成功', async()=>{
  config.endpoint='https://test.invalid/record';
  config.campaign='course-test-v1';
  globalThis.localStorage={
    getItem(k){return this[k]??null},setItem(k,v){this[k]=v},removeItem(k){delete this[k]}
  };
  let api=await import('../src/data.js?first');
  let message; const status=m=>message=m;
  globalThis.fetch=async()=>{throw Error('offline')};
  const a=fresh(),b=fresh();
  api.persist(a);await api.sync(a,status);
  api.persist(b);await api.sync(b,status);
  assert.match(message,/未获云端确认/);
  api=await import('../src/data.js?reload');
  assert.equal(api.read().id,b.id);
  globalThis.fetch=async()=>Response.json({ok:true});
  await api.sync(b,status);assert.match(message,/未获云端确认/);
  const received=[];
  globalThis.fetch=async(_,opts)=>{
    const p=JSON.parse(opts.body);received.push(p.id);
    return Response.json({ok:true,id:p.id,revision:p.revision});
  };
  await api.sync(b,status);
  assert.deepEqual(new Set(received),new Set([a.id,b.id]));
  assert.equal(Object.keys(localStorage).filter(k=>k.includes(':pending:')).length,0);
  assert.match(message,/已同步到云端/);
});
