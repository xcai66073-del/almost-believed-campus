export const fresh = () => ({id:crypto.randomUUID(),token:Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join(''),started:new Date().toISOString(),intern:{entered:false,first:null,risk:null,done:false,step:'job'},ticket:{entered:false,first:null,risk:null,done:false,step:'event'},ending:false,answer:null,rating:null,page:'home',revision:0});
export function choose(s,story,first){ if(s[story].first===null)s[story].first=first; }
export function finish(s,story,risk){if(!s[story].done){s[story].risk=risk;s[story].done=true;} }
export const ready=s=>s.intern.done&&s.ticket.done;
export function feedback(s){const n=Number(s.intern.risk)+Number(s.ticket.risk);return n===0?'两次重要决定，你都留出了核实的时间。':n===2?'两次决定，都走到了需要停下来核实的节点。':s.intern.risk?'实习的机会，让你少了一次核实。票务的决定，你停下来确认了。':'实习的决定，你先核实了。演出的期待，让你少了一次确认。';}

// 浏览状态与已确认决定分离：返回、展开和刷新不能产生答案。
export function browseTicket(s,view){
 const x=s.ticket;if(x.done)return;
 x.pending=null;
 if(view==='sources'){x.step='sources';x.draftSource=null;}
 if(view==='third'){x.step='transfer';x.draftSource='third';}
 if(view==='official'){x.step='official';x.draftSource='official';}
 if(view==='check'){x.step='official';x.draftSource='third';}
}
export function prepareTicket(s,risk){
 const x=s.ticket;if(x.done)return false;
 if(risk && x.step!=='transfer'||!risk && x.step!=='official')return false;
 x.pending={source:risk?'third':x.draftSource||'official',risk,from:x.step};
 x.step='confirm';return true;
}
export function confirmTicket(s){
 const x=s.ticket;if(x.done||x.step!=='confirm'||!x.pending)return false;
 const {source,risk}=x.pending;
 if(!['third','official'].includes(source)||typeof risk!=='boolean'||risk&&source!=='third')return false;
 choose(s,'ticket',source);finish(s,'ticket',risk);x.pending=null;return true;
}
export function backTicket(s){
 const x=s.ticket;if(x.done||x.step==='event'||x.step==='sources')return false;
 if(x.step==='official'&&x.draftSource==='third'){x.step='transfer';}
 else if(x.step==='confirm'){x.step=x.pending?.from||'event';x.pending=null;}
 else if(x.step==='sources')x.step='event';
 else {x.step='event';x.draftSource=null;x.pending=null;}
 return true;
}

export const hasProgress=s=>Boolean(s&&(s.intern.entered||s.ticket.entered||s.intern.done||s.ticket.done));
export function browseIntern(s,view){
 const x=s.intern;if(x.done)return;x.pending=null;
 if(view==='chat'||view==='apply')x.step=view;
 if(view==='current'){x.step='flow';x.draftSource='current';}
 if(view==='official'){x.step='official';x.draftSource='official';}
 if(view==='check'){x.step='official';x.draftSource='current';}
}
export function prepareIntern(s,risk){
 const x=s.intern;if(x.done||(risk?x.step!=='flow':x.step!=='official'))return false;
 x.pending={source:risk?'current':x.draftSource||'official',risk,from:x.step};x.step='confirm';return true;
}
export function confirmIntern(s){
 const x=s.intern;if(x.done||x.step!=='confirm'||!x.pending)return false;
 const {source,risk}=x.pending;
 if(!['current','official'].includes(source)||typeof risk!=='boolean'||risk&&source!=='current')return false;
 choose(s,'intern',source);finish(s,'intern',risk);x.pending=null;return true;
}
export function backIntern(s){
 const x=s.intern;if(x.done||x.step==='job')return false;
 if(x.step==='confirm'){x.step=x.pending?.from||'apply';x.pending=null;}
 else x.step=({chat:'job',apply:'job',flow:'apply',official:x.draftSource==='current'?'flow':'apply'})[x.step]||'job';
 return true;
}
