/* 4.9.3 workshop evidence. No changes to the strategic evaluator. */
const F493_QUESTIONS={
 campus:{title:'Where is the greatest risk of a disconnect?',options:{movement:'Patient movement',information:'Information and systems',accountability:'Clinical ownership',resources:'Shared staff and resources',organizations:'Independent organizations'}},
 round1:{title:'What matters most in your first investment?',options:{experience:'Arthur’s experience',readiness:'Opening-day readiness',workforce:'Workforce sustainability',flexibility:'Future flexibility',coordination:'Coordination across services'}},
 reflection:{title:'Which connection most needs attention?',options:{arrival:'Arrival and navigation',diagnostics:'Diagnostics and results',specialist:'Specialist review',capacity:'Competing demand',readiness:'Procedure readiness',transition:'Transition home'}}
};
const f493Active=d=>d?.session?.capture_version==='4.9.3';
const f493Released=(d,p=d.session.phase)=>!!d.session.discussion_released?.[p];
const f493Draft={};
const f493Key=(d,p=d.session.phase)=>d.session.id+':'+p;
const f493Label=(p,v)=>F493_QUESTIONS[p]?.options[v]||v;
function f493Practice(){
 return '<section class="f493-guide"><h3>Read a card together</h3><div class="f493-guide-grid"><article class="card f493-example">'+f492Art('arrival')+'<h3>Appointment reminder</h3><p class="small">Practice example · no impact on your budget</p><div class="card-snapshot positive"><b>1 · Arthur gains</b><span>Convenient appointment information.</span></div><div class="card-snapshot drawback"><b>2 · ACHC takes on</b><span>Accurate contact details, integration and support.</span></div><div class="f493-costs"><b>3 · Choose the horizon</b><div class="f493-horizon"><span>Opening day</span><strong>2 / 2 / 1</strong><span>Future protected</span><strong>1 / 1 / 0</strong></div><small>Capital / Change / Operations</small></div></article><div><h3>What can we still do?</h3><p>Opening day activates the service. Future protected reserves the provision; it is not a live service.</p>'+[['Capital','Physical provisions',8,2,1],['Change','Integration & governance',8,2,1],['Operations','People & ongoing support',7,1,0]].map(([name,desc,total,now,later])=>'<div class="f493-capacity"><strong>'+name+' · '+desc+'</strong><div class="f493-bar"><i style="width:'+now/total*100+'%"></i></div><small>Opening: '+(total-now)+' left · Future: '+(total-later)+' left</small></div>').join('')+'<div class="f493-link"><b>4 · Connect the investments</b><div><span>Appointment information</span><span>↔</span><span>Shared scheduling</span><span>↔</span><span>Staff coordination</span></div><p>Ask: What depends on what? What competes for the same capacity?</p></div></div></div></section>';
}
function f493Aggregate(d,p){
 const q=F493_QUESTIONS[p],votes=(d.discussion?.votes||[]).filter(v=>v.phase===p),n=d.discussion?.counts?.[p]||0;
 return '<div class="f493-aggregate"><h3>'+fesc(q.title)+'</h3><p><b>'+n+' / '+d.roster.length+'</b> responses recorded</p>'+(!f493Released(d,p)?'<p>Responses stay private until you open the discussion.</p>':Object.entries(q.options).map(([v,l])=>{const count=votes.filter(x=>x.value===v).length;return '<div class="f493-count"><span>'+fesc(l)+'</span><b>'+count+'</b><div class="f493-bar"><i style="width:'+(n?100*count/n:0)+'%"></i></div></div>'}).join(''))+'</div>';
}
function f493Notes(d,p){
 const rows=d.teams.filter(t=>t.discussion_notes?.[p]);
 return rows.length?'<details class="f492-drawer"><summary>Recorded table takeaways ('+rows.length+')</summary>'+rows.map(t=>'<p><b>Table '+t.table_no+':</b> '+fesc(t.discussion_notes[p])+'</p>').join('')+'</details>':'';
}
function f493Host(d){
 const p=d.session.phase,host=app.querySelector('.shell > .panel');if(!host)return;
 const old=host.querySelector(':scope > .reveal-insight');if(old){old.hidden=true;old.style.display='none';}
 if(!f493Active(d))return;
 const q=F493_QUESTIONS[p],story=host.querySelector('.f492-story');
 if(q&&story){
  const sig=JSON.stringify([p,d.discussion,d.session.discussion_released,d.roster.length,d.teams.map(t=>t.discussion_notes?.[p])]);
  let box=host.querySelector('#f493-host');if(!box){box=document.createElement('section');box.id='f493-host';box.className='f493-capture';story.after(box);}
  if(box.dataset.sig!==sig){box.dataset.sig=sig;box.innerHTML=(p==='round1'&&!f493Released(d,p)?f493Practice():'')+f493Aggregate(d,p)+(!f493Released(d,p)?'<button type="button" class="primary" data-f493="release">Open table discussion</button><p class="small">Closes individual voting. You can proceed even if someone has not answered.</p>':'<p class="f493-talk"><strong>Phones down.</strong> Discuss the different perspectives'+(p==='round1'?'; then choose a direction and record why.':'; capture one table takeaway.')+'</p>')+f493Notes(d,p);}
  const adv=host.querySelector('[data-action="xp-advance"]');if(adv&&!f493Released(d,p))adv.disabled=true;else if(adv&&p!=='round1')adv.disabled=false;
 }
 if(/^round[123]$/.test(p)&&!q&&story){let box=host.querySelector('#f493-round-notes');if(!box){box=document.createElement('section');box.id='f493-round-notes';story.after(box);}box.innerHTML=f493Notes(d,p);}
 if(['horizons','complete','closed'].includes(p)){
  const group=host.querySelector('#xp-close44 .actions')||host.querySelector('#xp-closed-export45');
  if(group&&!group.querySelector('#f493-export'))group.insertAdjacentHTML('beforeend','<button type="button" class="secondary" id="f493-export">Download discussion evidence (CSV)</button>');
 }
}
function f493Participant(d){
 if(!f493Active(d)||d.role!=='participant'||!xpActive)return;
 const p=d.session.phase,q=F493_QUESTIONS[p],team=xpTeam(),shell=app.querySelector('.shell');if(!shell||!team)return;
 const key=f493Key(d),released=f493Released(d,p),own=d.discussion?.own?.[p],recorder=Math.min(...d.roster.map(m=>m.seat_no));
 const signature=JSON.stringify([p,released,own,team.ready,team.owner,team.discussion_notes?.[p],recorder]);
 let box=shell.querySelector('#f493-player');
 if(!q&&!/^round[123]$/.test(p)){box?.remove();return;}
 if(!box){box=document.createElement('section');box.id='f493-player';box.className='f493-capture';const panel=shell.querySelector('.story-panel,.f33-panel,.disruption');(panel||shell.lastElementChild).before(box);}
 if(box.dataset.sig!==signature){
  box.dataset.sig=signature;
  let html='';
  if(q){
   if(!released)html='<h3>'+fesc(q.title)+'</h3>'+(own?'<p><b>Response recorded:</b> '+fesc(f493Label(p,own))+'</p><p class="small">Wait for the facilitator.</p>':'<p class="small">Your individual response · one tap</p><div class="f493-options">'+Object.entries(q.options).map(([v,l])=>'<button type="button" class="secondary" data-f493="vote" data-value="'+v+'">'+fesc(l)+'</button>').join('')+'</div>');
   else html='<h3>Discuss together</h3><p>Phones down. '+(p==='round1'?'Which direction will your table choose, and why?':'What is the most important takeaway?')+'</p>'+(own?'<p class="small">Your response: '+fesc(f493Label(p,own))+'</p>':'<p class="small">Individual response not recorded.</p>');
   if(released&&p!=='round1')html+=d.member.seat_no===recorder?'<label for="f493-note">Table takeaway · one sentence</label><textarea id="f493-note" maxlength="240" rows="2" placeholder="What should the design team consider?">'+fesc(f493Draft[key]??team.discussion_notes?.[p]??'')+'</textarea><button type="button" class="secondary" data-f493="note">Save table takeaway</button>':'<p class="small">Seat '+recorder+' records your takeaway.</p>'+(team.discussion_notes?.[p]?'<p>'+fesc(team.discussion_notes[p])+'</p>':'');
  }
  if(/^round[123]$/.test(p)&&(!q||released)){
   if(!team.ready&&xpOwner())html+='<label for="f493-rationale">Why this direction? · one sentence</label><textarea id="f493-rationale" maxlength="240" rows="2" placeholder="We chose this because…">'+fesc(f493Draft[key]??'')+'</textarea><p class="small">Record the table’s rationale before committing a card.</p>';
   else if(team.ready)html+='<p><b>Table rationale:</b> '+fesc(team.discussion_notes?.[p]||'Not recorded')+'</p>';
   else html+='<p class="small">Seat '+team.owner+' records the rationale and commits the card.</p>';
  }
  box.innerHTML=html+'<p class="small f493-status" role="status"></p>';
 }
 // Underlying owner/capacity restrictions remain intact; only the tutorial gate is added.
 for(const b of shell.querySelectorAll('[data-action="future-invest"]')){
  if(p==='round1'&&!released){if(!b.disabled){b.dataset.f493Gate='1';b.disabled=true;}}
  else if(b.dataset.f493Gate){delete b.dataset.f493Gate;b.disabled=false;}
 }
}
const f493CallBase=xpCall;
xpCall=function(action,body={}){
 if(action==='create')body={...body,captureVersion:'4.9.3'};
 if(action==='commit'&&f493Active(xpData)&&/^round[123]$/.test(body.phase))body={...body,rationale:(f493Draft[f493Key(xpData)]||'').trim()};
 return f493CallBase(action,body);
};
const f493CommitBase=xpCommit;
xpCommit=function(raw){
 if(f493Active(xpData)&&/^round[123]$/.test(xpData.session.phase)&&xpOwner()&&!xpTeam()?.ready){
  if(xpData.session.phase==='round1'&&!f493Released(xpData))return;
  const v=document.getElementById('f493-rationale');if(!v?.value.trim()){xpNotice('Record your table rationale before choosing a card.');v?.focus();return;}f493Draft[f493Key(xpData)]=v.value;
 }
 return f493CommitBase(raw);
};
const f493Render=xpRenderLobby;
xpRenderLobby=function(d){f493Render(d);if(d.role==='host')f493Host(d);else f493Participant(d);};
const f493Wrap=fwrap;
fwrap=function(html){f493Wrap(html);if(xpActive&&xpData?.role==='participant')f493Participant(xpData);};
const f493Shared=xpSharedScene;
xpSharedScene=function(d){const html=f493Shared(d);if(!f493Active(d)||!F493_QUESTIONS[d.session.phase])return html;const p=d.session.phase;return html+(p==='round1'&&!f493Released(d,p)?f493Practice():'')+f493Aggregate(d,p)+(f493Released(d,p)?'<p class="f493-talk">Discuss together</p>':'');};
function f493EvidenceRows(d){
 const rows=[['Session','Evidence type','Moment','Table','Seat','Question / decision','Response']];
 for(const v of d.discussion?.votes||[])rows.push([d.session.code,'Individual perspective',v.phase,v.table,v.seat,F493_QUESTIONS[v.phase]?.title||'',f493Label(v.phase,v.value)]);
 for(const t of d.teams||[])for(const [p,n] of Object.entries(t.discussion_notes||{}))rows.push([d.session.code,/^round/.test(p)?'Table investment rationale':'Table takeaway',p,t.table_no,'',/^round/.test(p)?fget(t.futures[Number(p.slice(-1))-1])?.choices[t.picks[t.futures[Number(p.slice(-1))-1]]]?.title||'':F493_QUESTIONS[p]?.title||'',n]);
 for(const p of Object.keys(F493_QUESTIONS))rows.push([d.session.code,'Capture count',p,'','',F493_QUESTIONS[p].title,(d.discussion?.counts?.[p]||0)+' / '+d.roster.length+' seats currently joined']);
 return rows;
}
function f493Download(){const d=xpData;if(!d||d.role!=='host')return;const data='\uFEFF'+f493EvidenceRows(d).map(r=>r.map(f481CsvCell).join(',')).join('\r\n')+'\r\n';const u=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='ACHC-discussion-'+d.session.code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
app.addEventListener('input',e=>{if(['f493-note','f493-rationale'].includes(e.target.id)&&xpData?.session)f493Draft[f493Key(xpData)]=e.target.value;});
let f493Busy=false;
app.addEventListener('click',async e=>{
 const b=e.target.closest('[data-f493],#f493-export');if(!b)return;
 if(b.id==='f493-export'){f493Download();return;}
 if(!f493Active(xpData)||f493Busy)return;const d=xpData,p=d.session.phase,action=b.dataset.f493,value=action==='note'?document.getElementById('f493-note')?.value||'':b.dataset.value||'';
 if(action==='release'&&(d.discussion?.counts?.[p]||0)<d.roster.length&&!confirm('Some individual responses are missing. Open discussion anyway?'))return;
 if(action==='note'&&!value.trim()){document.getElementById('f493-note')?.focus();return;}
 f493Busy=true;b.disabled=true;
 try{await xpCall('capture493',{...xpConnection,phase:p,captureAction:action,value});await xpRefresh();if(action==='note'){const s=app.querySelector('.f493-status');if(s)s.textContent='Takeaway saved.';}}catch(err){const status=app.querySelector('.f493-status');if(status)status.textContent=err.message;else xpNotice(err.message);}finally{f493Busy=false;b.disabled=false;}
});
// Polling may leave the underlying projector key unchanged; refresh when capture state changes.
let f493ProjectionKey='';
const f493ProjectBase=xpUpdateProjector;
xpUpdateProjector=function(d){
 const key=JSON.stringify([d.session.id,d.session.phase,d.session.discussion_released,d.discussion?.counts,d.discussion?.votes]);
 if(key!==f493ProjectionKey){xpProjectKey44='';f493ProjectionKey=key;}
 return f493ProjectBase(d);
};
const f493ProjectOpen=xpOpenProjector;
xpOpenProjector=function(){f493ProjectOpen();try{const l=xpProjector?.document.querySelector('link[rel="stylesheet"]');if(l)l.href='styles.css?v=4.9.3';}catch{}};
