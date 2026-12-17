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



const source=JSON.parse(await fs.readFile(path.join(root,'all_portfolios.json'),'utf8'));
const baseline=JSON.parse(await fs.readFile(path.join(root,'balance-baseline.json'),'utf8'));
const choices=baseline.results.map(r=>({x:source.find(x=>JSON.stringify(x.titles)===JSON.stringify(r.titles)),reserve:r.reserve}));
const created=await call('create',{tables:6,seats:5});
const h={code:created.session.code,token:created.token,role:'host'};
const ps=await Promise.all(Array.from({length:30},async(_,i)=>{const t=Math.floor(i/5)+1;const j=await call('join',{code:h.code,table:t});return {code:h.code,token:j.token,role:'participant',table:t,seat:j.member.seat_no}}));assert.equal(new Set(ps.map(p=>p.table+':'+p.seat)).size,30);await Promise.all(Array.from({length:6},(_,i)=>call('join',{code:h.code,table:i+1},409)));
const phases=['lobby','campus','arthur','baseline0','baseline1','baseline2','baseline3','select','round1','round2','round3','portfolio','disruption','outcome0','outcome1','outcome2','outcome3','outcome4','outcome5','reflection','legacy','horizons','complete'];
const snapshots={};
for(const phase of phases){const hd=await call('status',h);assert.equal(hd.session.phase,phase);assert.equal(hd.roster.length,30);assert.equal(hd.activeTables.length,6);const participants=await Promise.all(ps.map(p=>call('status',p)));for(const [i,p] of participants.entries()){assert.equal(p.session.phase,phase);assert.equal(p.teams.length,phase==='lobby'?0:1);assert(p.roster.every(m=>m.table_no===ps[i].table));}snapshots[phase]={host:hd,participants};
if(['select','round1','round2','round3','disruption','horizons'].includes(phase)){await Promise.all(hd.teams.map(async team=>{const p=ps.find(p=>p.table===team.table_no&&p.seat===team.owner);const {x,reserve}=choices[(team.table_no-1)%choices.length];const body={phase,revision:team.revision};if(phase==='horizons'){await call('commitments',{...p,...body,commitments:{provision:'Protect adaptable space and pathways',dependency:'Confirm cross-service ownership',assumption:'Validate workflow with clinical leads'}});return;}if(phase==='select')body.futures=x.order;else if(phase==='disruption')body.reserveChoice=reserve;else{const id=x.order[Number(phase.slice(-1))-1];body.choice=x.p[id];body.horizon=x.h[id];}await call('commit',{...p,...body});}));}
if(phase==='campus'){await call('join',{code:h.code,table:1},409);await call('admit-late',{...ps[0],table:1,phase,phaseRevision:hd.session.phase_revision},403);await call('admit-late',{...h,table:1,phase,phaseRevision:hd.session.phase_revision-1},409);}
if(phase!=='complete')await call('advance',{...h,phase});}
await fs.writeFile(path.join(root,'rehearsal-snapshots.json'),JSON.stringify(snapshots));
console.log('Seeded',Object.keys(snapshots).length,'phases, 6 tables, 30 seats;',requests,'handler requests');

const final=snapshots.complete.host;assert.equal(final.roster.length,30);for(const t of final.teams){const {x,reserve}=choices[(t.table_no-1)%choices.length];assert.deepEqual(t.picks,x.p);assert.deepEqual(t.horizons,x.h);assert.equal(t.reserve_choice,reserve);assert.equal(Object.keys(t.commitments).length,3);assert.deepEqual(backendEval(t.picks,t.horizons,reserve),x.outcomes[reserve]);}
await call('close',{...h,confirmAbort:false});const closed=await call('status',h);assert.equal(closed.session.phase,'closed');assert.equal(closed.teams.length,6);assert(closed.session.completed_at);console.log('PASS',requests,'requests, 30 unique simultaneous seats, 23 phases, 6 complete portfolios and closeout, versioned engine unchanged');
