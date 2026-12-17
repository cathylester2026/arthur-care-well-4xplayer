/* 4.9.2: visual-first facilitation. UI only: no engine, phase, score, or backend changes. */
const F492_CUES={
 campus:['campus','Introduce ACHC as one connected ecosystem, not a list of departments.','Where do people, information and accountability cross boundaries?'],
 arthur:['portrait','Arthur is 72. He and his wife need a clear path to an outpatient procedure.','What would make the visit feel connected?'],
 baseline0:['arrival','Arthur needs to know where to go and who can help.','Who owns the front door?'],
 baseline1:['lab','A successful blood draw is only one part of a connected journey.','How does the next service know Arthur is ready?'],
 baseline2:['imaging','Arthur moves between disciplines; the information must move with him.','What needs to travel with Arthur?'],
 baseline3:['consult','The pre-check connects clinical readiness, priorities and the next step.','Who owns readiness and the next handoff?'],
 select:['campus','Each table selects three futures it believes the campus should support.','What three futures belong together?'],
 round1:['campus','Make a first choice: activate an opening-day model or protect a future option.','What does this choice enable, and what does it cost?'],
 round2:['coordination','Capacity is finite. Build on your previous choice rather than designing in isolation.','What will you protect when resources are limited?'],
 round3:['campus','Complete the portfolio and make the trade-offs explicit.','What are you protecting for opening day and beyond?'],
 portfolio:['campus','Look at the whole portfolio. A protected provision is not an operating service.','What must be ready at opening?'],
 disruption:['disruption','Imaging is delayed. Arthur needs further review; urgent care demand also rises.','Use the reserve to respond, or retain it?'],
 outcome0:['campus','Reveal only this moment. Compare how each team’s choices shaped Arthur’s arrival.','Which choices helped Arthur find his way?'],
 outcome1:['reviewPending','Compare how well results reached the next service.','What connected diagnostics to the next step?'],
 outcome2:['reviewPending','Expertise must be available and coordinated; technology alone does not deliver review.','What made specialist review available or fragile?'],
 outcome3:['coordination','Compare how the campus manages competing demand.','What did space and coordination make possible?'],
 outcome4:['readinessPending','A procedure is not ready just because a room or resource is available.','Who owns outstanding prerequisites and the handoff?'],
 outcome5:['departurePending','Compare Arthur’s understanding of follow-up and the next step.','Does Arthur know what happens next?'],
 reflection:['reflection','Bring the conversation back to Arthur, not the technology.','Which connection made the biggest difference?'],
 legacy:['campus','Separate the day-one design requirements from protected opportunities.','What provisions should survive design development?'],
 horizons:['futureHome','Look ahead without assuming a particular future is inevitable.','Agree on a provision, a dependency and an assumption.'],
 complete:['campus','Turn the discussion into a traceable register for the design team.','What do we need to validate next?']
};
function f492Cue(phase){const x=F492_CUES[phase];return x?{scene:x[0],say:x[1],ask:x[2]}:null;}
function f492Art(id,css=''){
 const a=F371_ART[id];if(!a)return '';
 const src=assetURL('assets/'+a[0]);
 return '<figure class="f492-visual"><img class="'+fesc(css)+'" src="'+fesc(src)+'" alt="'+fesc(a[1])+'" decoding="async" fetchpriority="high"><figcaption>Illustrative context · not a predicted outcome</figcaption></figure>';
}
function f492Outcomes(d){
 const p=d.session.phase;
 if(!/^outcome[0-5]$/.test(p))return '';
 const i=Number(p.slice(-1)),teams=d.teams.filter(t=>Object.keys(t.picks||{}).length===3);
 return '<div class="f492-results" aria-label="Current moment by table">'+teams.map(t=>{const m=f34Evaluate(t.picks,t.horizons,t.reserve_choice||'hold').moments[i];return '<article class="f492-result"><strong>Table '+t.table_no+'</strong><span class="xp-status '+m.status+'">'+fesc(m.condition)+'</span></article>';}).join('')+'</div>';
}
function f492Story(d,projector=false){
 const info=f492Cue(d.session.phase);if(!info)return '';
 // Images illustrate the conversation context; actual outcomes remain in the table status cards.
 return '<section class="f492-story" aria-label="Facilitator story scene">'+f492Art(info.scene)+'<div class="f492-story-copy">'+(!projector?'<span class="f492-label">Tell the story</span>':'')+'<p class="f492-say">'+fesc(info.say)+'</p><div class="f492-question"><strong>Discuss</strong><p>'+fesc(info.ask)+'</p></div>'+f492Outcomes(d)+'</div></section>';
}
function f492Details(node,label,open){
 if(!node||node.parentElement?.classList.contains('f492-drawer'))return node?.parentElement;
 const details=document.createElement('details');details.className='f492-drawer';details.open=open;
 const summary=document.createElement('summary');summary.textContent=label;
 node.before(details);details.append(summary,node);return details;
}
function f492MountHost(d){
 if(d.role!=='host'||d.session.phase==='closed')return;
 const p=d.session.phase,host=app.querySelector('.shell > .panel');if(!host)return;
 const clock=host.querySelector('#xp-pacing49'),story=host.querySelector('.f492-story');
 if(p==='lobby'){const qr=host.querySelector('.xp-join46');if(qr){const h=host.querySelector('h2');h?.after(qr);}return;}
 if(!story){const h=host.querySelector(':scope > h2');if(h)h.insertAdjacentHTML('afterend',f492Story(d));}
 const visual=host.querySelector('.f492-story');if(!visual)return;
 const oldQuestion=host.querySelector(':scope > .reveal-insight');if(oldQuestion)oldQuestion.hidden=true;
 const actions=Array.from(host.querySelectorAll(':scope > .actions')).find(a=>a.querySelector('[data-action="xp-projector"]'));
 if(actions&&actions.previousElementSibling!==visual)visual.after(actions);
 if(clock&&clock.previousElementSibling!==actions)(actions||visual).after(clock);
 const roster=Array.from(host.querySelectorAll(':scope > .xp-entry')).find(n=>n.querySelector('article h3'));
 if(roster)f492Details(roster,'Team readiness and decision owners',xpDecision43(p)||p==='horizons');
 const comparisons=app.querySelector('.xp-comparison');if(comparisons)f492Details(comparisons,'Detailed table comparisons and design evidence',false);
 const design=host.querySelector(':scope > .f48-project');if(design)f492Details(design,'Design discussion prompts',false);
}
function f492MountParticipant(d){
 if(d.role!=='participant'||!xpActive)return;
 const p=d.session.phase,info=f492Cue(p);if(!info)return;
 const panel=app.querySelector('.story-panel,.f33-panel,.disruption');if(!panel)return;
 if(!panel.querySelector('.f492-player-cue')){
  const title=panel.querySelector('h2');if(title){const cue=document.createElement('p');cue.className='f492-player-cue';cue.textContent=info.ask;title.after(cue);}
 }
 // Keep choices, resource capacity, trade-offs, reserve actions, and commitments visible.
 // Longer instructional explanations are accessible on demand, not deleted.
 if(['campus','arthur','baseline0','baseline1','baseline2','baseline3','portfolio','reflection','legacy'].includes(p)){
  const lead=panel.querySelector(':scope > .lede');if(lead)f492Details(lead,'More context',false);
 }
 if(/^outcome[0-5]$/.test(p)){
  const more=panel.querySelector('.f48-design');if(more&&!more.dataset.f492){more.open=false;more.dataset.f492='1';}
  const explanation=panel.querySelector('.baseline-text');
  if(explanation&&!explanation.querySelector('.f492-drawer')){
   const paragraphs=[...explanation.querySelectorAll(':scope > p')];
   if(paragraphs.length){const detail=document.createElement('details');detail.className='f492-drawer';const summary=document.createElement('summary');summary.textContent='Why this result?';paragraphs[0].before(detail);detail.append(summary,...paragraphs);}
  }
 }
 if(p==='campus'){const services=panel.querySelector('.service-cloud');if(services)f492Details(services,'Services at ACHC',false);}
 if(p==='arthur'){const narrative=panel.querySelector('.arthur-story > p');if(narrative)f492Details(narrative,'Arthur’s visit context',false);}
 
}
const f492PriorShared=xpSharedScene;
xpSharedScene=function(d){
 if(d.session.phase==='lobby')return f492PriorShared(d);
 if(!f492Cue(d.session.phase))return f492PriorShared(d);
 return '<section class="panel xp-projection f492-projection"><div class="stage">ARTHUR · CARE WELL</div><h1>'+fesc(XP_CUES[d.session.phase]?.[0]||'Workshop')+'</h1>'+f492Story(d,true)+'</section>';
};
const f492PriorRender=xpRenderLobby;
xpRenderLobby=function(d){f492PriorRender(d);f492MountHost(d);f492MountParticipant(d);};
// Use local optimized assets directly (also works for an embedded offline asset bundle).
f371Art=function(id,css=''){
 const a=F371_ART[id];if(!a)return '';
 const src=assetURL('assets/'+a[0]);
 return '<figure class="f371-scene"><img class="'+fesc(css)+'" src="'+fesc(src)+'" alt="'+fesc(a[1])+'" decoding="async" data-scene-fallback=""><figcaption hidden>'+fesc(a[1])+' · illustrative scene</figcaption></figure>';
};
const f492OpenProjector=xpOpenProjector;
xpOpenProjector=function(){f492OpenProjector();try{const link=xpProjector?.document.querySelector('link[rel="stylesheet"]');if(link)link.href='styles.css?v=4.9.2';}catch{}};
