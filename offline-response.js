/* 4.9.1 offline fallback: portable completed responses and local consolidation.
   No scoring changes, personal identifiers, network calls or remote storage. */
const F491_ENGINE='3.9.2-balance',F491_SCHEMA='achc-xplayer-response-1';
const F491_ROWS=new Map();
const f491text=(x,max=2000)=>typeof x==='string'?x.trim().slice(0,max):'';
function f491Normalize(raw,mode='offline-individual'){
 if(!raw||!['offline-individual','connected-team'].includes(mode))throw Error('Unsupported response mode.');
 const id=f491text(raw.id,140);
 if(!id||!Array.isArray(raw.futures)||raw.futures.length!==3||new Set(raw.futures).size!==3||!raw.futures.every(id=>!!fget(id)))throw Error('Invalid response identifier or futures.');
 const picks={},horizons={};
 for(const id of raw.futures){
  const p=raw.picks?.[id],h=raw.horizons?.[id];
  if(!Number.isInteger(p)||!fget(id).choices[p]||!f33Modes(id,p).includes(h))throw Error('Invalid direction or horizon.');
  picks[id]=p;horizons[id]=h;
 }
 if(!f33Fit(picks,horizons))throw Error('Portfolio exceeds available capacity.');
 const reserveChoice=raw.reserveChoice;
 if(!['hold','navigation','capacity','handoff'].includes(reserveChoice))throw Error('Invalid reserve.');
 const evaluation=f34Evaluate(picks,horizons,reserveChoice);
 if(reserveChoice!=='hold'&&!evaluation.reserve)throw Error('Reserve not feasible.');
 const commitments={provision:f491text(raw.commitments?.provision),dependency:f491text(raw.commitments?.dependency),assumption:f491text(raw.commitments?.assumption)};
 const t={table_no:1,futures:[...raw.futures],picks,horizons,reserve_choice:reserveChoice,commitments};
 const completedAt=f491text(raw.completedAt,60);
 if(!completedAt||!Number.isFinite(Date.parse(completedAt)))throw Error('Completed timestamp required.');
 return {id,mode,workshop:f491text(raw.workshop,60)||'Unassigned',seat:f491text(raw.seat,40)||'Unassigned',completedAt,engineVersion:F491_ENGINE,futures:t.futures,picks,horizons,reserveChoice,commitments,feedback:f491text(raw.feedback),evaluation,opening:xpOpeningRows46(t),legacy:f33Legacy(picks,horizons),designTranslation:f48DesignRows(t)};
}
function f491Current(){
 if(xpActive||f31?.stage!=='horizonClose'||!f31.completedAt)throw Error('Complete the game first.');
 return f491Normalize({id:f31.sessionId,workshop:f31.offlineWorkshop,seat:f31.offlineSeat,completedAt:f31.completedAt,futures:f31.order,picks:f31.picks,horizons:f31.horizons,reserveChoice:f31.reserveChoice||'hold',commitments:{provision:f31.pilotNotes?.protect,dependency:f31.pilotNotes?.dependency,assumption:f31.pilotNotes?.assumption},feedback:f31.pilotNotes?.feedback});
}
function f491Download(name,value,type){
 const url=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function f491ExportCurrent(){
 try{
  f391SaveNotes();
  f31.offlineWorkshop=f491text(document.getElementById('f491-workshop')?.value,60);
  f31.offlineSeat=f491text(document.getElementById('f491-seat')?.value,40);
  fsave();
  const r=f491Current();
  f491Download('ACHC-response-'+r.id.replace(/[^a-z0-9_-]/gi,'').slice(0,80)+'.json',JSON.stringify({schema:F491_SCHEMA,engineVersion:F491_ENGINE,records:[r]},null,2),'application/json');
  document.getElementById('f491-status').textContent='Response exported. Send the JSON file to your facilitator.';
 }catch(e){document.getElementById('f491-status').textContent=e.message;}
}
const f491PilotBase=f391PilotPanel;
f391PilotPanel=function(){
 return f491PilotBase().replace('Facilitator record','Your workshop response').replace('Choices and outcomes are recorded on this device only. Export JSON to retain the record. Do not enter participant names or patient information.','Your response is stored on this device only. Export the response file and send it to the facilitator. Do not enter names or patient information.').replace('<div class="actions"><button class="secondary" data-action="pilot-save">','<label for="f491-workshop">Workshop code (if assigned)</label><input id="f491-workshop" maxlength="60" value="'+fesc(f31.offlineWorkshop||'')+'"><label for="f491-seat">Anonymous participant or table code (if assigned)</label><input id="f491-seat" maxlength="40" value="'+fesc(f31.offlineSeat||'')+'"><button type="button" class="primary" id="f491-export">Download my completed response</button><p id="f491-status" role="status" class="small"></p><div class="actions"><button class="secondary" data-action="pilot-save">');
};
function f491Parse(file){
 if(file?.schema===F491_SCHEMA&&file.engineVersion===F491_ENGINE&&Array.isArray(file.records)&&file.records.length<=1000){
  return file.records.map(r=>f491Normalize(r,r.mode));
 }
 if(file?.engineVersion===F491_ENGINE&&Array.isArray(file.teams)&&file.session?.completed_at&&['complete','closed'].includes(file.session.phase)){
  return file.teams.filter(t=>t.futures?.length===3&&Object.keys(t.picks||{}).length===3).map(t=>f491Normalize({id:'connected:'+file.session.code+':'+t.table,workshop:file.session.code,seat:'Table '+t.table,completedAt:file.session.completed_at,futures:t.futures,picks:t.picks,horizons:t.horizons,reserveChoice:t.reserveChoice||'hold',commitments:t.commitments},'connected-team'));
 }
 throw Error('Not a completed compatible offline response or connected workshop export.');
}
function f491Register(records){
 const rows=[];
 for(const r of records){
  const t={table_no:1,futures:r.futures,picks:r.picks,horizons:r.horizons,reserve_choice:r.reserveChoice,commitments:r.commitments};
  const d={role:'host',session:{code:r.workshop,phase:'complete'},teams:[t]};
  for(const row of f481RegisterRows(d)){row[1]=r.seat;row[2]=r.mode+' | '+row[2].replace('Recorded team commitment','Recorded response commitment');rows.push([r.id,...row]);}
 }
 return '\uFEFF'+[['Response ID',...F481_REGISTER_HEADERS],...rows].map(row=>row.map(f481CsvCell).join(',')).join('\r\n')+'\r\n';
}
function f491ShowCollection(message=''){
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">ACHC · Design response collection</div></div><section class="panel"><h2>Collect workshop responses</h2><p>Import downloaded participant JSON files, or the completed connected XPlayer JSON export. Data stays on this device. Individual responses and shared team decisions remain separately labelled; do not treat one team response as one response per participant.</p><label for="f491-files">Choose JSON response files</label><input type="file" id="f491-files" multiple accept=".json,application/json"><p id="f491-importstatus" role="status"></p><div id="f491-collection"></div><div class="actions"><button class="primary" id="f491-register">Download consolidated design register (CSV)</button><button class="secondary" id="f491-json">Download consolidated responses (JSON)</button><button class="secondary" id="f491-clear">Clear this collection</button><button class="secondary" id="f491-home">Return home</button></div><p class="small">Export before closing this tab. Duplicate response IDs are counted once; conflicting duplicate IDs are rejected. Historical replays are separate decisions.</p></section></div>';
 const status=document.getElementById('f491-importstatus');status.textContent=message;
 function update(){
  const records=[...F491_ROWS.values()],n=records.filter(r=>r.mode==='offline-individual').length;
  document.getElementById('f491-collection').innerHTML='<h3>'+n+' individual responses · '+(records.length-n)+' shared team decisions</h3>'+records.map(r=>'<article class="card"><strong>'+fesc(r.workshop)+' · '+fesc(r.seat)+'</strong><p>'+fesc(r.mode==='offline-individual'?'Individual offline':'Connected team')+' · '+r.futures.map(id=>fesc(fget(id).choices[r.picks[id]].title)).join(' · ')+'</p></article>').join('');
  document.getElementById('f491-register').disabled=!records.length;document.getElementById('f491-json').disabled=!records.length;
 }
 document.getElementById('f491-files').addEventListener('change',async e=>{
  let count=0,duplicates=0,errors=[];
  for(const file of e.target.files){
   try{if(file.size>8e6)throw Error('File too large');for(const r of f491Parse(JSON.parse(await file.text()))){const previous=F491_ROWS.get(r.id);if(previous){if(JSON.stringify(previous)!==JSON.stringify(r))throw Error('Conflicting response ID');duplicates++;continue;}F491_ROWS.set(r.id,r);count++;}}
   catch(err){errors.push(file.name+': '+err.message);}
  }
  status.textContent=count+' added; '+duplicates+' duplicate(s) skipped. '+errors.join(' | ');update();
 });
 document.getElementById('f491-register').onclick=()=>f491Download('ACHC-consolidated-design-register.csv',f491Register([...F491_ROWS.values()]),'text/csv;charset=utf-8');
 document.getElementById('f491-json').onclick=()=>f491Download('ACHC-consolidated-responses.json',JSON.stringify({schema:F491_SCHEMA,engineVersion:F491_ENGINE,records:[...F491_ROWS.values()]},null,2),'application/json');
 document.getElementById('f491-clear').onclick=()=>{if(confirm('Clear imported responses from this tab?')){F491_ROWS.clear();update();status.textContent='Collection cleared.';}};
 document.getElementById('f491-home').onclick=()=>{state.screen='intro';render();};update();
}
const f491HomeBase=offlineRenderHome49;
offlineRenderHome49=function(){f491HomeBase();const target=app.querySelector('.hero .actions');if(target){const b=document.createElement('button');b.type='button';b.className='secondary';b.id='f491-collect';b.textContent='Facilitator: collect response files';target.append(b);}};
xpHome=offlineRenderHome49;intro=offlineRenderHome49;
app.addEventListener('click',e=>{if(e.target.closest('#f491-export'))f491ExportCurrent();if(e.target.closest('#f491-collect'))f491ShowCollection();});
render();
