import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {f34Evaluate as backendEval} from './backend/care-well-lobby/engine-391.ts';
const root=path.dirname(new URL(import.meta.url).pathname);
const db={cw4_sessions:[],cw4_members:[],cw4_teams:[]};let handler;let requests=0;
globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'http://mockdb.local':'synthetic-only'},serve:f=>handler=f};
const realFetch=globalThis.fetch;globalThis.fetch=async(input,opt={})=>{
 const u=new URL(input);if(u.hostname!=='mockdb.local')return realFetch(input,opt);
 const name=u.pathname.split('/').slice(3).join('/'),arr=db[name];if(!arr)throw Error(name);const method=opt.method||'GET',body=opt.body?JSON.parse(opt.body):{};
 const filters=[...u.searchParams].filter(([k,v])=>v.startsWith('eq.'));const matches=r=>filters.every(([k,v])=>String(r[k])===v.slice(3));
 let result=[];
 if(method==='POST'){
  if(name==='cw4_sessions')Object.assign(body,{id:randomUUID(),code:randomBytes(6).toString('hex').toUpperCase(),phase:'lobby',phase_revision:0,created_at:new Date().toISOString(),expires_at:new Date(Date.now()+86400000).toISOString(),closeout_note:null,completed_at:null});
  if(name==='cw4_members'){if(arr.some(x=>x.session_id===body.session_id&&x.table_no===body.table_no&&x.seat_no===body.seat_no))return Response.json({error:'duplicate'},{status:409});Object.assign(body,{id:randomUUID(),acknowledged_phase:null,last_seen_at:null,last_poll_at:null,late_admitted:false});}
  if(name==='cw4_teams'){if(arr.some(x=>x.session_id===body.session_id&&x.table_no===body.table_no))return Response.json({error:'duplicate'},{status:409});Object.assign(body,{futures:[],picks:{},horizons:{},revision:0,owner_overrides:{},commitments:{},reserve_choice:null});}
  arr.push(body);result=[body];
 }else if(method==='PATCH'){result=arr.filter(matches);for(const r of result)Object.assign(r,body);}
 else result=arr.filter(matches);
 if(u.searchParams.get('order'))result=[...result].sort((a,b)=>(a.table_no-b.table_no)||(a.seat_no-b.seat_no));
 const fields=u.searchParams.get('select');if(fields)result=result.map(r=>Object.fromEntries(fields.split(',').filter(k=>k in r).map(k=>[k,r[k]])));
 return Response.json(result);
};
await import('./backend/care-well-lobby/index.ts');
async function call(action,body={},expected=200){requests++;const r=await handler(new Request('http://test.local/function',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body,engineVersion:'3.9.2-balance'})}));const data=await r.json();assert.equal(r.status,expected,action+': '+JSON.stringify(data));return data}

