import {config} from './config.js';
const key='almost-believed:'+config.campaign;
export function read(){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
let sending=false,again=false;
export function persist(s){s.revision++;try{localStorage.setItem(key,JSON.stringify(s));return true}catch{return false}}
export async function sync(s,status){if(!config.endpoint){status('演示模式 · 仅保存在本机，未上传');return;} if(sending){again=true;return;}sending=true;const snapshot=JSON.parse(JSON.stringify(s));status('正在上传匿名记录…');try{const r=await fetch(config.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({campaign:config.campaign,...snapshot})});if(!r.ok)throw Error();status('匿名记录已上传');}catch{status('数据未上传 · 本机已保留，点击重试');}finally{sending=false;if(again){again=false;sync(s,status)}}}
export function download(name,blob){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
