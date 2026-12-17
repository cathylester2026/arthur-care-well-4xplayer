/* 4.9: local facilitator run-of-show and kickoff brief.
   Advisory clock only: never sends a mutation to the workshop API or advances a phase. */
const F49_BLOCKS=[
 {id:'context',label:'Frame the campus',minutes:6,phases:['campus','arthur','baseline0','baseline1','baseline2','baseline3'],cue:'Establish Arthur’s baseline. Ask where responsibility changes hands.'},
 {id:'select',label:'Choose futures',minutes:3,phases:['select'],cue:'Agree on three futures. Ask what the team is protecting, not which technology looks best.'},
 {id:'invest',label:'Design trade-offs',minutes:12,phases:['round1','round2','round3','portfolio'],cue:'Rotate the decision owner. Discuss why each opening-day or future commitment is worth the resource cost.'},
 {id:'disruption',label:'Respond to disruption',minutes:2,phases:['disruption'],cue:'Ask what staff can actually resolve with available capacity. A manual response cannot create clinical capacity.'},
 {id:'reveal',label:'Translate the journey',minutes:6,phases:['outcome0','outcome1','outcome2','outcome3','outcome4','outcome5'],cue:'Compare one contrast across tables per reveal. Open design questions only when useful.'},
 {id:'closeout',label:'Capture commitments',minutes:6,phases:['reflection','legacy','horizons'],cue:'Each table records one design provision, operating dependency and assumption. Agree what needs validation.'}
];
const F49_PRESETS=[20,30,35,45],F49_CLOCK_KEY='achc-xplayer-49-clock:';
const f49Block=phase=>F49_BLOCKS.find(b=>b.phases.includes(phase))||null;
const f49Fresh=(session,minutes=35)=>({session,minutes:F49_PRESETS.includes(minutes)?minutes:35,block:null,spent:Object.fromEntries(F49_BLOCKS.map(b=>[b.id,0])),running:false,anchor:null,started:false,finished:false});
function f49Accrue(s,now){const n={...s,spent:{...s.spent}};if(n.running&&n.block&&Number.isFinite(n.anchor)){n.spent[n.block]+=Math.max(0,now-n.anchor);n.anchor=now;}return n;}
function f49Reduce(s,{type,phase,minutes},now){
 let n=f49Accrue(s,now);
 if(type==='observe'){
  const b=f49Block(phase);
  if(['complete','closed'].includes(phase)){n.running=false;n.anchor=null;n.finished=true;return n;}
  if(!b){n.running=false;n.anchor=null;n.block=null;return n;}
  if(n.block!==b.id){n.block=b.id;n.anchor=n.running?now:null;}
  n.finished=false;return n;
 }
 if(type==='preset'&&!n.started&&!n.running&&F49_PRESETS.includes(minutes)){n.minutes=minutes;return n;}
 if(type==='start'&&n.block&&!n.finished&&!n.running){n.running=true;n.started=true;n.anchor=now;return n;}
 if(type==='pause'){n.running=false;n.anchor=null;return n;}
 if(type==='reset'){const fresh=f49Fresh(n.session,n.minutes);fresh.block=n.block;fresh.finished=n.finished;return fresh;}
 return n;
}
function f49ClockView(s,now){
 const n=f49Accrue(s,now),b=F49_BLOCKS.find(b=>b.id===n.block),total=Object.values(n.spent).reduce((a,v)=>a+v,0),budget=b?b.minutes*n.minutes/35*60000:0;
 return {total,remaining:n.minutes*60000-total,blockElapsed:b?n.spent[b.id]:0,blockRemaining:b?budget-n.spent[b.id]:0,blockBudget:budget,block:b,finished:n.finished,running:n.running,started:n.started};
}
const f49Time=ms=>{const sec=Math.floor(Math.abs(ms)/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');};
const f49Label=(ms)=>ms<0?f49Time(ms)+' over':f49Time(ms)+' left';
function f49EligibleHost(d){return d?.role==='host'&&d.session?.id&&d.session.phase!=='closed';}
function f49Brief(d){
 if(d?.role!=='host'||!['horizons','complete'].includes(d.session.phase)&&!(d.session.phase==='closed'&&d.session.completed_at))return null;
 const rows=f481RegisterRows(d);if(!rows.length)return null;
 const teams=(d.teams||[]).filter(t=>t.futures?.length===3&&Object.keys(t.picks||{}).length===3).sort((a,b)=>a.table_no-b.table_no);
 const groups=new Map();
 for(const r of rows.filter(r=>r[2]==='Simulated outcome — hypothesis')){
  const key=JSON.stringify([r[3],r[5],r[7]]);
  if(!groups.has(key))groups.set(key,{moment:r[3],dimension:r[5],question:r[7],tables:new Set()});
  groups.get(key).tables.add(r[1]);
 }
 const ranked=[...groups.values()].map(g=>({...g,tables:[...g.tables].map(Number).sort((a,b)=>a-b)})).filter(g=>g.tables.length>=2).sort((a,b)=>b.tables.length-a.tables.length||a.moment.localeCompare(b.moment)||a.dimension.localeCompare(b.dimension)||a.question.localeCompare(b.question));
 // Equal representation of design dimensions avoids generic future prompts overwhelming the kickoff brief.
 const common=['Physical design','Operating dependency','Future provision'].flatMap(dim=>ranked.filter(g=>g.dimension===dim).slice(0,2));
 return {code:d.session.code,teams:teams.map(t=>({table:t.table_no,provision:t.commitments?.provision||'',dependency:t.commitments?.dependency||'',assumption:t.commitments?.assumption||''})),common,registerCount:rows.length,recorded:teams.reduce((n,t)=>n+['provision','dependency','assumption'].filter(k=>String(t.commitments?.[k]||'').trim()).length,0)};
}
function f49BriefText(b,clock,now=Date.now()){
 const l=['ACHC KICKOFF • FACILITATOR BRIEF','Session: '+b.code,'Workshop hypotheses — not approved requirements or clinical predictions.','Recorded commitments: '+b.recorded+' / '+3*b.teams.length,'Full editable register: '+b.registerCount+' traceable items.'];
 if(clock?.started){const v=f49ClockView(clock,now);l.push('Facilitator browser timing: '+f49Time(v.total)+' elapsed / '+clock.minutes+' minutes planned (advisory; not participant telemetry).');}
 l.push('','TABLE COMMITMENTS');for(const t of b.teams)l.push('Table '+t.table,'Design provision: '+(t.provision||'Not recorded'),'Operating dependency: '+(t.dependency||'Not recorded'),'Assumption: '+(t.assumption||'Not recorded'),'');
 l.push('RECURRING QUESTIONS (exact question matches across tables; up to two per dimension; frequency is not priority)');for(const q of b.common)l.push(q.moment+' | '+q.dimension+' | Tables '+q.tables.join(', ')+': '+q.question);
 l.push('','NEXT: validate scope, assign accountable owners and target milestones in the editable design register.');return l.join('\n');
}
let f49Clock=null,f49Ticker=null;
function f49Load(d){try{const s=JSON.parse(localStorage.getItem(F49_CLOCK_KEY+d.session.id)||'null');if(s&&s.session===d.session.id&&F49_PRESETS.includes(s.minutes)&&F49_BLOCKS.every(b=>Number.isFinite(s.spent?.[b.id])&&s.spent[b.id]>=0))return s;}catch{}return f49Fresh(d.session.id);}
function f49Save(){if(f49Clock)try{localStorage.setItem(F49_CLOCK_KEY+f49Clock.session,JSON.stringify(f49Clock));}catch{}}
function f49Tick(){const panel=document.getElementById('xp-pacing49');if(!panel||!f49Clock)return;const v=f49ClockView(f49Clock,Date.now());const e=panel.querySelector('[data-f49="elapsed"]');if(e)e.textContent=v.started?f49Time(v.total)+' elapsed · '+f49Label(v.remaining):'Ready · '+f49Clock.minutes+' min planned';const b=panel.querySelector('[data-f49="block"]');if(b)b.textContent=v.block?(v.block.label+' · '+f49Label(v.blockRemaining)):v.finished?'Workshop complete':'Start when the story begins';const cue=panel.querySelector('[data-f49="cue"]');if(cue)cue.textContent=v.block?.cue||'Lobby time is not counted.';const select=panel.querySelector('[data-f49="preset"]');if(select){select.disabled=v.started;select.value=String(f49Clock.minutes);}const start=panel.querySelector('[data-f49="start"]');if(start){start.disabled=!v.block||v.finished||v.running;start.textContent=v.started?'Resume':'Start clock';}const pause=panel.querySelector('[data-f49="pause"]');if(pause)pause.disabled=!v.running;const reset=panel.querySelector('[data-f49="reset"]');if(reset)reset.disabled=!v.started;const progress=panel.querySelector('progress');if(progress)progress.value=Math.min(f49Clock.minutes*60,Math.floor(v.total/1000));if(progress)progress.max=f49Clock.minutes*60;}
function f49MountPacing(d){if(!f49EligibleHost(d)){if(f49Clock?.session===d?.session?.id&&d.session.phase==='closed'){f49Clock=f49Reduce(f49Clock,{type:'observe',phase:'closed'},Date.now());f49Save();}clearInterval(f49Ticker);f49Ticker=null;return;}
 if(f49Clock?.session!==d.session.id)f49Clock=f49Load(d);
 f49Clock=f49Reduce(f49Clock,{type:'observe',phase:d.session.phase},Date.now());f49Save();
 const host=app.querySelector('.panel');if(!host)return;
 let panel=document.getElementById('xp-pacing49');if(!panel){
  panel=document.createElement('section');panel.id='xp-pacing49';panel.className='f49-pacing';
  panel.innerHTML='<details open><summary>Facilitator run-of-show</summary><div class="f49-clock"><label>Workshop length <select data-f49="preset"><option value="20">20 min</option><option value="30">30 min</option><option value="35">35 min</option><option value="45">45 min</option></select></label><strong data-f49="elapsed"></strong><progress aria-label="Workshop time elapsed" max="1800" value="0"></progress><p data-f49="block"></p><p data-f49="cue"></p><div class="actions"><button type="button" class="secondary" data-f49="start">Start clock</button><button type="button" class="secondary" data-f49="pause">Pause</button><button type="button" class="secondary" data-f49="reset">Reset clock</button></div><p class="small">Advisory timing only. Facilitator retains control of every transition.</p></div></details>';
  panel.querySelector('[data-f49="preset"]').addEventListener('change',e=>{f49Clock=f49Reduce(f49Clock,{type:'preset',minutes:Number(e.target.value)},Date.now());f49Save();f49Tick();});
  for(const type of ['start','pause','reset'])panel.querySelector('[data-f49="'+type+'"]').addEventListener('click',()=>{f49Clock=f49Reduce(f49Clock,{type},Date.now());f49Save();f49Tick();});
  host.prepend(panel);
 }
 f49Tick();if(!f49Ticker)f49Ticker=setInterval(f49Tick,1000);
}
function f49DownloadBrief(){const b=f49Brief(xpData);if(!b)return;const blob=new Blob([f49BriefText(b,f49Clock)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ACHC-kickoff-brief-'+b.code+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function f49MountBrief(d){const b=f49Brief(d);if(!b)return;const group=app.querySelector('#xp-close44')||app.querySelector('#xp-closed-export45');if(!group)return;let panel=document.getElementById('xp-kickoff-brief49');if(!panel){panel=document.createElement('section');panel.id='xp-kickoff-brief49';panel.className='f49-brief';group.append(panel);}
 const signature=JSON.stringify(b);if(panel.dataset.signature===signature)return;panel.dataset.signature=signature;
 let html='<h3>Kickoff synthesis</h3><p>'+b.recorded+' of '+(b.teams.length*3)+' commitments recorded · '+b.registerCount+' traceable register items.</p><details><summary>Recurring questions across tables ('+b.common.length+')</summary><p class="small">Exact question matches; up to two per dimension; frequency is not priority.</p>'+b.common.map(q=>'<p><strong>'+fesc(q.moment)+' · Tables '+q.tables.join(', ')+'</strong><br>'+fesc(q.question)+'</p>').join('')+'</details><button type="button" id="xp-download-brief49" class="secondary">Download facilitator brief (TXT)</button>';
 panel.innerHTML=html;panel.querySelector('#xp-download-brief49').addEventListener('click',f49DownloadBrief);
}
const f49BaseRender=xpRenderLobby;
xpRenderLobby=function(d){f49BaseRender(d);f49MountPacing(d);f49MountBrief(d);};
const f49BaseExit=xpExit;xpExit=function(){clearInterval(f49Ticker);f49Ticker=null;f49Clock=null;return f49BaseExit();};