import vm from "node:vm";
function createContext(){
 const node=()=>({innerHTML:'',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},insertAdjacentHTML(){},append(){},remove(){}});
 const app=node();const storage={getItem(){return null},setItem(){},removeItem(){}};
 const sandbox={console,crypto,URL,URLSearchParams,TextEncoder,Date,setTimeout,clearTimeout,setInterval,clearInterval,localStorage:storage,sessionStorage:storage,location:{href:'http://local/',search:'',hash:'',pathname:'/'},document:{getElementById:(id)=>id==='app'?app:null,querySelector:()=>null,querySelectorAll:()=>[],documentElement:node(),body:node(),createElement:node},scrollTo(){},Blob};
 sandbox.window=sandbox;sandbox.globalThis=sandbox;return vm.createContext(sandbox)
}
const ctx=createContext();
for(const f of ['config.js','design-moments.js','design-ui.js','asset-bundle.js','app.js']){
 let src=await fs.readFile(path.join(root,f),'utf8');if(f==='app.js')src=src.replace(/render\(\);\s*xpJoinFromURL46\(\);\s*xpPrivateAdmissionA32\(\);\s*$/,'');vm.runInContext(src,ctx,{filename:f});
}
const all=vm.runInContext(`(()=>{let out=[];const ids=fm().map(x=>x.id);for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++)for(let c=b+1;c<ids.length;c++){const order=[ids[a],ids[b],ids[c]];function step(i,p,h){if(i===3){if(f33Fit(p,h)){const outcomes={};for(const k of ['hold','navigation','capacity','handoff'])outcomes[k]=f34Evaluate(p,h,k);out.push({order,p,h,titles:order.map(k=>({name:fget(k).shift,choice:fget(k).choices[p[k]].title,horizon:h[k]})),outcomes});}return;}let id=order[i];for(let n=0;n<3;n++)for(const mode of f33Modes(id,n))step(i+1,{...p,[id]:n},{...h,[id]:mode})}step(0,{},{});}return out;})()`,ctx);
const digest=createHash('sha256').update(JSON.stringify(all)).digest('hex');assert.equal(digest,'fae4300c504dbf37533203a2ee784330d8f2ed5a9c200622263ba0b72454ac86','4.7 exact portfolio oracle');let designChecks=0,exportChecks=0,revealChecks=0;
ctx.all=all;const coverage=vm.runInContext(`all.flatMap(x=>Object.values(x.outcomes).flatMap(e=>e.moments.map((m,i)=>f48DesignQuestions(i,m))))`,ctx);
for(const q of coverage){assert(q&&q.physical&&q.dependency&&q.future&&q.moment&&q.condition);designChecks++;}
let parity=0,nonnegative=0,eligible=0,patterns=new Set(),counts={},flat=0;
for(const x of all){let hold=x.outcomes.hold;patterns.add(hold.moments.map(m=>m.status[0]).join(''));for(const k of Object.keys(x.outcomes)){let v=x.outcomes[k];assert.deepEqual(JSON.parse(JSON.stringify(v)),backendEval(x.p,x.h,k));parity++;assert(v.remaining.every(n=>n>=0));nonnegative++;if(v.reserve){eligible++;if(v.moments.map(z=>z.status).join()===hold.moments.map(z=>z.status).join())flat++;}if(k==='hold')counts[v.moments.filter(m=>m.status==='helped').length]=(counts[v.moments.filter(m=>m.status==='helped').length]||0)+1;}}
console.log('ENGINE',JSON.stringify({portfolios:all.length,parity,nonnegative,eligible,flat,patterns:patterns.size,helpedDistribution:counts}));
function helped(x,k='hold'){return x.outcomes[k].moments.filter(m=>m.status==='helped').length}
const active=all.filter(x=>Object.values(x.h).every(h=>h==='now')).sort((a,b)=>helped(b)-helped(a)||a.outcomes.hold.remaining.reduce((s,v)=>s+v,0)-b.outcomes.hold.remaining.reduce((s,v)=>s+v,0))[0];
const future=all.filter(x=>Object.values(x.h).every(h=>h==='enable')&&x.outcomes.navigation.reserve).sort((a,b)=>helped(a)-helped(b))[0];
const pressure=all.filter(x=>x.outcomes.capacity.reserve&&x.outcomes.hold.moments[3].status==='hurt'&&Object.values(x.h).includes('now')&&Object.values(x.h).includes('enable')).sort((a,b)=>helped(b)-helped(a))[0];
const handoff=all.filter(x=>x.outcomes.handoff.reserve).sort((a,b)=>helped(b,'handoff')-helped(a,'handoff'))[0];
const lean=all.filter(x=>Object.values(x.h).every(h=>h==='now')).sort((a,b)=>a.outcomes.hold.spend.reduce((s,v)=>s+v,0)-b.outcomes.hold.spend.reduce((s,v)=>s+v,0))[0];
const bestByReserve={};for(const k of ['hold','navigation','capacity','handoff'])bestByReserve[k]={maxHelped:Math.max(...all.map(x=>helped(x,k))),eligible:all.filter(x=>x.outcomes[k].reserve).length,unchangedStatus:all.filter(x=>x.outcomes[k].reserve&&x.outcomes[k].moments.map(z=>z.status).join()===x.outcomes.hold.moments.map(z=>z.status).join()).length};console.log('RESERVES',JSON.stringify(bestByReserve));
const baseline=JSON.parse(await fs.readFile(path.join(root,'balance-baseline.json'),'utf8'));
const cases=baseline.results.map(r=>{const x=all.find(x=>JSON.stringify(x.titles)===JSON.stringify(r.titles));assert(x,'match baseline '+r.label);return [r.label,x,r.reserve]});


