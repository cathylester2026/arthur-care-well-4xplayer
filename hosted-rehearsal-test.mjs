import assert from 'node:assert/strict';

import fs from 'node:fs/promises';
const base='https://rhtpyzkdzcjqksllggtn.supabase.co';let calls=0;
async function call(action,body={},expect=200){const r=await fetch(base+'/functions/v1/care-well-lobby',{method:'POST',headers:{'content-type':'application/json',origin:'https://cathylester2026.github.io',apikey:process.env.REHEARSAL_PUBLISHABLE_KEY},body:JSON.stringify({action,engineVersion:'3.9.2-balance',...body})});calls++;const d=await r.json();assert.equal(r.status,expect,JSON.stringify(d));return d;}
try{
 const c=await call('create',{tables:6,seats:5});const host={code:c.session.code,token:c.token,role:'host'};
 const participants=await Promise.all(Array.from({length:30},async(_,i)=>{const j=await call('join',{code:host.code,table:Math.floor(i/5)+1});return {code:host.code,token:j.token,role:'participant',table:j.member.table_no,seat:j.member.seat_no}}));
 assert.equal(new Set(participants.map(p=>p.table+':'+p.seat)).size,30);
 const ports=JSON.parse(await fs.readFile(new URL('./all_portfolios.json',import.meta.url),'utf8'));
 const choices=ports.filter(p=>p.outcomes?.hold).slice(0,6);
 const phases=['lobby','campus','arthur','baseline0','baseline1','baseline2','baseline3','select','round1','round2','round3','portfolio','disruption','outcome0','outcome1','outcome2','outcome3','outcome4','outcome5','reflection','legacy','horizons','complete'];
 for(const phase of phases){
  const h=await call('status',host);assert.equal(h.session.phase,phase);
  const all=await Promise.all(participants.map(p=>call('status',p)));assert(all.every((p,i)=>p.roster.every(m=>m.table_no===participants[i].table)));
  if(['select','round1','round2','round3','disruption','horizons'].includes(phase)){
   await Promise.all(h.teams.map(t=>{const p=participants.find(p=>p.table===t.table_no&&p.seat===t.owner),x=choices[t.table_no-1];const b={...p,phase,revision:t.revision};
    if(phase==='horizons')return call('commitments',{...b,commitments:{provision:'Protect adaptable space',dependency:'Validate owner',assumption:'Confirm workflow'}});
    if(phase==='select')b.futures=x.order;
    else if(phase==='disruption')b.reserveChoice='hold';
    else{const id=x.order[Number(phase.slice(-1))-1];b.choice=x.p[id];b.horizon=x.h[id];}
    return call('commit',b);
   }))
  }
  if(phase!=='complete')await call('advance',{...host,phase});
 }
 const final=await call('status',host);assert.equal(final.teams.filter(t=>Object.keys(t.commitments).length===3).length,6);
 await call('close',{...host,confirmAbort:false});console.log('PASS',calls,'actual hosted HTTP calls, 30 seats, 23 phases, 6 completed teams (isolated staging PostgreSQL)');
}finally{}
