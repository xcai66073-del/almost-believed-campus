// Public entry point. Only the server calls the database RPC.
const site = 'https://xcai66073-del.github.io';
const campaigns = new Set(['course-test-v1', 'course-live-v1']);
const cors = {
  'Access-Control-Allow-Origin': site,
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
};
const json = (status:number, data:object) => Response.json(data,{status,headers:cors});
type Story = {entered:boolean,first:string|null,risk:boolean|null,done:boolean};
function story(value:Story, choices:string[]) {
  if (!value || typeof value.entered !== 'boolean' || typeof value.done !== 'boolean') return null;
  const {entered,first,risk,done}=value;
  if (first!==null && !choices.includes(first)) return null;
  if (risk!==null && typeof risk!=='boolean') return null;
  if (done!==(risk!==null) || (first!==null)!==done || (done&&!entered) || (risk&&first==='official')) return null;
  return {entered,first,risk,done};
}
async function readBody(req:Request) {
  const reader = req.body?.getReader();
  if (!reader) throw Error('empty');
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let size=0, text='';
  while (true) {
    const {done,value}=await reader.read();
    if(done) break;
    size+=value.byteLength;
    if(size>4096){await reader.cancel();throw Error('large');}
    text+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(text+decoder.decode());
}
Deno.serve(async req=>{
  if(req.headers.get('origin')!==site) return json(403,{error:'origin'});
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST') return json(405,{error:'method'});
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json') return json(415,{error:'type'});
  let p;
  try {p=await readBody(req);} catch(e){return json(e instanceof Error && e.message==='large'?413:400,{error:'body'});}
  if(!p || !campaigns.has(p.campaign) ||
     !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(p.id) ||
     typeof p.token!=='string' || !/^[a-f0-9]{64}$/.test(p.token) ||
     !Number.isSafeInteger(p.revision) || p.revision<1 || p.revision>100000 ||
     typeof p.started!=='string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(p.started) ||
     !Number.isFinite(Date.parse(p.started))) return json(400,{error:'session'});
  const intern=story(p.intern,['official','current']), ticket=story(p.ticket,['official','third']);
  if(!intern||!ticket||typeof p.ending!=='boolean'||(p.ending&&!(intern.done&&ticket.done)) ||
     ![null,'A','B','C'].includes(p.answer) || !(p.rating===null||Number.isInteger(p.rating)&&p.rating>=1&&p.rating<=5) ||
     (!p.ending&&(p.answer!==null||p.rating!==null))) return json(400,{error:'choices'});
  try {
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(p.token));
    const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    const url=Deno.env.get('SUPABASE_URL');
    const secret=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
    const key=secret || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url||!key) return json(503,{error:'configuration'});
    const res=await fetch(url+'/rest/v1/rpc/campus_record_session',{
      method:'POST', headers:{apikey:key,...(secret ? {} : {Authorization:'Bearer '+key}),'Content-Type':'application/json'},
      body:JSON.stringify({p_id:p.id,p_hash:hash,p_campaign:p.campaign,p_data:{
        started:p.started,revision:p.revision,intern,ticket,ending:p.ending,answer:p.answer,rating:p.rating}})
    });
    if(!res.ok){
      const reason=(await res.json()).message;
      if(reason==='forbidden') return json(403,{error:'session'});
      if(reason==='rate_session'||reason==='rate_global') return json(429,{error:'rate'});
      if(['first_locked','entered_locked','final_locked','ending_locked','revision_conflict'].includes(reason))
        return json(409,{error:'conflict'});
      return json(503,{error:'storage'});
    }
    return json(200,{ok:true,id:p.id,revision:p.revision});
  } catch {return json(503,{error:'storage'});}
});
