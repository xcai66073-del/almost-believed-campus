import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from '../src/state.js';
let seq=0;
async function mount(initial){
 let stored=initial?JSON.stringify(initial):null,handler;
 const root={innerHTML:'',contains:()=>true,addEventListener:(n,fn)=>handler=fn};
 globalThis.localStorage={getItem:()=>stored,setItem:(k,v)=>stored=v};
 globalThis.document={body:{className:''},querySelector:q=>q==='#app'?root:null};
 globalThis.window={scrollTo(){},addEventListener(){}};
 const load=async()=>import(`../src/app.js?flow-audit=${++seq}`);await load();
 return {root,get state(){return JSON.parse(stored)},reload:load,click(a){assert.ok(root.innerHTML.includes(`data-a="${a}"`),`button ${a} exists`);handler({target:{closest:()=>({dataset:{a}})}})}};
}
test('首次进入和刚开始没有重做入口；有浏览进度后入口位于列表之后',async()=>{const h=await mount();assert.ok(!h.root.innerHTML.includes('data-a="restart"'));h.click('start');assert.ok(!h.root.innerHTML.includes('data-a="restart"'));h.click('ticket');h.click('t-back');assert.ok(h.root.innerHTML.indexOf('data-a="restart"')>h.root.innerHTML.indexOf('scenario-list'));const id=h.state.id;h.click('restart');assert.notEqual(h.state.id,id);assert.ok(!h.root.innerHTML.includes('data-a="restart"'));assert.ok(h.root.innerHTML.includes('已完成 0 / 2'));});
test('实习浏览、逐步返回和确认前反悔不会写入决定，刷新可恢复',async()=>{const h=await mount(fresh());for(const a of ['intern','i-apply','i-current','i-check','i-safe','i-back','i-back'])h.click(a);assert.equal(h.state.intern.step,'flow');assert.equal(h.state.intern.first,null);assert.equal(h.state.intern.risk,null);assert.equal(h.state.intern.done,false);await h.reload();assert.equal(h.state.intern.done,false);h.click('i-risk');assert.equal(h.state.intern.done,false);h.click('i-confirm');assert.equal(h.state.intern.risk,true);});
for(const i of [false,true])for(const t of [false,true])test(`完整流程及结束重做 实习风险=${i} 票务风险=${t}`,async()=>{const h=await mount();h.click('start');for(const a of ['intern','i-apply',i?'i-current':'i-official',i?'i-risk':'i-safe'])h.click(a);assert.equal(h.state.intern.first,null);assert.equal(h.state.intern.done,false);h.click('i-confirm');assert.ok(!h.root.innerHTML.includes('data-a="reveal"'));h.click('ticket');h.click(t?'t-third':'t-official');h.click(t?'t-risk':'t-safe');assert.equal(h.state.ticket.done,false);h.click('t-confirm');assert.equal(h.state.intern.risk,i);assert.equal(h.state.ticket.risk,t);h.click('reveal');assert.ok(h.root.innerHTML.indexOf('data-a="restart"')>h.root.innerHTML.indexOf('data-a="end"'));h.click('end');assert.ok(h.root.innerHTML.indexOf('data-a="restart"')>h.root.innerHTML.indexOf('data-a="thanks"'));h.click('thanks');const id=h.state.id;h.click('restart');assert.notEqual(h.state.id,id);assert.equal(h.state.intern.first,null);assert.equal(h.state.ticket.first,null);assert.equal(h.state.answer,null);assert.equal(h.state.rating,null);await h.reload();assert.ok(h.root.innerHTML.includes('已完成 0 / 2'));assert.ok(!h.root.innerHTML.includes('data-a="restart"'));});
test('两项测评可跳过也可填写，均不阻塞结束',async()=>{const s=fresh();for(const k of ['intern','ticket'])s[k]={...s[k],entered:true,first:'official',done:true,risk:false};s.page='end';s.ending=true;const h=await mount(s);h.click('answer-B');h.click('rate-4');assert.equal(h.state.answer,'B');assert.equal(h.state.rating,4);h.click('thanks');assert.ok(h.root.innerHTML.includes('测试完成'));});
for(const [story,path,confirm,warning,other] of [
 ['intern',['i-apply','i-current','i-risk'],'i-confirm','先别发身份证照片','先别给卖家转账'],
 ['ticket',['t-third','t-risk'],'t-confirm','先别给卖家转账','先别发身份证照片']
])test(story+' 仅最终确认后立即警示，不剧透另一篇',async()=>{
 const h=await mount(fresh());h.click(story);
 for(const step of path){
   if(step.endsWith('risk')){
     assert.match(h.root.innerHTML,/<mark>/);
     assert.equal(h.root.innerHTML.match(/class="primary choice"/g)?.length,2)
   }
   h.click(step);assert.ok(!h.root.innerHTML.includes('role="alert"'))
 }
 h.click(confirm);
 assert.ok(h.root.innerHTML.includes('role="alert"')&&h.root.innerHTML.includes(warning));
 assert.ok(!h.root.innerHTML.includes(other));assert.equal(h.state[story].risk,true);
 await h.reload();assert.ok(h.root.innerHTML.includes(warning))
})
