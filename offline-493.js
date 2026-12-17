/* Offline individual evidence remains on device and travels in response JSON. */
const f493OfflinePhase=()=>f31?.stage==='story'&&state.screen==='campus'?'campus':f31?.stage==='invest'?'round'+(f31.index+1):f31?.stage==='finale'?'reflection':null;
function f493OfflineMount(){
 if(xpActive||!f31)return;
 const p=f493OfflinePhase(),q=F493_QUESTIONS[p];if(!p)return;
 const shell=app.querySelector('.shell');if(!shell||shell.querySelector('#f493-offline'))return;
 f31.discussionVotes??={};f31.discussionNotes??={};
 const panel=shell.querySelector('.story-panel,.f33-panel')||shell.lastElementChild;
 if(!panel)return;
 const box=document.createElement('section');box.id='f493-offline';box.className='f493-capture';
 const v=f31.discussionVotes[p];
 box.innerHTML=(p==='round1'?'<details class="f492-drawer"><summary>How to read a card · practice</summary>'+f493Practice()+'</details>':'')+(q?'<h3>'+fesc(q.title)+'</h3>'+(v?'<p>Recorded: '+fesc(f493Label(p,v))+'</p>':'<div class="f493-options">'+Object.entries(q.options).map(([val,l])=>'<button type="button" class="secondary" data-f493-offline="'+val+'">'+fesc(l)+'</button>').join('')+'</div>'):'')+'<label for="f493-offline-note">'+(/^round/.test(p)?'Why this direction?':'Your takeaway')+' · optional</label><textarea id="f493-offline-note" rows="2" maxlength="240">'+fesc(f31.discussionNotes[p]||'')+'</textarea><p class="small">Saved on this device; included in your completed response.</p>';
 panel.before(box);
 box.addEventListener('click',e=>{const b=e.target.closest('[data-f493-offline]');if(!b)return;f31.discussionVotes[p]=b.dataset.f493Offline;fsave();box.querySelector('.f493-options').outerHTML='<p>Recorded: '+fesc(f493Label(p,b.dataset.f493Offline))+'</p>';});
 box.querySelector('textarea').addEventListener('input',e=>{f31.discussionNotes[p]=e.target.value;fsave();});
}
const f493OfflineRender=render;render=function(){f493OfflineRender();f493OfflineMount();};
const f493OfflineWrap=fwrap;fwrap=function(html){f493OfflineWrap(html);f493OfflineMount();};
const f493NormalizeBase=f491Normalize;
f491Normalize=function(raw,mode='offline-individual'){
 const r=f493NormalizeBase(raw,mode);
 r.discussionVotes=Object.fromEntries(Object.entries(raw.discussionVotes||{}).filter(([p,v])=>F493_QUESTIONS[p]?.options[v]));
 r.discussionNotes=Object.fromEntries(Object.entries(raw.discussionNotes||{}).filter(([p,v])=>['campus','round1','round2','round3','reflection'].includes(p)&&typeof v==='string'&&v.trim()).map(([p,v])=>[p,v.trim().slice(0,240)]));
 r.individualPerspectives=Array.isArray(raw.individualPerspectives)?raw.individualPerspectives.filter(v=>F493_QUESTIONS[v.phase]?.options[v.value]&&Number.isInteger(v.seat)&&v.seat>0&&v.seat<=10).map(v=>({phase:v.phase,seat:v.seat,value:v.value})).slice(0,30):[];
 return r;
};
const f493CurrentBase=f491Current;
f491Current=function(){const r=f493CurrentBase();return {...r,discussionVotes:{...f31.discussionVotes},discussionNotes:{...f31.discussionNotes}};};
const f493ParseBase=f491Parse;
f491Parse=function(file){const records=f493ParseBase(file);if(Array.isArray(file.teams))return records.map(r=>{const t=file.teams.find(t=>'Table '+t.table===r.seat);return f491Normalize({...r,discussionNotes:t?.discussionNotes||{},individualPerspectives:(file.discussion?.votes||[]).filter(v=>v.table===t?.table)},r.mode);});return records;};
const f493CollectionBase=f491ShowCollection;
f491ShowCollection=function(msg){f493CollectionBase(msg);const group=app.querySelector('.actions');if(!group)return;const b=document.createElement('button');b.className='secondary';b.textContent='Download consolidated discussion evidence (CSV)';group.append(b);b.onclick=()=>{const rows=[['Workshop','Response ID','Mode','Seat / table','Evidence','Moment','Response']];for(const r of F491_ROWS.values()){for(const [p,v] of Object.entries(r.discussionVotes||{}))rows.push([r.workshop,r.id,r.mode,r.seat,'Individual perspective',p,f493Label(p,v)]);for(const v of r.individualPerspectives||[])rows.push([r.workshop,r.id,'connected-individual',r.seat+' / Seat '+v.seat,'Individual perspective',v.phase,f493Label(v.phase,v.value)]);for(const [p,v] of Object.entries(r.discussionNotes||{}))rows.push([r.workshop,r.id,r.mode,r.seat,r.mode==='connected-team'?'Table rationale / takeaway':'Individual rationale / takeaway',p,v]);}f491Download('ACHC-consolidated-discussion.csv','\uFEFF'+rows.map(r=>r.map(f481CsvCell).join(',')).join('\r\n')+'\r\n','text/csv;charset=utf-8');};};
render();