const results=[];const phases=['lobby','campus','arthur','baseline0','baseline1','baseline2','baseline3','select','round1','round2','round3','portfolio','disruption','outcome0','outcome1','outcome2','outcome3','outcome4','outcome5','reflection','legacy','horizons','complete'];
for(const [label,x,reserve] of cases){
 assert(x,label+' missing case');console.log('START',label,JSON.stringify(x.titles),reserve);
 const created=await call('create',{tables:1,seats:5});const h={code:created.session.code,token:created.token,role:'host'};
 const ps=[];for(let i=0;i<5;i++){const j=await call('join',{code:h.code,table:1});ps.push({code:h.code,token:j.token,role:'participant',seat:j.member.seat_no})}
 await call('join',{code:h.code,table:1},409);let checks=0,rendered=0,renderIssues=[],report;
 function render(d,role,phase){try{ctx.d=d;ctx.role=role;let html=vm.runInContext("xpActive=false;xpViewKey='';xpHost43Key='';xpRenderLobby(d);app.innerHTML",ctx);assert(html.length>100);rendered++;if(role==='participant'&&/^outcome[0-5]$/.test(phase)){assert(html.includes('Translate into design'));assert(html.includes('Physical design'));assert(html.includes('Operating dependency'));assert(html.includes('Future provision'));const q=vm.runInContext("f48DesignQuestions(Number(d.session.phase.slice(-1)),f34Evaluate(d.teams[0].picks,d.teams[0].horizons,d.teams[0].reserve_choice||'hold').moments[Number(d.session.phase.slice(-1))])",ctx);assert(html.includes(q.physical.replaceAll('&','&amp;')));revealChecks++}if(role==='participant'&&!/^outcome[0-5]$/.test(phase))assert(!html.includes('class="f48-design"'),'no premature design reveal');if(role==='host'){let projection=vm.runInContext('xpSharedScene(d)',ctx);assert(projection.length>100);if(/^outcome[0-5]$/.test(phase)){assert(projection.includes('Translate into design'));assert(projection.includes('class="f48-project"'));revealChecks++}rendered++;}}catch(e){renderIssues.push({role,phase,error:e.message});}}
 for(const phase of phases){
  const hd=await call('status',h);assert.equal(hd.session.phase,phase);checks++;
  const t=hd.teams[0];const owner=ps.find(p=>p.seat===t?.owner)||ps[0];const pd=await call('status',owner);assert.equal(pd.session.phase,phase);checks++;
  render(hd,'host',phase);render(pd,'participant',phase);
  if(['select','round1','round2','round3','disruption'].includes(phase)){
   await call('advance',{...h,phase},409);checks++;
   const body={phase,revision:t.revision};
   if(phase==='select')body.futures=x.order;
   else if(phase==='disruption')body.reserveChoice=reserve;
   else{const id=x.order[Number(phase.slice(-1))-1];body.choice=x.p[id];body.horizon=x.h[id];}
   const nonowner=ps.find(p=>p.seat!==owner.seat);await call('commit',{...nonowner,...body},403);checks++;
   await call('commit',{...owner,...body});checks++;
   await call('commit',{...owner,...body},409);checks++;
   const check=await call('status',owner);assert(check.teams[0].ready);checks++;
   render(check,'participant',phase+' locked');
  }
  if(phase==='horizons'){
   await call('advance',{...h,phase},409);checks++;
   const commitments={provision:'Synthetic '+label+' provision',dependency:'Synthetic dependency',assumption:'Synthetic assumption'};
   await call('commitments',{...owner,phase,revision:t.revision,commitments});checks++;
  }
  if(phase==='complete'){
   assert.deepEqual(t.picks,JSON.parse(JSON.stringify(x.p)));assert.deepEqual(t.horizons,JSON.parse(JSON.stringify(x.h)));assert.equal(t.reserve_choice,reserve);assert.equal(Object.keys(t.commitments).length,3);
   ctx.d=hd;report=vm.runInContext('xpReport44(d)',ctx);assert(report.includes('TABLE 1'));assert(report.includes('Synthetic '+label+' provision'));assert(report.includes('Participants joined: 5'));checks+=7;assert(report.includes('Design translation — questions for planning, not requirements:'));const qs=vm.runInContext('f48DesignRows(d.teams[0])',ctx);for(const q of qs)assert(report.includes(q.moment+' | Physical: '+q.physical+' | Operating dependency: '+q.dependency+' | Future provision: '+q.future));exportChecks+=7;
   const prevURL=ctx.URL,prevCreate=ctx.document.createElement,prevTimer=ctx.setTimeout;ctx.URL=class extends URL{static createObjectURL(blob){ctx.captureBlob=blob;return 'blob:mock'}static revokeObjectURL(){}};ctx.document.createElement=()=>({click(){}});ctx.setTimeout=()=>0;
   vm.runInContext('xpData=d;xpDownload44("json")',ctx);const json=JSON.parse(await ctx.captureBlob.text());ctx.URL=prevURL;ctx.document.createElement=prevCreate;ctx.setTimeout=prevTimer;
   assert.equal(json.version,'4.9.3-facilitated');assert.equal(json.engineVersion,'3.9.2-balance');assert.equal(json.teams[0].designTranslation.length,6);assert.deepEqual(json.teams[0].evaluation,JSON.parse(JSON.stringify(x.outcomes[reserve])));assert.deepEqual(json.teams[0].designTranslation,JSON.parse(JSON.stringify(qs)));assert.equal(Object.keys(json.teams[0].commitments).length,3);exportChecks+=6;
   await call('close',{...h,confirmAbort:false});const closed=await call('status',h);assert.equal(closed.session.phase,'closed');assert.deepEqual(closed.teams[0].picks,t.picks);checks+=2;break;
  }
  await call('advance',{...h,phase});checks++;
 }
 results.push({label,titles:x.titles,reserve,outcome:x.outcomes[reserve],hold:x.outcomes.hold,checks,rendered,renderIssues,report});console.log('DONE',label,JSON.stringify({checks,rendered,renderIssues}));
}
await fs.writeFile(path.join(root,'all_portfolios.json'),JSON.stringify(all));
await fs.writeFile(path.join(root,'results.json'),JSON.stringify({engine:{portfolios:all.length,parity,nonnegative,eligible,flat,patterns:patterns.size,helpedDistribution:counts,bestByReserve},results,requests,oracleDigest:digest,designChecks,exportChecks,revealChecks},null,2));assert(results.every(r=>r.renderIssues.length===0),'render errors');console.log('ALL COMPLETE',requests,JSON.stringify({digest,designChecks,exportChecks,revealChecks}));
