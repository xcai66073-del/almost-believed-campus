import {config} from './config.js';
export const cloudEnabled = Boolean(config.endpoint);
const key = 'almost-believed:' + config.campaign;
const prefix = key + ':pending:';
const pending = new Map();
let running;
let notify;
export function read() {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function snapshot(s) {
  const story = ({entered,first,risk,done}) => ({entered,first,risk,done});
  const {id,token,started,revision,ending,answer,rating} = s;
  return {id,token,started,revision,ending,answer,rating,campaign:config.campaign,
    intern:story(s.intern),ticket:story(s.ticket)};
}
if (cloudEnabled) {
  try {
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(prefix)) continue;
      const item = JSON.parse(localStorage.getItem(k));
      if (item && prefix+item.id===k) pending.set(item.id,item);
    }
  } catch { /* Memory remains available when storage is restricted. */ }
}
export function persist(s) {
  s.revision++;
  const item = cloudEnabled && snapshot(s);
  if (item) pending.set(item.id,item);
  try {
    if (item) localStorage.setItem(prefix+s.id,JSON.stringify(item));
    localStorage.setItem(key,JSON.stringify(s));
    return true;
  } catch { return false; }
}
async function drain() {
  const failed = new Set();
  while (true) {
    const item = [...pending.values()].find(x=>!failed.has(x));
    if (!item) break;
    try {
      const res = await fetch(config.endpoint,{method:'POST',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(item),
        keepalive:true,signal:AbortSignal.timeout(12000)});
      const receipt = await res.json();
      if (!res.ok || receipt.ok!==true || receipt.id!==item.id || receipt.revision!==item.revision)
        throw Error('unconfirmed');
      if (pending.get(item.id)===item) {
        pending.delete(item.id);
        try {
          const k=prefix+item.id;
          if (JSON.parse(localStorage.getItem(k))?.revision===item.revision) localStorage.removeItem(k);
        } catch { /* A durable copy can safely be retried. */ }
      }
    } catch { failed.add(item); }
  }
}
export function sync(s,status) {
  if (!cloudEnabled) { status('演示模式 · 仅保存在本机，未上传'); return; }
  notify=status;
  if (!pending.has(s.id) && s.revision>0) pending.set(s.id,snapshot(s));
  status('正在同步匿名记录…');
  if (!running) running=drain().finally(()=>{
    running=null;
    notify(pending.size?'仍有记录未获云端确认 · 点击重试':'匿名记录已同步到云端');
  });
  return running;
}
export function download(name,blob) {
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
