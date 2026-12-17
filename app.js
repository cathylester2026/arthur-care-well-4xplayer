// Arthur · Care Well — stable single-player edition. No build tools or services required.
const CFG = window.ARTHUR_CONFIG || {};
const GAME={
 budgets:{capital:7,change:8,operations:7},
 dimensions:['Journey Clarity','Service Continuity','Spatial Adaptability','Operational Authority','Capacity Resilience','Transition Integrity'],
 decisions:[
 {id:'arrival',title:'How will the campus meet Arthur?',prompt:'Choose where arrival intelligence should live.',options:[
 {id:'digital',letter:'A',name:'Digital Arrival',tag:'Arthur’s phone becomes the front door.',creates:['Personalized parking and check-in','Live directions and itinerary updates','Support-person notifications'],requires:['Reliable connectivity','Accurate digital and physical naming','Accessible fallback'],risk:'Clear instructions can still lead through a confusing building.',cost:[1,2,1],impact:[2,2,0,1,1,1],strength:'Responsive Arrival',boost:[1,1,0,0,1,0]},
 {id:'legible',letter:'B',name:'Legible Campus',tag:'The building explains the journey.',creates:['Visible destinations','Fewer wrong turns','Accessible routes for everyone'],requires:['Clear sightlines','Recognizable landmarks','Fewer decision points'],risk:'Arthur can find the destination, but the building cannot fix the schedule.',cost:[3,1,0],impact:[3,1,2,0,1,0],strength:'Responsive Environment',boost:[0,1,1,0,1,0]},
 {id:'human',letter:'C',name:'Human Welcome',tag:'A guide helps assemble Arthur’s visit.',creates:['Personal support','Early identification of needs','Help when the plan changes'],requires:['Cross-trained staff','Access to schedules','Authority to resolve problems'],risk:'A helpful person cannot fix the journey without authority.',cost:[1,2,3],impact:[3,2,1,2,1,1],strength:'Journey Navigator',boost:[0,1,0,1,1,1]}]},
 {id:'care',title:'How will care come together?',prompt:'Choose how imaging, diagnostics, surgery and pharmacy operate as one episode.',options:[
 {id:'network',letter:'A',name:'Department Network',tag:'Connect the departments while keeping each service in its own area.',creates:['One itinerary','Shared status','Concentrated expertise'],requires:['Shared scheduling','Standard handoffs','Protected linked slots'],risk:'Arthur’s information moves as one record. Arthur still moves as several appointments.',cost:[1,2,1],impact:[2,2,1,1,1,1],strength:'Coordinated Network',boost:[0,1,0,1,1,1]},
 {id:'core',letter:'B',name:'Shared Diagnostic Core',tag:'Create one preparation and diagnostic journey.',creates:['One check-in','Shared preparation','Ability to reorder the visit'],requires:['Universal rooms','Common booking','Joint operational authority'],risk:'Departments may share space while protecting separate schedules.',cost:[3,3,2],impact:[3,3,2,2,3,2],strength:'Integrated Diagnostic Platform',boost:[0,0,0,1,1,1]},
 {id:'comes',letter:'C',name:'Care Comes to Arthur',tag:'Arthur stays in one flexible setting while selected services move.',creates:['Less patient movement','Fewer repeated waits','Greater continuity'],requires:['Universal care rooms','Mobile equipment routes','Staff and equipment tracking'],risk:'Reducing Arthur’s movement increases operational movement.',cost:[2,3,3],impact:[3,3,3,2,1,2],strength:'Distributed Care Platform',boost:[0,0,0,1,1,0]}]},
 {id:'leave',title:'How will Arthur leave ready?',prompt:'Choose what the campus resolves before Arthur goes home.',options:[
 {id:'fast',letter:'A',name:'Fast Exit',tag:'Prepare everything before Arthur is ready to leave.',creates:['Less discharge waiting','Medication ready','Coordinated pickup'],requires:['Early planning','Pharmacy integration','Support-person updates'],risk:'The model works best when recovery follows the expected path.',cost:[1,2,1],impact:[2,2,1,2,1,3],strength:'Responsive Departure',boost:[1,1,0,0,1,0]},
 {id:'adaptive',letter:'B',name:'Adaptive Recovery',tag:'Change Arthur’s recovery setting as Arthur’s needs change.',creates:['Recovery matched to need','Capacity for slower recovery','Better use of procedure space'],requires:['Different recovery settings','Flexible monitoring','Flexible staffing'],risk:'Flexible rooms do not create flexible care unless staffing moves too.',cost:[3,2,2],impact:[2,2,3,2,3,2],strength:'Elastic Recovery Platform',boost:[0,1,0,1,0,1]},
 {id:'wellness',letter:'C',name:'Connected Wellness',tag:'Use the procedure as the beginning of Arthur’s next care plan.',creates:['Confirmed follow-up','Connected medication and recovery','Continued support'],requires:['Wellness navigation','Virtual care','Named follow-up ownership'],risk:'A referral is not continuity unless capacity and ownership exist.',cost:[2,3,3],impact:[3,3,2,2,2,3],strength:'Closed-Loop Wellness',boost:[0,0,0,1,1,0]}]}],
 synergies:[['digital','network',1,1],['digital','core',0,1],['legible','core',2,1],['human','network',3,1],['human','comes',0,1],['core','adaptive',4,1],['comes','adaptive',2,1],['network','wellness',5,1],['core','wellness',1,1],['human','wellness',5,1]]
};
const STORAGE_KEY = 'arthur-care-well-v30';
const OLD_KEY = 'arthur-care-well';
const SCREEN_ORDER = ['intro','campus','arthur','baseline','howto','launch','d1','d2','d3','impact1','impact2','impact3','tradeoff','reveal1','reveal2','reveal3','watershed1','watershed2','watershed3','shift1','shift2','shift3','readiness','disruption','pressure','lens','commit','result','journeyResult'];
const app = document.getElementById('app');
const newId = () => (window.crypto && typeof crypto.randomUUID==='function') ? crypto.randomUUID() : `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const fresh = () => ({screen:'intro', helpReturn:null, baselineStep:0, choices:{}, watersheds:{}, tradeoff:null, reserveApplied:false, strengthened:null, readiness:null, startedAt:null, sessionId:newId(), events:[], completed:false, lensTab:'operations', commitment:null, journeyStep:0});
function load() {
 try {
  const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return null;
  const saved=JSON.parse(raw);if(!saved||typeof saved!=='object'||!saved.choices)return null;
  const next=fresh();
  for(const d of GAME.decisions){if(d.options.some(o=>o.id===saved.choices[d.id]))next.choices[d.id]=saved.choices[d.id];}
  // Reject invalid and over-budget portfolios, including edited localStorage.
  if(!withinBudget(next.choices))return null;
  for(const [stage,valid] of [['arrival',['central','department','federated']],['care',['local','coordinator','shared']],['leave',['fixed','flex','response']]]){
    if(valid.includes(saved.watersheds?.[stage]))next.watersheds[stage]=saved.watersheds[stage];
  }
  if(['arrival','care','leave'].includes(saved.readiness?.priority) && next.watersheds.arrival)
    next.readiness={registration:next.watersheds.arrival,priority:saved.readiness.priority};
  next.reserveApplied=Boolean(saved.reserveApplied)&&next.readiness!==null;
  if(saved.tradeoff && Number.isInteger(saved.tradeoff.step) && saved.tradeoff.step>=2 && saved.tradeoff.step<=3 && Array.isArray(saved.tradeoff.lost) && saved.tradeoff.lost.every(k=>['arrival','care'].includes(k)))next.tradeoff={step:saved.tradeoff.step,lost:saved.tradeoff.lost.filter(k=>next.watersheds[k])};
  if(next.readiness)next.strengthened=next.choices[next.readiness.priority]||null;
  if(SCREEN_ORDER.includes(saved.screen))next.screen=saved.screen;
  if(typeof saved.startedAt==='string')next.startedAt=saved.startedAt;
  if(typeof saved.helpReturn==='string' && SCREEN_ORDER.includes(saved.helpReturn))next.helpReturn=saved.helpReturn;
  if(Number.isInteger(saved.baselineStep))next.baselineStep=Math.max(0,Math.min(3,saved.baselineStep));
  if(typeof saved.sessionId==='string')next.sessionId=saved.sessionId;
  if(Array.isArray(saved.events))next.events=saved.events.slice(-100);
  if(['operations','design'].includes(saved.lensTab))next.lensTab=saved.lensTab;
  if(Number.isInteger(saved.journeyStep))next.journeyStep=Math.max(0,Math.min(4,saved.journeyStep));
  if(saved.commitment && ['arrival','care','leave'].includes(saved.commitment.id) && ['enable','coordinate','preserve'].includes(saved.commitment.category))next.commitment={id:saved.commitment.id,category:saved.commitment.category};
  const progress=ids(next.choices).length;
  if(progress===0 && !['intro','campus','arthur','baseline','howto','launch','d1'].includes(next.screen))next.screen='d1';
  else if(progress===1 && !['intro','d1','impact1','reveal1','watershed1','shift1','d2'].includes(next.screen))next.screen='impact1';
  else if(progress===2 && !['intro','d1','impact1','reveal1','watershed1','shift1','d2','impact2','tradeoff','reveal2','watershed2','shift2','d3'].includes(next.screen))next.screen='impact2';
  else if(progress===3 && ['disruption','pressure','lens','commit','result','journeyResult'].includes(next.screen) && !next.readiness)next.screen='readiness';
  if(progress>=1 && !next.watersheds.arrival && ['d2','impact2','reveal2','watershed2','shift2','d3','impact3','reveal3','watershed3','shift3','readiness','disruption','pressure','lens','commit','result','journeyResult'].includes(next.screen))next.screen='watershed1';
  else if(progress>=2 && !next.watersheds.care && ['d3','impact3','reveal3','watershed3','shift3','readiness','disruption','pressure','lens','commit','result','journeyResult'].includes(next.screen))next.screen='watershed2';
  else if(progress>=3 && !next.watersheds.leave && ['readiness','disruption','pressure','lens','commit','result','journeyResult'].includes(next.screen))next.screen='watershed3';
  if(/^shift[1-3]$/.test(next.screen)){const n=Number(next.screen.slice(5));const key=GAME.decisions[n-1].id;if(!next.watersheds[key])next.screen=`watershed${n}`;}
  if(next.screen==='tradeoff' && (!next.tradeoff?.lost?.length || !next.choices[GAME.decisions[next.tradeoff.step-1].id]))next.screen='impact2';
  if(next.reserveApplied){const selected=next;const previous=state;state=selected;const valid=reserveAvailable() && reserveWouldHelp();state=previous;if(!valid)next.reserveApplied=false;}
  if(next.screen==='journeyResult'&&!next.commitment)next.screen='result';
  next.completed=['result','journeyResult'].includes(next.screen);return next;
 } catch(err){console.warn('Saved game could not be restored',err);return null;}
}
// Always begin at the story for a new page visit. The valid saved game remains
// available via an explicit Resume Journey action; this avoids skipping ACHC/Arthur.
let state=fresh();
let db=null;
try { if (CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase) db=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey); }
catch(err) { console.warn('Telemetry unavailable; local game continues',err); }
function save(){ try {localStorage.setItem(STORAGE_KEY, JSON.stringify(state));} catch(err){console.warn('Local save unavailable',err);} }
function event(type,payload={}) {
  const e={session_id:state.sessionId,event_type:type,payload,game_version:CFG.gameVersion||'dev'};
  state.events.push(e); if(state.events.length>100)state.events.shift(); save();
  if(db) db.from('game_events').insert(e).then(({error})=>{if(error)console.warn('Telemetry:',error.message)}).catch(()=>{});
}
function option(id){for(const d of GAME.decisions){const o=d.options.find(o=>o.id===id);if(o)return o;}return null;}
function ids(choices=state.choices){return GAME.decisions.map(d=>choices[d.id]).filter(Boolean);}
function totals(choices=state.choices){
  const t={capital:0,change:0,operations:0};
  for(const id of ids(choices)){const o=option(id);if(!o)continue;t.capital+=o.cost[0];t.change+=o.cost[1];t.operations+=o.cost[2];}
  return t;
}
function withinBudget(choices){const t=totals(choices),b=GAME.budgets;return ['capital','change','operations'].every(k=>t[k]<=b[k]);}
// Operational commitments are distinct from the capital investments. Each watershed
// expresses a future design intent, but only an opening-day priority with sufficient
// remaining capacity activates that operating model. All other choices retain future value.
const MODEL_REQUIREMENTS = {
 arrival:{central:[0,1,0],department:[0,0,0],federated:[0,1,1]},
 care:{local:[0,0,0],coordinator:[0,1,1],shared:[0,2,1]},
 leave:{fixed:[0,0,0],flex:[1,1,1],response:[0,1,1]}
};
const RESOURCE_NAMES=['capital','change','operations'];
function modelRequirements(stage){return MODEL_REQUIREMENTS[stage]?.[state.watersheds[stage]]||[0,0,0];}
function modelCanActivate(stage){
 if(!state.watersheds[stage])return false;
 const req=modelRequirements(stage),t=totals(),b=GAME.budgets;
 return RESOURCE_NAMES.every((k,i)=>t[k]+req[i]<=b[k]);
}
function modelActive(stage){return state.readiness?.priority===stage && modelCanActivate(stage);}
function resourceTotals(){
 const t=totals();const active=state.readiness?.priority;
 if(active && modelActive(active))RESOURCE_NAMES.forEach((k,i)=>{t[k]+=modelRequirements(active)[i]});
 if(state.reserveApplied){t.change++;t.operations++;}
 return t;
}
function resourceMeter(){
 const t=resourceTotals(),b=GAME.budgets;const selected=ids().length;
 if(!selected)return '';
 return `<aside class="resource-ribbon" aria-label="Remaining implementation resources"><span class="resource-caption">YOUR IMPLEMENTATION CAPACITY</span><div class="resource-items">${RESOURCE_NAMES.map(k=>`<div class="resource-item"><span>${k[0].toUpperCase()+k.slice(1)} <b>${Math.max(0,b[k]-t[k])} left</b></span><div class="resource-track"><i class="${k}" style="width:${Math.min(100,100*t[k]/b[k])}%"></i></div></div>`).join('')}</div><small>Investments${state.readiness?.priority && modelActive(state.readiness.priority)?' + active operating model':''}${state.reserveApplied?' + response reserve':''}</small></aside>`;
}
function modelReadinessNote(stage){
 const key=state.watersheds[stage];if(!key)return '';
 const r=modelRequirements(stage),can=modelCanActivate(stage);
 const label=RESOURCE_NAMES.map((k,i)=>`${r[i]} ${k==='operations'?'Operations':k[0].toUpperCase()+k.slice(1)}`).join(' · ');
 return {can,req:r,label,stage,key};
}
function assetURL(path){
 const filename=String(path).split('/').pop();
 return window.ARTHUR_ASSETS?.[filename]||path;
}

// Validate the entire remaining route, not just the next screen.
function completionExists(choices,index=0){
  if(!withinBudget(choices))return false;
  if(index>=GAME.decisions.length)return true;
  const d=GAME.decisions[index];
  if(choices[d.id])return completionExists(choices,index+1);
  return d.options.some(o=>completionExists({...choices,[d.id]:o.id},index+1));
}
function optionAvailable(did,oid){
  const proposed={...state.choices};
  const idx=GAME.decisions.findIndex(d=>d.id===did);
  if(idx<0 || !GAME.decisions[idx].options.some(o=>o.id===oid)) return false;
  for(let i=idx;i<GAME.decisions.length;i++)delete proposed[GAME.decisions[i].id];
  proposed[did]=oid;
  return completionExists(proposed);
}
function scores(){
  const chosen=ids();let raw=[0,0,0,0,0,0];
  chosen.forEach(id=>option(id).impact.forEach((v,i)=>raw[i]+=v));
  GAME.synergies.forEach(([a,b,i,v])=>{if(chosen.includes(a)&&chosen.includes(b))raw[i]+=v;});
  const norm=raw.map(v=>Math.min(3,Math.max(0,Math.round(v/Math.max(1,chosen.length)))));
  // Capability scores show the portfolio; operational readiness affects observed consequences, not free numeric boosts.
  return norm;
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const CHAPTERS=[
 {name:'Meet ACHC & Arthur',short:'Meet',icon:'⌂',screens:['intro','campus','arthur']},
 {name:'Arthur’s baseline',short:'Baseline',icon:'①',screens:['baseline']},
 {name:'Learn to play',short:'Learn',icon:'?',screens:['howto','launch']},
 {name:'Investments & watershed choices',short:'Invest',icon:'◆',screens:['d1','impact1','reveal1','watershed1','shift1','d2','impact2','tradeoff','reveal2','watershed2','shift2','d3','impact3','reveal3','watershed3','shift3']},
 {name:'Opening-day choices',short:'Opening',icon:'◷',screens:['readiness']},
 {name:'Arthur’s changed day',short:'Change',icon:'↝',screens:['disruption','pressure']},
 {name:'Design & results',short:'Design',icon:'✓',screens:['lens','commit','result','journeyResult']}
];
function chapterIndex(){return Math.max(0,CHAPTERS.findIndex(c=>c.screens.includes(state.screen)));}
function journeyMap(){
 const active=chapterIndex();
 return `<nav class="chapter-map" aria-label="Your journey through the game">${CHAPTERS.map((c,i)=>`<div class="chapter-step ${i===active?'active':i<active?'done':''}" ${i===active?'aria-current="step"':''}><span class="chapter-bubble">${i<active?'✓':c.icon}</span><span class="chapter-name">${escapeHTML(c.short)}</span></div>`).join('')}</nav>`;
}
function shell(inner,step=0){return `<div class="shell"><div class="topbar"><div class="brand">Arthur <span>·</span> Care Well</div><div class="top-controls"><button class="story-return" data-action="story-home" aria-label="Return to story introduction">Meet ACHC & Arthur</button><button class="story-return" data-action="open-help">How to Play</button><div class="version">Single player · ${escapeHTML(CFG.gameVersion||'prototype')}</div></div></div>${journeyMap()}${resourceMeter()}${inner}<div class="footerline">A health campus is more than a collection of services. We are designing how the experience connects around Arthur.</div></div>`;}
function render(){
  if(state.screen==='intro')return intro();
  if(state.screen==='campus')return campusScreen();
  if(state.screen==='arthur')return arthurScreen();
  if(state.screen==='baseline')return baselineScreen();
  if(state.screen==='howto')return howToScreen();
  if(state.screen==='launch')return launchScreen();
  if(state.screen==='readiness')return readinessScreen();
  if(state.screen==='tradeoff')return tradeoffScreen();
  if(/^watershed[1-3]$/.test(state.screen))return watershedScreen(Number(state.screen.slice(9)));
  if(/^shift[1-3]$/.test(state.screen))return designShiftScreen(Number(state.screen.slice(5)));
  if(/^impact[1-3]$/.test(state.screen))return investmentImpact(Number(state.screen.slice(6)));
  if(/^reveal[1-3]$/.test(state.screen))return investmentReveal(Number(state.screen.slice(6))); 
  if(state.screen==='disruption')return disruption();
  if(state.screen==='pressure')return pressure();
  if(/^d[1-3]$/.test(state.screen))return decision(Number(state.screen.slice(1)));
  if(state.screen==='lens')return lensScreen();
  if(state.screen==='commit')return commitmentScreen();
  if(state.screen==='result')return result();
  if(state.screen==='journeyResult')return journeyResult();
  state.screen='intro';save();intro();
}
// v0.9: Ground the game in the ACHC ecosystem and Arthur's ordinary pre-procedure journey.
// This is an illustrative workshop case, not a prescribed clinical pathway.
const BASELINE_STOPS = [
 {name:'Arrival',short:'Find the first desk',icon:'⌖',image:'https://raw.githubusercontent.com/cathylester2026/Arthur-by-Design-0.1/64ef53f7bab72ace3bbdd8a07d136ce05606c92d/public/assets/design-layered-guidance.png',question:'Is this one check-in or the first of several?',feel:'I just want to know I am in the right place.',issue:'A clear first stop does not guarantee that every service has the same registration requirements.',value:'Clarity'},
 {name:'Laboratory',short:'Complete lab work',icon:'◉',image:'lab-journey.webp',question:'Does the lab know Arthur is expected today?',feel:'I have followed the instructions. I hope I have everything I need.',issue:'A lab may be ready for the test while the wider visit still depends on separate appointments and status updates.',value:'Continuity'},
 {name:'Imaging',short:'Complete imaging',icon:'▣',image:null,question:'Can the next service see when imaging is complete?',feel:'I am trying to keep everything on schedule.',issue:'Imaging has specialized capacity and readiness requirements; co-location does not itself connect the schedule.',value:'Continuity'},
 {name:'Pre-check consult',short:'Confirm procedure readiness',icon:'✓',image:null,question:'Is the consultation team ready with the information it needs?',feel:'Will everything be ready so my procedure can go ahead?',issue:'The plan depends on the right results, clinical review and someone accountable for communicating what comes next.',value:'Confidence'}
];
function intro(){
 app.innerHTML=shell(`<section class="hero intro-v9"><div class="eyebrow">Airdrie Covenant Health Centre · Digital visioning simulation</div><h1>Design the<br>connections.</h1><p>One campus. Many services. A future that has to work together.</p><div class="opening-visual">${designScene('access',2,'hero')}</div><p class="lede">Before choosing technology or rooms, meet the campus—and the person who will depend on it.</p><div class="actions"><button class="primary" data-action="begin">Enter the Airdrie campus →</button><button class="secondary" data-action="open-gallery">Explore the six futures</button>${load()?.screen !== 'intro'?'<button class="secondary" data-action="resume">Resume saved journey →</button>':''}</div></section>`);
}
function begin(){f31=null;state=fresh();state.startedAt=new Date().toISOString();state.screen='campus';event('game_started');render();}
function resume(){f31=null;const saved=load();if(!saved)return begin();state=saved;render();}
function storyHome(){f31=null;state.screen='intro';render();}
function campusScreen(){
 app.innerHTML=shell(`<section class="panel story-panel"><div class="story-step">THE PLACE · 01 / 03</div><h2>One health centre. Many care journeys.</h2><p class="lede">Airdrie Covenant Health Centre (ACHC) is being envisioned as a three-building connected ecosystem—not simply an inventory of rooms and departments.</p><div class="story-image">${designScene('access',2,'hero')}<span class="story-image-tag">Illustrative campus future</span></div><div class="service-cloud" aria-label="Services in the campus"><span>Urgent care</span><span>Outpatient clinics</span><span>Laboratory + diagnostics</span><span>Imaging</span><span>Day surgery</span><span>Pharmacy</span><span>Maternal care</span><span>Behavioral health</span><span>Independent partners</span></div><div class="story-callout"><span class="story-symbol">↔</span><div><strong>The design challenge</strong><p>People, information and responsibility must move across buildings and services—even when some providers operate outside Covenant Health.</p></div></div><div class="actions"><button class="primary" data-action="next-opening" data-dest="arthur">Meet Arthur →</button><button class="secondary" data-action="open-gallery">See the six design futures</button></div><p class="small">Illustrative visioning scenario. Service arrangements and operational models are not approved specifications.</p></section>`);
}
function arthurScreen(){
 app.innerHTML=shell(`<section class="panel story-panel"><div class="story-step">THE PERSON · 02 / 03</div><h2>Arthur has a procedure coming up.</h2><div class="arthur-layout"><div class="arthur-portrait"><div class="person-illustration arthur-photo">${f371Art('portrait','canonical-arthur')}</div><div class="portrait-caption">Arthur · 72 · Preparing for outpatient care</div></div><div class="arthur-story"><p>Arthur and his wife have planned around a forthcoming outpatient procedure. Before it can proceed, his care team has asked him to complete three steps at the centre.</p><div class="arthur-tasks"><strong>What Arthur needs to do</strong><ol><li>Laboratory work</li><li>Imaging</li><li>Pre-check consultation</li></ol></div><div class="arthur-values"><strong>What matters to Arthur</strong><div class="arthur-values-grid"><div><b>Clarity</b><span>I know where to go.</span></div><div><b>Continuity</b><span>My care connects.</span></div><div><b>Confidence</b><span>Someone owns my next step.</span></div></div></div><div class="arthur-quote">“I don't mind the tests. I just want to know everyone has what they need so my procedure stays on track.”</div><p class="small">Arthur and his procedure are fictional; these pre-procedure requirements are assumptions for the game, not universal clinical rules.</p></div></div><div class="actions"><button class="primary" data-action="next-opening" data-dest="baseline">Walk Arthur's visit →</button><button class="secondary" data-action="next-opening" data-dest="campus">Back to campus</button></div></section>`);
}
function baselineScreen(){
 const i=state.baselineStep||0, s=BASELINE_STOPS[i];
 const nodes=BASELINE_STOPS.map((x,n)=>`<button class="journey-node ${n===i?'active':''} ${n<i?'visited':''}" data-action="baseline-jump" data-step="${n}" aria-pressed="${n===i}"><span class="journey-number">${n+1}</span><strong>${escapeHTML(x.name)}</strong><small>${escapeHTML(x.short)}</small></button>`).join('');
 app.innerHTML=shell(`<section class="panel story-panel"><div class="story-step">THE BASELINE · 03 / 03</div><h2>One visit. Four connected stops.</h2><p class="lede">Walk Arthur’s planned visit. Each service can work well; the connections between them still need attention.</p><div class="journey-track">${nodes}</div><div class="baseline-stage"><div class="baseline-scene">${f371Art(['arrival','lab','imaging','consult'][i])}<div class="baseline-scene-label">STOP ${i+1} OF 4 · ${escapeHTML(s.name)}</div></div><div class="baseline-text"><div class="baseline-kicker">WHAT ARTHUR NEEDS · ${escapeHTML(s.value)}</div><h3>${escapeHTML(s.question)}</h3><blockquote>“${escapeHTML(s.feel)}”</blockquote><div class="baseline-dependency"><strong>What may require coordination</strong><p>${escapeHTML(s.issue)}</p></div></div></div><div class="baseline-values"><span>⌖ Clarity · Know where to go</span><span>↔ Continuity · Care connects</span><span>♡ Confidence · Someone owns the next step</span></div><div class="actions">${i<3?`<button class="primary" data-action="baseline-next">Next stop →</button>`:`<button class="primary" data-action="baseline-finish">See how we can improve Arthur’s journey →</button>`}<button class="secondary" data-action="baseline-back">${i>0?'Previous stop':'Back to Arthur'}</button></div><p class="small">Illustrative baseline, not evidence of existing ACHC service failures. No delay or unsafe care is presumed.</p></section>`);
}
function goOpening(dest){if(!['campus','arthur','baseline'].includes(dest))return;state.screen=dest;if(dest==='baseline')state.baselineStep=0;save();render();}
function baselineNext(){if(state.baselineStep<3)state.baselineStep++;save();render();}
function baselineBack(){if(state.baselineStep>0){state.baselineStep--;save();render();}else goOpening('arthur');}
function baselineFinish(){if(state.baselineStep!==3)return;state.screen='howto';state.helpReturn=null;event('baseline_completed');render();}

function howToScreen(){
 const returning=!!state.helpReturn;
 const steps=[
  ['01','Meet Arthur','You’ve seen his planned visit: registration, lab work, imaging and pre-check.'],
  ['02','Invest in the future','Make three choices. Each decision uses Capital, Change and Operations resources.'],
  ['03','See the impact & reveal','First see what your investment enables and costs. Then see what Arthur experiences.'],
  ['04','Choose opening-day priorities','Decide what can actually be operational at opening. Other investments retain future value.'],
  ['05','Respond to a change','Arthur’s plan changes. Discover which connections work and which remain fragile.'],
  ['06','Translate into design','Explore architecture, functional planning and engineering implications.']
 ];
 app.innerHTML=shell(`<section class="panel onboarding"><div class="stage">YOUR GAME GUIDE · HOW TO PLAY</div><h2>Here’s how to shape Arthur’s future.</h2><p class="lede">Your investments will help Arthur. They will also commit resources, create obligations and change what else ACHC can deliver at opening.</p><div class="onboarding-grid"><div class="guide-card"><h3>The journey ahead</h3><div class="how-steps">${steps.map(([n,t,d])=>`<div class="how-step"><span class="how-count">${n}</span><div><strong>${t}</strong><p>${d}</p></div></div>`).join('')}</div></div><div class="guide-card"><h3>How to read an investment card</h3><div class="guide-image">${investmentScene('digital','card')}</div><div class="guide-key"><div><span class="guide-token gain">✓ Helps Arthur</span><p>What this investment makes easier for his journey.</p></div><div><span class="guide-token cost">↔ Demands more</span><p>The operational and design obligations it creates.</p></div><div><span class="guide-token resource">Capital · Change · Operations</span><p>The limited resources available for all three investments.</p></div><div><span class="guide-token more">Learn More</span><p>Optional images and architecture, planning and engineering impacts.</p></div></div></div></div><div class="guide-bottom"><strong>Your goal</strong><p>Make thoughtful investments that help Arthur now, while keeping ACHC ready for future care. No investment is simply “bad”—but you cannot do everything at once.</p></div><div class="actions"><button class="primary" data-action="help-next">${returning?'Return to my journey':'See the challenge →'}</button><button class="secondary" data-action="next-opening" data-dest="baseline">Back to Arthur’s baseline</button></div></section>`);
}
function launchScreen(){
 app.innerHTML=shell(`<section class="panel launch-game"><div class="launch-grid"><div class="launch-image">${investmentScene('digital','hero')}</div><div class="launch-copy"><div class="stage">YOUR NEXT CHAPTER · THE INVESTMENTS</div><h2>Let’s see how we can make Arthur’s journey successful.</h2><p>You’ve walked his baseline. Now help ACHC make the experience clearer, more connected and more reliable—while making smart choices about what can be ready at opening.</p><div class="launch-values"><span>✓ Improve Arthur’s experience</span><span>↔ Connect services</span><span>◷ Preserve future options</span></div><div class="actions"><button class="primary" data-action="launch-investments">Explore your first investment →</button><button class="secondary" data-action="launch-back">Back to How to Play</button></div></div></div></section>`);
}
function openHelp(){if(state.screen!=='howto')state.helpReturn=state.screen;state.screen='howto';save();render();}
function helpNext(){const returning=state.helpReturn;if(returning && SCREEN_ORDER.includes(returning)){state.screen=returning;state.helpReturn=null;}else state.screen='launch';save();render();}
function launchInvestments(){state.screen='d1';state.helpReturn=null;save();render();}
function resources(){const t=totals(),b=GAME.budgets;return `<div class="resourcebar" aria-label="Resource use">${[['capital','Capital'],['change','Change'],['operations','Operations']].map(([k,l])=>`<span class="resource ${t[k]>b[k]?'over':''}">${l}: ${t[k]} / ${b[k]}</span>`).join('')}</div>`;}
function decision(n){
  const d=GAME.decisions[n-1];
  const previous=n>1?`<button class="secondary" data-action="back" data-step="${n-1}">Back to decision ${n-1}</button>`:'';
  app.innerHTML=shell(`<section class="panel"><div class="stage">Decision ${n} of 3 · ${n===1?'Arthur’s baseline: clarity':n===2?'Arthur’s baseline: continuity':'Arthur’s baseline: confidence'}</div><h2>${escapeHTML(d.title)}</h2><p class="lede">${escapeHTML(d.prompt)}</p>${resources()}<div class="cards">${d.options.map((o,idx)=>{
    const available=optionAvailable(d.id,o.id);
    return `<article class="card ${!available?'unavailable':''}"><div class="letter">${escapeHTML(o.letter)}</div>${investmentScene(o.id,'card')}<h3>${escapeHTML(o.name)}</h3><div class="tagline">${escapeHTML(o.tag)}</div><div class="card-snapshot positive"><b>✓ Helps Arthur</b><span>${escapeHTML(o.creates[0])}</span></div><div class="card-snapshot drawback"><b>↔ Demands more</b><span>${escapeHTML(o.risk)}</span></div><details class="choice-details"><summary>What else does this enable or require?</summary><strong>Creates</strong><ul>${o.creates.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul><strong>Requires</strong><ul>${o.requires.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul></details>${momentLinkForChoice(d.id,o.id)}<div class="costs"><span class="cost">Capital ${o.cost[0]}</span><span class="cost">Change ${o.cost[1]}</span><span class="cost">Operations ${o.cost[2]}</span></div>${available?'':`<p class="limit-note">Unavailable with this resource plan. Go back to revise an earlier decision.</p>`}<button class="${available?'primary':'secondary'}" data-action="choose" data-decision="${d.id}" data-option="${o.id}" ${available?'':'disabled'}>${available?'Choose this direction':'Budget limit'}</button></article>`;
  }).join('')}</div><div id="msg" class="error" role="status" aria-live="polite"></div><div class="actions">${previous}</div></section>`,n);
}
function choose(did,oid){
  if(!optionAvailable(did,oid)){const msg=document.getElementById('msg');if(msg)msg.textContent='This choice would prevent a complete visit within the resource budget. Revise your earlier choices.';return;}
  const n=GAME.decisions.findIndex(d=>d.id===did)+1;
  // Compare current feasibility with the result after committing the new investment.
  // This catches the exact moment an earlier operating-model option becomes phased.
  const previouslyFeasible=GAME.decisions.slice(0,n-1).filter(d=>state.watersheds[d.id] && modelCanActivate(d.id)).map(d=>d.id);
  for(let i=n;i<GAME.decisions.length;i++)delete state.choices[GAME.decisions[i].id];
  state.readiness=null;state.tradeoff=null;state.strengthened=null;state.reserveApplied=false;
  const order=['arrival','care','leave'];for(let i=order.indexOf(did);i<order.length;i++)delete state.watersheds[order[i]];
  state.choices[did]=oid;
  const lost=previouslyFeasible.filter(k=>!modelCanActivate(k));
  state.tradeoff=lost.length ? {step:n,lost} : null;
  state.completed=false;state.commitment=null;
  state.screen=`impact${n}`;
  event('decision_selected',{decision:did,option:oid});render();
}
// V0.8: A decision always invests in something valuable. Opening-day readiness determines when
// the value is realized; remaining resources determine which other directions are affordable.
const INVESTMENT_STORIES = {
 digital:{moment:'access',image:2,need:'Arthur values knowing what to expect before he arrives.',gain:'An itinerary and clear arrival instructions reduce uncertainty before Arthur reaches the door.',cost:'Live information, accessible alternatives and exception handling need ongoing support.',opening:'A digital welcome can start with directions and preparation, even before cross-provider integration is complete.',future:'The same investment can later support live changes across more services and partners.',design:'Protect intuitive digital touchpoints, reliable wireless coverage and a visible assisted-arrival alternative.'},
 legible:{moment:'access',image:1,need:'Arthur wants to find his way without being dependent on a device.',gain:'A readable campus makes destinations easier to recognize and reach.',cost:'Physical circulation and wayfinding decisions are difficult to fix after construction.',opening:'Arthur benefits from clear routes as soon as the facility opens.',future:'The legible framework can accommodate new services without completely relearning the campus.',design:'Protect sightlines, landmarks, accessible circulation, and consistent physical/digital place names.'},
 human:{moment:'access',image:0,need:'Arthur wants a person to help when his plan is unfamiliar or changes.',gain:'A welcoming navigator can recognize personal needs and help him through an uncertain arrival.',cost:'Coverage, training and authority require recurring operating resources.',opening:'A staffed welcome supports Arthur even when digital services are phased.',future:'Navigators can eventually coordinate increasingly complex multi-service journeys.',design:'Protect approachable welcome locations, privacy, staff visibility and access to live status.'},
 network:{moment:'connected',image:0,need:'Arthur needs his information and next appointment to move between services.',gain:'Distinct departments remain specialized, with a shared itinerary linking the journey.',cost:'Every departmental boundary still needs a reliable handoff and linked scheduling.',opening:'Common directions and handoff protocols can improve the journey before major renovations.',future:'Shared status and protected slots can grow into closer coordination over time.',design:'Protect clear transfer routes, handoff areas, connectivity and service interfaces.'},
 core:{moment:'connected',image:1,need:'Arthur wants tests and consultations to feel like one episode, not separate visits.',gain:'Shared diagnostic adjacency shortens transfer routes and supports coordinated preparation.',cost:'Shared rooms do not share scheduling authority by themselves; change effort is substantial.',opening:'The core creates enduring physical benefit even if joint booking is phased.',future:'Integrated scheduling and coordinated capacity can unlock more value from the same spaces.',design:'Protect diagnostic adjacencies, preparation capacity, specialized systems and shared operational touchpoints.'},
 comes:{moment:'connected',image:2,need:'Arthur values fewer moves and less disruption between services.',gain:'Selected services can meet Arthur in adaptable care settings.',cost:'Staff, equipment, storage, cleaning and room readiness must move instead.',opening:'A limited group of compatible activities can be mobile before the full model is ready.',future:'Adaptable spaces and support infrastructure preserve a path to broader mobile clinical services.',design:'Protect selected flexible rooms, clean/dirty logistics, charging, clearances and dependable connectivity.'},
 fast:{moment:'adapt',image:0,need:'Arthur wants to leave promptly with a clear plan.',gain:'Early pharmacy, pickup and discharge preparation reduce avoidable departure delays.',cost:'Unexpected changes demand active reassessment and revised instructions.',opening:'Simple preparation checklists and early coordination can help immediately.',future:'Automated readiness and partner communication can grow around a dependable workflow.',design:'Protect pharmacy access, transition spaces, accessible pickup and order/status connectivity.'},
 adaptive:{moment:'adapt',image:1,need:'Arthur needs recovery that can adjust when his condition or timing changes.',gain:'Flexible recovery capacity offers time and appropriate monitoring when the plan shifts.',cost:'Staffing and clinical monitoring cannot automatically stretch with the room.',opening:'Selected recovery environments can support different compatible levels of observation.',future:'Infrastructure can accommodate more variable recovery pathways as staffing models mature.',design:'Protect suitable monitoring, utilities, visibility, staff support and safe recovery adjacencies.'},
 wellness:{moment:'adapt',image:2,need:'Arthur wants someone to own the next step after he leaves.',gain:'Medication, follow-up and ongoing care are treated as part of the same journey.',cost:'Partner referral acceptance, clinical accountability and information-sharing agreements take effort.',opening:'A named follow-up owner can improve continuity even with manual partner workflows.',future:'Virtual follow-up and richer closed-loop partner integration can mature later.',design:'Protect private education space, connected consult capacity and resilient partner interfaces.'}
};

const INVESTMENT_VISUALS={digital:'digital-story.webp',legible:'legible-wayfinding.webp',human:'human-guide.webp',network:'department-network.webp',core:'core-story.webp',fast:'work-2.webp',adaptive:'adapt-2.webp',wellness:'wellness-story.webp'};
function investmentScene(oid,variant='card'){
  const photo=INVESTMENT_VISUALS[oid];
  if(photo)return `<span class="design-scene ${variant} investment-art ${oid}-art"><img src="${assetURL('assets/'+photo)}" alt="Visual concept for ${escapeHTML(option(oid).name)}" loading="lazy"></span>`;
  const found=GAME.decisions.find(d=>d.options.some(o=>o.id===oid));
  const mid=found?.id==='arrival'?'access':found?.id==='care'?'connected':'adapt';
  const idx=found?.options.findIndex(o=>o.id===oid)||0;
  return designScene(mid,idx,variant);
}
function foregoneFutures(){
 const current=totals(),b=GAME.budgets;
 return GAME.decisions.flatMap(d=>d.options.filter(o=>o.id!==state.choices[d.id]).map(o=>{
   const proposed={...state.choices,[d.id]:o.id};const nt=totals(proposed);
   const deficit=Object.keys(b).map(k=>({k,over:nt[k]-b[k]})).filter(x=>x.over>0);
   return deficit.length?{option:o,deficit,from:option(state.choices[d.id])}:null;
 }).filter(Boolean));
}
function strategicAha(){
 const prime=option(state.choices[state.readiness.priority]);
 const deferred=GAME.decisions.filter(d=>d.id!==state.readiness.priority).map(d=>option(state.choices[d.id]));
 const insight={digital:'Arthur can arrive informed, but live diagnostic coordination still takes separate agreements.',legible:'Arthur can navigate the campus, but clear routes do not automatically connect schedules.',human:'Arthur can find personal help, but staff still need authority to fix handoffs.',network:'Departments can share an itinerary, but each service retains its own capacity constraints.',core:'Arthur’s labs and imaging can become one episode, but shared space alone cannot grant shared authority.',comes:'Arthur can move less, but staff, equipment and supplies must move more.',fast:'Arthur’s departure can be prepared early, but a changed clinical plan still needs flexible response.',adaptive:'Recovery can adapt, but flexible rooms need matching staffing and monitoring.',wellness:'Arthur can have follow-up ownership, but independent providers still have to accept the handoff.'};
 return {headline:insight[prime.id],deferred};
}

// These are essential operating/design consequences, not optional Learn More content.
// Registration authority is intentionally a later player decision, not silently decided here.
const ESSENTIAL_IMPLICATIONS={
 digital:'A digital itinerary must reflect live registration, lab and imaging status. Decide who owns registration and exceptions at opening.',
 legible:'Entries, sightlines and accessible routes must remain clear even when a service or appointment changes.',
 human:'Welcome staff need live appointment visibility and permission to resolve cross-service exceptions—not just directions.',
 network:'Separate departments need named handoff owners, shared visit status and reliable links between appointments.',
 core:'The diagnostic layout can be shared, but scheduling authority and responsibility for reassessment must be agreed.',
 comes:'Flexible rooms need mobile staff, equipment storage, charging, transport and turnover coordination.',
 fast:'Pharmacy readiness, pickup, education and clinical clearance must be confirmed by an accountable team.',
 adaptive:'Flexible recovery rooms require matching staffing, observation capability and access to clinical escalation.',
 wellness:'A named follow-up owner must confirm referral acceptance and information sharing with independent partners.'
};
function remainingText(){const t=totals(),b=GAME.budgets;return ['capital','change','operations'].map(k=>`${k[0].toUpperCase()+k.slice(1)} ${b[k]-t[k]} left`).join(' · ');}
function investmentImpact(n){
 const d=GAME.decisions[n-1],id=state.choices[d.id],o=option(id);
 if(!o){state.screen=`d${n}`;save();return render();}
 const st=INVESTMENT_STORIES[id];
 const nextD=GAME.decisions[n];
 const blocked=nextD?nextD.options.filter(x=>!completionExists({...state.choices,[nextD.id]:x.id})):[];
 const possible=nextD?nextD.options.filter(x=>completionExists({...state.choices,[nextD.id]:x.id})):[];
 const future = n===3?'You now choose which of your three investments becomes fully operational at opening. The others still create future value.':blocked.length?`${blocked.map(x=>x.name).join(' and ')} ${blocked.length===1?'is':'are'} out of reach within this opening-day resource envelope. Those futures can still be planned for later.`:'All next-stage choices remain possible, but every commitment uses finite resources.';
 const tradeoff = blocked.length
   ? `Because you selected ${o.name}, ${blocked[0].name} cannot also fit the current opening-day resource plan. It can remain a future-phase option.`
   : 'Your investment creates value. The resources left will limit what else can be fully operational at opening.';
 app.innerHTML=shell(`<section class="panel investment-reveal impact-v14">
   <div class="stage">Decision ${n} · Impact · 1 of 2</div>
   <h2>You invested in ${escapeHTML(o.name)}.</h2>
   <p class="lede compact-lede">One benefit for Arthur. One obligation for the campus.</p>
   <div class="impact-v14-main">
      ${investmentScene(id,'hero')}
      <div class="impact-v14-summary">
        <div><span class="impact-kicker">✓ Arthur gains</span><p>${escapeHTML(st.gain)}</p></div>
        <div><span class="impact-kicker">↔ ACHC takes on</span><p>${escapeHTML(st.cost)}</p></div>
      </div>
   </div>
   <div class="impact-v14-insight"><span class="impact-kicker">KEY DESIGN + OPERATIONS DECISION</span><strong>${escapeHTML(ESSENTIAL_IMPLICATIONS[id])}</strong></div>
   <div class="impact-v14-trade"><span class="impact-kicker">YOUR TRADE-OFF</span><p>${escapeHTML(tradeoff)}</p></div>
   <details class="impact-v14-more"><summary>Resources, phasing and deeper design impacts</summary>
     <div class="impact-v14-extra"><p><b>Invested:</b> Capital ${o.cost[0]} · Change ${o.cost[1]} · Operations ${o.cost[2]}</p>
     <p><b>Remaining:</b> ${escapeHTML(remainingText())}</p>
     <p><b>Opening possibility:</b> ${escapeHTML(st.opening)}</p>
     <p><b>Future value:</b> ${escapeHTML(st.future)}</p>
     <p><b>Design guardrail:</b> ${escapeHTML(st.design)}</p>
     ${momentLinkForChoice(d.id,id)}</div>
   </details>
   <div class="actions"><button class="primary" data-action="continue-impact" data-step="${n}">See what Arthur experiences →</button><button class="secondary" data-action="back" data-step="${n}">Reconsider investment</button></div>
 </section>`,n);
}

// One immediate, human-scale reveal for each investment. These scenes show
// value made possible by the investment, not guarantees that all systems are
// operating on day one (the readiness decision still comes later).
const ARTHUR_REVEALS = {
 digital:{step:'Arrival',title:'Arthur knows where to begin.',voice:'“I can see where I need to go first.”',moment:'Before leaving home, Arthur sees a clear itinerary for his lab, imaging and pre-check visits.',gain:'The digital investment helps him prepare and reduces the uncertainty of the first arrival.',limit:'If an appointment changes, live updates and an assisted fallback still depend on connected operations.',insight:'Digital arrival needs reliable information, wayfinding and human support.'},
 legible:{step:'Arrival',title:'The campus makes sense to Arthur.',voice:'“I can find the lab without guessing.”',moment:'Arthur follows recognizable landmarks and accessible routes from the front door to his first appointment.',gain:'The building itself helps him navigate, whether or not he uses a phone.',limit:'The physical route cannot tell him when the diagnostic schedule changes.',insight:'Clear circulation helps on day one; coordinated status is a separate investment.'},
 human:{step:'Arrival',title:'Someone knows Arthur is here.',voice:'“It helps to have someone I can ask.”',moment:'A welcome guide checks Arthur’s itinerary, asks what he needs and directs him toward the laboratory.',gain:'Human attention helps him feel understood instead of being passed from desk to desk.',limit:'The guide still needs current schedules and authority to solve a real exception.',insight:'A welcoming desk is useful; empowering the people there makes it effective.'},
 network:{step:'Labs → Imaging',title:'The departments can follow Arthur’s progress.',voice:'“At least the next team knows I’m coming.”',moment:'Arthur finishes his lab work, then travels to the imaging department with a shared itinerary.',gain:'The linked journey helps the next service anticipate him while departments retain specialized workflows.',limit:'Every service boundary still requires a dependable handoff and protected appointment capacity.',insight:'A common itinerary helps, but it does not eliminate departmental interfaces.'},
 core:{step:'Labs → Imaging',title:'Arthur’s tests feel closer together.',voice:'“This is starting to feel like one visit.”',moment:'Arthur moves between coordinated diagnostic spaces, with shared preparation and a more legible clinical route.',gain:'The physical investment can shorten transfers and create a platform for coordinated diagnostics.',limit:'Shared rooms do not automatically give teams shared scheduling authority.',insight:'Adjacency creates opportunity; governance converts it into integrated service.'},
 comes:{step:'Labs → Imaging',title:'More of the care comes to Arthur.',voice:'“I’m not walking the whole campus for every step.”',moment:'For compatible activities, Arthur stays in an adaptable setting as clinicians and equipment come to him.',gain:'Reducing unnecessary patient movement can make the pre-procedure visit less tiring.',limit:'The campus must now coordinate mobile equipment, staff time, cleaning and room readiness.',insight:'Less movement for Arthur means more deliberate movement for teams and resources.'},
 fast:{step:'Pre-check → Home',title:'Arthur leaves with fewer loose ends.',voice:'“We know what to do when procedure day arrives.”',moment:'Arthur and his wife receive an organized checklist for medications, pickup and the procedure-day plan.',gain:'Starting transition planning early reduces preventable delays and last-minute uncertainty.',limit:'An unexpected diagnostic finding could require the team to revise the plan.',insight:'Early preparation is valuable, provided the plan can also change.'},
 adaptive:{step:'Pre-check → Recovery',title:'Arthur has a plan that can adapt.',voice:'“If things take longer, there’s a plan for that too.”',moment:'The pre-check team explains how recovery space and observation could adapt to his needs.',gain:'A flexible recovery model preserves options when timing or observation requirements change.',limit:'Flexible space only works when staffing and clinical monitoring can adjust too.',insight:'Adaptable rooms require an equally adaptable operating model.'},
 wellness:{step:'Pre-check → Beyond campus',title:'Arthur knows who follows through.',voice:'“I know who to call, even after I go home.”',moment:'Arthur and his wife leave the consultation with a named follow-up contact and a clearer medication and recovery pathway.',gain:'Connecting future services and follow-up helps Arthur feel supported beyond the procedure.',limit:'Partner capacity, referral acceptance and information-sharing agreements are not automatic.',insight:'A referral becomes continuity only when someone owns the next step.'}
};
function investmentReveal(n){
 const d=GAME.decisions[n-1],id=state.choices[d.id],o=option(id);
 if(!o){state.screen=`d${n}`;save();return render();}
 const st=INVESTMENT_STORIES[id],r=ARTHUR_REVEALS[id];
 app.innerHTML=shell(`<section class="panel arthur-reveal"><div class="stage">Decision ${n} · Arthur’s reveal · 2 of 2</div><h2>${escapeHTML(r.title)}</h2><p class="lede">${escapeHTML(r.step)} · A glimpse of what your investment makes possible</p><div class="reveal-layout"><div class="reveal-scene">${investmentScene(id,'hero')}<div class="reveal-speech">${escapeHTML(r.voice)}</div></div><div class="reveal-content"><div class="reveal-story">${escapeHTML(r.moment)}</div><div class="reveal-gain"><strong>✓ Your investment helps</strong><p>${escapeHTML(r.gain)}</p></div><div class="reveal-limit"><strong>↔ What it still needs</strong><p>${escapeHTML(r.limit)}</p></div></div></div><div class="reveal-insight"><strong>Design insight</strong><span>${escapeHTML(r.insight)}</span>${momentLinkForChoice(d.id,id)}</div><p class="reveal-footnote">This is the value of the chosen future. You will decide what can be fully operational at opening after all three investments.</p><div class="actions"><button class="primary" data-action="continue-reveal" data-step="${n}">${n===3?'Choose what goes live at opening →':'Continue to decision '+(n+1)+' →'}</button><button class="secondary" data-action="return-impact" data-step="${n}">Back to investment impact</button></div></section>`,n);
}

const TRADEOFF_SCENES={
 arrival:{headline:'Arthur has a clearer arrival—but the next change may need manual help.',moment:'The front door and planned journey still improve. When Arthur’s lab or imaging time shifts, the full arrival operating model may need a navigator or a later-phase integration.',design:'Preserve wayfinding, a staffed exception point and access to live service information.'},
 care:{headline:'Arthur can move through a better diagnostic environment—but the schedule may not move with him.',moment:'The diagnostic investment improves the spaces and handoffs. If imaging runs late, the shared scheduling authority planned earlier is no longer funded for opening day.',design:'Protect shared clinical touchpoints and communications even if a coordinated booking function is phased.'}
};
function tradeoffScreen(){
 const t=state.tradeoff;
 if(!t||!t.lost?.length){state.screen=`reveal${t?.step||2}`;save();return render();}
 const newly=option(state.choices[GAME.decisions[t.step-1].id]);
 const choices=t.lost.map(k=>({stage:k,model:WATERSHEDS[k].options.find(x=>x.id===state.watersheds[k]),scene:TRADEOFF_SCENES[k]})).filter(x=>x.model);
 const keyMoment=choices.find(x=>x.stage==='care')||choices[0];
 const short=choices.map(x=>x.model.title).join(' and ');
 app.innerHTML=shell(`<section class="panel tradeoff-reveal" aria-labelledby="tradeoff-title">
 <div class="stage">INVESTMENT ${t.step} · CONSEQUENCE · THE FUTURE SHIFTS</div>
 <h2 id="tradeoff-title">Arthur gains something. Another promise must wait.</h2>
 <p class="lede">Your investment in <strong>${escapeHTML(newly.name)}</strong> helps Arthur. But its costs change what ACHC can operate at opening.</p>
 <div class="tradeoff-two"><article class="tradeoff-gain"><span>✓ WHAT YOU GAINED</span><h3>${escapeHTML(newly.name)}</h3><p>${escapeHTML(INVESTMENT_STORIES[newly.id].gain)}</p></article><article class="tradeoff-phase"><span>↗ WHAT CHANGED AT OPENING</span><h3>${escapeHTML(short)}</h3><p>Previously affordable. Now phased by the resources this investment uses. The design can still be protected.</p></article></div>
 <div class="tradeoff-arthur"><div class="tradeoff-symbol">A</div><div><span>WHAT ARTHUR MAY EXPERIENCE AT OPENING</span><p><strong>${escapeHTML(keyMoment.scene.headline)}</strong> ${escapeHTML(keyMoment.scene.moment)}</p></div></div>
 <div class="tradeoff-takeaway"><b>DESIGN AHA</b><span>You designed the connection. You have not yet funded every coordination step needed to operate it at opening.</span></div>
 <details class="tradeoff-details"><summary>What must ACHC preserve for a later phase?</summary>${choices.map(x=>`<p><b>${escapeHTML(x.model.title)}:</b> ${escapeHTML(x.scene.design)}</p>`).join('')}</details>
 <div class="actions"><button class="primary" data-action="tradeoff-next">Continue to Arthur’s reveal →</button><button class="secondary" data-action="tradeoff-reconsider">Reconsider this investment</button></div></section>`,t.step);
}
function continueImpact(n){if(n<1||n>3||!state.choices[GAME.decisions[n-1].id])return;state.screen=state.tradeoff?.step===n && state.tradeoff.lost.length?'tradeoff':`reveal${n}`;save();render();}
function continueReveal(n){if(n<1||n>3||!state.choices[GAME.decisions[n-1].id])return;state.screen=`watershed${n}`;save();render();}
function back(n){
 if(n<1||n>3)return;
 for(let i=n-1;i<GAME.decisions.length;i++)delete state.choices[GAME.decisions[i].id];
 state.readiness=null;state.tradeoff=null;state.strengthened=null;state.completed=false;state.commitment=null;state.reserveApplied=false;for(let i=n-1;i<3;i++)delete state.watersheds[GAME.decisions[i].id];
 state.screen=`d${n}`;save();render();
}
const REGISTRATION={
 central:{name:'Centralized registration',gain:'One common Covenant-operated intake and welcome process.',cost:'Independent providers may still require their own registration, consent and billing steps.',ops:'Define registration boundaries, identity exceptions and which partner processes cannot be completed centrally.',place:'Provide one prominent welcome with private exceptions and clear partner-service routing.'},
 department:{name:'Department / setting registration',gain:'Each service retains control of its own eligibility, privacy and intake workflow.',cost:'Arthur can be asked to repeat details and navigate several desks.',ops:'Create consistent referral instructions and named handoff owners across organizations.',place:'Allow local registration points, visible service entries and accessible circulation between them.'},
 federated:{name:'Federated welcome',gain:'One campus welcome and identity guidance with service-specific registration where required.',cost:'Shared status, consent and partner agreements must be negotiated and maintained.',ops:'Agree who shares what information, reconciles identity, manages exceptions and accepts referrals.',place:'Combine common welcome infrastructure with flexible private intake capacity for providers.'}
};
// One watershed moment after each investment, not another investment round.
// These operating-model choices have real consequences in playState() and design outputs.
const WATERSHEDS={
 arrival:{label:'ARRIVAL · THREE BUILDINGS',question:'Who owns Arthur’s welcome across the campus?',intro:'Arthur moves among three buildings and may visit independent providers. Decide how the front door works.',why:'One campus experience does not require one organization—but it does require ownership.',options:[
  {id:'central',title:'One central welcome',image:'assets/shift-arrival-central.webp',icon:'⌂',layout:'hub',gain:'One recognizable first stop',cost:'Partner intake may still be separate',design:'Main welcome, private exception space, clear connections to all buildings'},
  {id:'department',title:'Register at each service',image:'assets/shift-arrival-department.webp',icon:'▦',layout:'nodes',gain:'Local provider control',cost:'More check-ins and service-level queues',design:'Distributed intake points, consistent signs, accessible paths'},
  {id:'federated',title:'Shared welcome + local intake',image:'assets/shift-arrival-federated.webp',icon:'↔',layout:'bridge',gain:'One guided journey across providers',cost:'Agreements, status sharing and exception owners',design:'Common welcome plus partner-specific private intake capability'}]},
 care:{label:'CARE · CAPACITY',question:'Who can change Arthur’s diagnostic sequence?',intro:'Labs, imaging and pre-check may sit in different buildings. When timing shifts, who can reassign appointments?',why:'Shared space is helpful. Shared authority is what changes the schedule.',options:[
  {id:'local',title:'Each department decides',image:'assets/shift-care-local.webp',icon:'▦',layout:'nodes',gain:'Teams protect specialized capacity',cost:'Arthur can wait across disconnected queues',design:'Clear handoff stations and decentralized support areas'},
  {id:'coordinator',title:'Campus flow coordinator',image:'assets/shift-care-coordinator.webp',icon:'◉',layout:'hub',gain:'One owner can negotiate the next slot',cost:'Needs staffing, real-time visibility and escalation rules',design:'Distributed status displays and a coordination touchdown space'},
  {id:'shared',title:'Shared clinical + ops authority',image:'assets/shift-care-shared.webp',icon:'↔',layout:'bridge',gain:'Clinical and operations leaders can resequence care',cost:'Requires formal decision rights and partner agreements',design:'Common capacity data, resilient communications and team workpoints'}]},
 leave:{label:'RESPONSE · ADAPTABLE CAMPUS',question:'What happens when the expected pathway changes?',intro:'Urgent care demand rises and Arthur’s procedure plan changes. What must the campus be ready to reorganize?',why:'Flexibility is not a room type. It is space, staffing and an agreed response.',options:[
  {id:'fixed',title:'Protect specialized settings',image:'assets/shift-leave-fixed.webp',icon:'▦',layout:'nodes',gain:'Predictable workflows and dedicated resources',cost:'Surges require escalation and external transfer capacity',design:'Defined triage, separation, recovery and transfer routes'},
  {id:'flex',title:'Flexible care + recovery zones',image:'assets/shift-leave-flex.webp',icon:'⇄',layout:'bridge',gain:'Adapt select compatible spaces to changing demand',cost:'Cross-trained staffing, monitoring and cleaning must keep up',design:'Universal room provisions, equipment storage and infection-prevention zoning'},
  {id:'response',title:'Coordinated campus response',image:'assets/shift-leave-response.webp',icon:'◉',layout:'hub',gain:'See pressure and assign an accountable response',cost:'Decision authority and communications require sustained staffing',design:'Clinical/ops coordination touchpoints, acuity escalation and transfer pathways'}]}
};
function watershedScreen(n){
 const key=GAME.decisions[n-1].id,w=WATERSHEDS[key];const selected=state.watersheds[key]||null;
 const chosen=w.options.find(o=>o.id===selected);
 app.innerHTML=shell(`<section class="panel watershed-screen"><div class="stage">WATERSHED ${n} OF 3 · ${w.label}</div><h2>${w.question}</h2><p class="watershed-deck">${w.intro}</p><div class="watershed-grid">${w.options.map(o=>`<button class="watershed-choice ${selected===o.id?'is-selected':''}" data-action="watershed-select" data-stage="${key}" data-value="${o.id}" aria-pressed="${selected===o.id}"><span class="watershed-visual"><img src="${assetURL(o.image)}" alt="${escapeHTML(o.title)} — illustrative design approach" loading="eager"></span><strong>${o.title}</strong><span class="gain">✓ ${o.gain}</span><span class="burden">↔ ${o.cost}</span><span class="operating-commitment">${(MODEL_REQUIREMENTS[key][o.id][0]+MODEL_REQUIREMENTS[key][o.id][1]+MODEL_REQUIREMENTS[key][o.id][2])?'Opening activation needs additional capacity':'Can use existing operating model'}</span></button>`).join('')}</div><div class="watershed-bottom"><div><span class="watershed-caption">THE DESIGN AHA</span><strong>${chosen?escapeHTML(chosen.design):escapeHTML(w.why)}</strong></div><div class="actions"><button class="primary" data-action="watershed-confirm" data-step="${n}" ${chosen?'':'disabled'}>See what your design changes →</button><button class="secondary" data-action="watershed-back" data-step="${n}">Back to Arthur’s reveal</button></div></div></section>`,n);
}
function watershedSelect(stage,value){
 if(!WATERSHEDS[stage]?.options.some(o=>o.id===value))return;
 state.watersheds[stage]=value;state.readiness=null;state.reserveApplied=false;state.commitment=null;save();render();
}
function watershedConfirm(n){
 const d=GAME.decisions[n-1];if(!WATERSHEDS[d.id].options.some(o=>o.id===state.watersheds[d.id]))return;
 state.screen=`shift${n}`;event('watershed_selected',{stage:d.id,choice:state.watersheds[d.id]});render();
}
// One short environmental pause, following each watershed decision.
// This stage has no new spend or score. It translates the chosen operating model
// into a tangible physical, workforce and digital implication.
const SHIFT_IMPACTS={
 arrival:{
  central:{head:'One recognizable front door.',arch:'A prominent welcome, private exception support and clear routes between all three buildings.',ops:'A central arrival team guides Arthur; independent providers still own their specialized intake.',eng:'Common arrival status, accessible check-in and reliable links to separate provider services.',arthur:'Arthur knows where to begin, but may still check in again with a partner.',insight:'One first stop does not eliminate every provider boundary.'},
  department:{head:'Each service keeps its own front door.',arch:'Clear department entries, appropriately sized local check-in and easy-to-follow accessible routes.',ops:'Each service owns intake; a handoff process must keep Arthur from getting lost between desks.',eng:'Consistent signage and digital route instructions even when registration systems differ.',arthur:'Arthur sees familiar local teams, but must follow several check-in steps.',insight:'Local independence shifts more wayfinding work onto Arthur.'},
  federated:{head:'A shared welcome bridges different organizations.',arch:'A common welcome with concierge touchpoints and private partner-specific intake space.',ops:'Navigation staff need visibility of arrivals and named owners for exceptions between services.',eng:'Role-based status exchange, patient navigation and secure partner connection points.',arthur:'Arthur experiences one guided route even when providers register him separately.',insight:'One journey needs shared ownership—not necessarily one system.'}},
 care:{
  local:{head:'Specialized departments retain their own capacity.',arch:'Distinct diagnostics, preparation and consultation destinations connected by accessible routes.',ops:'Service teams protect their own slots; escalation and agreed handoffs remain critical.',eng:'Reliable appointment status exchange and clear service-by-service communications.',arthur:'Arthur can complete each test, but delays may still ripple across separate queues.',insight:'Protected specialty capacity does not automatically connect the schedule.'},
  coordinator:{head:'A coordinator can negotiate Arthur’s next step.',arch:'Small flow-coordination workpoints and status visibility near service interfaces.',ops:'A named coordinator needs scheduling access, escalation protocols and service contacts.',eng:'A shared operational picture, timely status updates and reliable team communications.',arthur:'When imaging falls behind, someone can try to protect his next appointment.',insight:'Visibility is valuable when a person can act on it.'},
  shared:{head:'Clinical and operations teams can resequence care.',arch:'Coordinated diagnostic access, flexible team touchdown areas and clear travel routes.',ops:'Clinical authority and scheduling authority agree who can reprioritize competing needs.',eng:'Common readiness and capacity information, secure communications and resilient integration.',arthur:'The team can reconsider his sequence when the plan changes, not just report the delay.',insight:'Shared authority—not shared walls—is what can change the schedule.'}},
 leave:{
  fixed:{head:'Specialized settings remain protected.',arch:'Purpose-designed treatment, recovery and triage areas with safe separation and transfer paths.',ops:'Dedicated teams keep predictable workflows while higher acuity follows explicit escalation routes.',eng:'Specialty clinical services, appropriate monitoring and dependable transfer communication.',arthur:'His planned pathway remains clear, but changes may require a different setting or transfer.',insight:'Specialization improves reliability while limiting how far capacity can flex.'},
  flex:{head:'Selected spaces can adapt to changing needs.',arch:'Compatible recovery/observation rooms, storage, support space and infection-prevention zoning.',ops:'Qualified staff, turnover, cleaning and equipment availability must change with the room use.',eng:'Adaptable power, communications, monitoring and appropriate room-specific services.',arthur:'Arthur can remain in a suitable setting longer if the team and equipment are available.',insight:'Flexible rooms work only when staffing and support flex with them.'},
  response:{head:'One campus response coordinates competing demand.',arch:'Distributed response touchpoints and clear clinical escalation and transport paths.',ops:'Clinical and operational leaders need shared visibility, staffing and decision rights.',eng:'Live capacity signals, dependable communications and escalation/transfer coordination tools.',arthur:'His change in plan is visible to the people who can coordinate the next safe step.',insight:'A command function is accountable action, not just a dashboard.'}}
};
function designShiftScreen(n){
 const stage=GAME.decisions[n-1].id,w=WATERSHEDS[stage],key=state.watersheds[stage];
 const chosen=w.options.find(x=>x.id===key),s=SHIFT_IMPACTS[stage]?.[key];
 if(!chosen||!s){state.screen=`watershed${n}`;save();return render();}
 const photo=`assets/shift-${stage}-${key}.webp`;
 app.innerHTML=shell(`<section class="panel design-shift-screen">
 <div class="stage">DESIGN SHIFT ${n} OF 3 · THE ENVIRONMENT CHANGES</div>
 <h2>${escapeHTML(s.head)}</h2><p class="shift-intro">You chose <b>${escapeHTML(chosen.title)}</b>. Here is what ACHC must make possible.</p>
 <div class="shift-layout"><div class="shift-image"><img src="${assetURL(photo)}" alt="Illustrative environment for ${escapeHTML(chosen.title)}" loading="eager"><span class="shift-photo-note">Illustrative design direction, not an approved ACHC layout</span></div>
 <div class="shift-implications">
 <div class="shift-impact"><span class="shift-icon">⌂</span><div><strong>Architecture</strong><p>${escapeHTML(s.arch)}</p></div></div>
 <div class="shift-impact"><span class="shift-icon">♧</span><div><strong>Operations & staffing</strong><p>${escapeHTML(s.ops)}</p></div></div>
 <div class="shift-impact"><span class="shift-icon">▣</span><div><strong>Engineering & digital</strong><p>${escapeHTML(s.eng)}</p></div></div>
 </div></div>
 ${(()=>{const m=modelReadinessNote(stage);const committed=totals(),b=GAME.budgets;const insufficient=RESOURCE_NAMES.filter((k,i)=>committed[k]+m.req[i]>b[k]);return `<div class="shift-readiness ${m.can?'ready':'phased'}"><span class="shift-readiness-title">${m.can?'✓ Affordable now—if prioritized; later investments may change this':'↗ Future design enabled; full operation must be phased'}</span><span>${m.can?`Operating commitment: ${m.label}. This would use some of your remaining capacity.`:`Not enough ${insufficient.join(' and ')} capacity to activate this full model now. The spatial and technology design can still be protected.`}</span><small>${m.can?'Opening-day readiness is confirmed after all three investments; a later choice can use this capacity.':'Your investment still creates value; this operating model needs later organizational readiness.'}</small></div>`;})()}
 <div class="shift-arthur"><span class="shift-label">WHAT ARTHUR EXPERIENCES</span><strong>${escapeHTML(s.arthur)}</strong></div>
 <div class="shift-footer"><div class="shift-insight"><span>THE DESIGN AHA</span><b>${escapeHTML(s.insight)}</b></div><div class="actions"><button class="secondary" data-action="shift-back" data-step="${n}">← Reconsider this model</button><button class="primary" data-action="shift-next" data-step="${n}">${n===3?'Set opening-day readiness →':`Continue to investment ${n+1} →`}</button></div></div>
 </section>`,n);
}
function shiftNext(n){
 const stage=GAME.decisions[n-1]?.id;
 if(!stage||!state.watersheds[stage]){state.screen=`watershed${n}`;save();return render();}
 state.screen=n<3?`d${n+1}`:'readiness';event('design_shift_seen',{stage,option:state.watersheds[stage]});render();
}
function shiftBack(n){state.screen=`watershed${n}`;save();render();}
function watershedBack(n){state.screen=`reveal${n}`;save();render();}
function reserveAvailable(){const t=resourceTotals(),b=GAME.budgets;return state.reserveApplied || (b.change-t.change>=1 && b.operations-t.operations>=1);}
function reserveWouldHelp(){
 if(!state.readiness)return false;
 const before=state.reserveApplied;
 state.reserveApplied=false;
 let p;
 try{p=playState();}finally{state.reserveApplied=before;}
 return p.moments[2].status==='hurt' || p.moments[3].status==='fragile';
}
function usableReserve(){return reserveAvailable() && (state.reserveApplied || reserveWouldHelp());}

function readinessScreen(){
 if(ids().length!==3 || !state.watersheds.arrival || !state.watersheds.care || !state.watersheds.leave){state.screen='watershed3';save();return render();}
 const ready=state.readiness||{};
 app.innerHTML=shell(`<section class="panel compact-readiness"><div class="stage">OPENING DAY · WHAT WILL BE READY?</div><h2>You cannot activate everything at opening.</h2><p class="lede">Each investment has value. Choose one to operate fully first; the others remain enabled for later.</p><div class="readiness-mini">${GAME.decisions.map(d=>{const o=option(state.choices[d.id]);return `<label class="priority-tile ${ready.priority===d.id?'selected':''}"><input type="radio" name="priority" value="${d.id}" ${ready.priority===d.id?'checked':''}><span class="priority-title">${o.name}</span><small>${modelCanActivate(d.id)?`Can activate operating model · ${modelRequirements(d.id).map((v,i)=>v?`${v} ${RESOURCE_NAMES[i]}`:'').filter(Boolean).join(' + ')||'No extra cost'}`:'Investment ready; operating model phased'}</small></label>`}).join('')}</div><div class="readiness-recap"><strong>Your operating-model choices</strong><span>Welcome: ${escapeHTML(WATERSHEDS.arrival.options.find(o=>o.id===state.watersheds.arrival).title)}</span><span>Care: ${escapeHTML(WATERSHEDS.care.options.find(o=>o.id===state.watersheds.care).title)}</span><span>Response: ${escapeHTML(WATERSHEDS.leave.options.find(o=>o.id===state.watersheds.leave).title)}</span></div><div class="readiness-guardrail"><strong>DESIGN DOES NOT EQUAL DAY-ONE OPERATIONS</strong><p>${GAME.decisions.map(d=>`${escapeHTML(option(state.choices[d.id]).name)}: ${modelCanActivate(d.id)?'Model currently affordable if selected':'Design value preserved; full operating model requires a later phase'}`).join(' · ')}</p></div><p class="readiness-note">Choose which investment to prioritize. The selected operating model activates only if your remaining resources cover its additional Change, Operations and infrastructure burden; otherwise the investment contributes its baseline value while the fuller model remains a future commitment.</p><div id="msg" class="error" role="status" aria-live="polite"></div><div class="actions"><button class="primary" data-action="set-readiness">Test the campus under pressure →</button><button class="secondary" data-action="watershed-back" data-step="3">Reconsider response model</button></div></section>`,4);
}
function setReadiness(){
 const p=document.querySelector('input[name="priority"]:checked')?.value;
 const r=state.watersheds.arrival;
 if(!['arrival','care','leave'].includes(p)||!REGISTRATION[r]){document.getElementById('msg').textContent='Choose one opening-day priority to continue.';return;}
 state.readiness={priority:p,registration:r};state.strengthened=state.choices[p];state.reserveApplied=false;
 state.completed=false;state.commitment=null;state.screen='disruption';event('opening_day_decided',{priority:p,registration:r,watersheds:state.watersheds,operatingModelReady:modelActive(p)});render();
}
function summary(){return GAME.decisions.map(d=>{const o=option(state.choices[d.id]);return `<div><small>${escapeHTML(d.title)}</small><strong>${o?escapeHTML(o.name):'—'}</strong></div>`;}).join('');}
// v0.3 story engine: discrete moments, never a single threshold hiding other effects.
const SEVERITY={helped:2,fragile:1,hurt:0};
function verdict(status,title,detail,why){return {status,title,detail,why};}
function playState(){
  const a=state.choices.arrival,c=state.choices.care,l=state.choices.leave;
  const strong=state.strengthened;
  const sc=scores();
  // Diagnostic re-plan depends on shared clinical context AND ability to move the plan.
  let clinical;
  if(c==='core') clinical=verdict('helped','One diagnostic episode','Shared preparation and diagnostic access let Arthur’s plan be resequenced.','This works only when booking rules and clinical responsibility are genuinely shared.');
  else if(c==='comes') clinical=verdict('fragile','The team must come to Arthur','Arthur stays in place, but specialist review and the additional diagnostic require coordinated staff and mobile equipment.','Patient movement is reduced; operational movement is increased.');
  else clinical=verdict('fragile','Connected departments, separate queues','The result can travel between departments, but Arthur’s next step competes with independently managed appointments.','A shared itinerary does not guarantee control of linked capacity.');
  if(c==='network'&&strong==='network')clinical=verdict('helped','Linked slots are protected','The strengthened network supports a rebooked test and an accountable interdepartmental handoff.','Protected slots and service ownership make a distributed model work.');
  if(c==='comes'&&strong==='comes')clinical=verdict('helped','Mobile resources respond','The distributed-care platform locates equipment and brings the next clinical step to Arthur.','This depends on mobilization protocols, tracking and room readiness.');
  // An unmanaged front door can undermine otherwise well-linked care.
  if(a==='digital'&&c==='network'&&strong!=='network')clinical=verdict('hurt','The itinerary changes faster than the handoff','Arthur receives an updated itinerary, but no single team has committed to the new diagnostic slot.','Digital directions cannot substitute for clinical acceptance of the next step.');
  let ops;
  if(c==='core') ops=verdict('fragile','Shared space, contested capacity','The shared diagnostic core helps the team see the bottleneck, but specialties still have to release capacity.','Adjacency is not the same thing as joint scheduling authority.');
  else if(c==='comes') ops=verdict('fragile','Arthur waits; teams and equipment move','The delayed diagnostic pushes work onto mobile teams and equipment routes rather than onto Arthur’s feet.','Flexible patient space creates staff movement, storage and transport demands.');
  else ops=verdict('hurt','Separate queues absorb the delay','Each department protects its own schedule; Arthur’s procedure window becomes harder to hold.','Cross-department escalation needs a named decision maker and protected linked slots.');
  if(c==='core'&&['core','adaptive'].includes(strong))ops=verdict('helped','One team reallocates diagnostic capacity','A strengthened shared core supports an authorized adjustment to room, staff and diagnostic availability.','Joint resource oversight needs a real operational owner.');
  if(c==='comes'&&strong==='comes')ops=verdict('helped','Mobile teams absorb the change','The strengthened distributed-care platform helps move equipment and staff into the right setting.','This requires reliable staffing coverage and equipment availability.');
  if(c==='network'&&strong==='network')ops=verdict('fragile','Linked slots protect some capacity','Protected cross-service slots reduce the impact, but the procedure window remains exposed to competing demand.','A connected schedule helps without creating extra diagnostic capacity.');
  if(l==='adaptive'&&ops.status==='hurt')ops=verdict('fragile','Recovery can absorb the delay','Different recovery settings protect some procedural capacity, although diagnostic coordination is still weak.','Flexible recovery needs staffing and monitoring that can move with demand.');
  let home;
  if(l==='fast')home=verdict('fragile','Departure was planned for yesterday’s pathway','Pickup and medications were prepared early, but the unexpected finding requires the plan to be checked again.','A fast exit is not a complete transition when clinical needs change.');
  if(l==='adaptive')home=verdict('fragile','Recovery adapts; follow-up is still a handoff','Arthur can be monitored for longer, but the new clinical finding still needs a named follow-up owner.','Adaptable recovery space does not automatically close the loop after discharge.');
  if(l==='wellness')home=verdict('helped','Someone owns Arthur’s next step','Medication, follow-up and partner communication remain part of one care episode.','The partner or receiving team must actually accept responsibility.');
  if(l==='fast'&&c==='network'&&strong!=='fast')home=verdict('hurt','Fast exit, unfinished transition','The disrupted visit invalidates early discharge assumptions; pickup, medication and follow-up may be out of sync.','Preparation does not replace reassessment and confirmed ownership.');
  if(l==='fast'&&strong==='fast')home=verdict('helped','Departure is rebuilt around new information','Responsive departure updates medications and pickup after the revised plan is confirmed.','The strengthened departure process closes the loop on changes.');
  if(l==='adaptive'&&strong==='adaptive')home=verdict('helped','Recovery and transition are actively reassessed','Flexible staffing and monitoring give Arthur time for clinical reassessment and an orderly transition.','An assigned clinician still needs to confirm follow-up ownership.');
  if(l==='wellness'&&c==='network'&&strong!=='wellness'&&strong!=='network')home=verdict('fragile','A referral exists; acceptance is uncertain','Connected wellness identifies next steps, but separated departments may not verify that a partner accepted the referral.','A referral is not a closed-loop handoff.');
  // Arrival is not erased by a strong care model.
  let access;
  if(a==='digital')access=verdict(strong==='digital'?'helped':'fragile','Arrival by digital itinerary',strong==='digital'?'Arthur receives accessible updated directions as the plan changes.':'Arthur receives updates, but directions may no longer reflect the changed clinic or timing.','A current source of truth and human fallback are essential.');
  else if(a==='legible')access=verdict('helped','A building Arthur can read','Visible routes and landmarks let Arthur navigate without depending on his phone.','Staff and signs must still address changed clinical destinations.');
  else access=verdict('helped','A human helps Arthur reorient','The welcome guide identifies the changed needs and helps coordinate the next destination.','The guide requires access to current status and someone empowered to act.');
  if(a==='human'&&strong==='human'&&ops.status==='hurt')ops=verdict('fragile','The navigator escalates the conflict','Arthur’s guide can identify a decision maker and help protect the next step, but the capacity constraint remains.','Human authority can resolve an escalation, not manufacture a free diagnostic room.');
  // Distinguish designed future capability from capability operational on opening day.
  const priority=state.readiness?.priority,registration=state.readiness?.registration;
  if((priority!=='arrival'||!modelActive('arrival'))&&access.status==='helped')access=verdict('fragile','Arrival design is not fully operational yet',access.detail+' Opening-day teams still bridge gaps manually.','Enabling the building does not make the arrival model operational.');
  if((priority!=='care'||!modelActive('care'))&&clinical.status==='helped')clinical=verdict('fragile','Care design awaits operational readiness',clinical.detail+' The joint service rules are not fully live yet.','Co-location or interoperability is not equivalent to operational coordination.');
  if((priority!=='care'||!modelActive('care'))&&ops.status==='helped')ops=verdict('fragile','Capacity coordination is not fully live',ops.detail+' Staff still negotiate exceptions manually.','Unfunded operational authority cannot be assumed.');
  if((priority!=='leave'||!modelActive('leave'))&&home.status==='helped')home=verdict('fragile','Departure capability remains a future commitment',home.detail+' The complete follow-through workflow is not yet operational.','A future capability does not automatically deliver day-one value.');
  // An independent specialist must accept a new referral. Sharing a campus is not shared governance.
  let partner;
  if(registration==='central')partner=verdict('fragile','One welcome, a second organization','The common desk has prepared Arthur, but the independent specialist still needs separate registration and has not accepted the urgent referral.','Central registration cannot promise an independent provider’s capacity or consent process.');
  else if(registration==='department')partner=verdict('fragile','Separate desks, separate systems','The partner can manage its own intake, but Arthur repeats details and needs a tracked cross-organization handoff.','Local autonomy preserves service control at the expense of journey continuity.');
  else partner=verdict('fragile','Shared welcome, negotiated boundaries','The federated welcome shares routing and permitted status information, but the specialist must still confirm acceptance under a partner agreement.','A federated model needs ongoing governance and clear exceptions; it is not automatically seamless.');
  if(registration==='federated'&&modelActive('care'))partner=verdict('helped','The independent partner accepts the handoff','A prepared cross-provider workflow confirms the specialist’s acceptance while the partner retains its own intake and governance.','A shared welcome succeeds only when cross-organization acceptance and escalation are operational.');
  if(registration==='department'&&modelActive('care'))partner=verdict('helped','A manual but owned partner handoff','The specialist completes local intake, while an accountable coordinator verifies acceptance and updates Arthur’s pathway.','Coordinated handoffs can work without one registration system, but require staff time.');
  if(registration==='central'&&modelActive('care'))partner=verdict('fragile','The second registration is actively managed','The independent provider retains separate requirements, but a named coordinator confirms intake and appointment acceptance.','A centralized welcome can be effective without pretending to control partner systems.');
  // The three watershed choices determine whether envisioned capabilities have the operating model to support them.
  const wc=state.watersheds.care,wr=state.watersheds.leave;
  // Envisioned authority does not create opening-day operational capacity without resources.
  if(priority==='care' && !modelActive('care') && ops.status==='helped')ops=verdict('fragile','Design-ready, operationally phased',ops.detail+' The governance, staffing and data needed for full authority are not yet funded.','Physical enablement and an operating model are separate commitments.');
  if(wc==='local' && clinical.status==='helped')clinical=verdict('fragile','Shared places, separate decision rights','Arthur benefits from the connected spaces, but each diagnostic service still controls its own capacity.','Co-location does not remove the need for an agreed scheduling owner.');
  if(wc==='local' && ops.status==='helped')ops=verdict('fragile','Capacity exists, coordination is local','Departments may negotiate changes, but no one has campus-wide reallocation authority.','Preserving local authority demands disciplined handoffs.');
  if((wc==='coordinator'||wc==='shared') && modelActive('care') && ops.status==='hurt')ops=verdict('fragile','A coordinator brokers the next step','A named coordinator negotiates a change, but capacity and clinical approvals are still limited.','Visibility plus an escalation owner can reduce delay without inventing extra slots.');
  if(wc==='shared' && modelActive('care') && ops.status==='fragile')ops=verdict('helped','A clinical and operational team acts','The team has an agreed mechanism to safely review the sequence and reassign available capacity.','Clinical judgment and operational scheduling must be jointly accountable.');
  if(wr==='fixed' && ops.status==='helped')ops=verdict('fragile','Specialized capacity needs careful transfers',ops.detail+' Dedicated settings still need explicit transfer and surge procedures.','Specialized rooms are valuable but not infinitely adaptable.');
  if(wr==='flex' && modelActive('leave') && home.status==='fragile')home=verdict('helped','Recovery adapts to his needs','Compatible observation capacity and a staffed recovery plan give Arthur more time when necessary.','Flexibility requires staffing, monitoring, cleaning and infection-prevention provisions.');
  if(wr==='response' && modelActive('leave') && ops.status==='hurt')ops=verdict('fragile','A campus response is activated','Clinical and operations leaders see the pressure and assign an owner, though no additional clinical capacity is created.','The coordination function is authority and action, not just a dashboard.');
  if(state.reserveApplied && reserveAvailable()){
    if(ops.status==='hurt')ops=verdict('fragile','Reserve supports a manual recovery','Available change and operations capacity supports a temporary coordinator and approved schedule recovery.','Uncommitted capacity can support exceptions, not substitute for clinical resources.');
    else if(partner.status==='fragile')partner=verdict('helped','Reserve supports an owned partner handoff','A temporary navigator confirms the external provider’s acceptance and communicates the new itinerary.','Use the reserve to close an accountable handoff, subject to partner acceptance.');
  }
  const moments=[{key:'arrival',...access},{key:'clinical',...clinical},{key:'ops',...ops},{key:'partner',...partner},{key:'home',...home}];
  const counts={helped:0,fragile:0,hurt:0};moments.forEach(m=>counts[m.status]++);
  const headline=counts.hurt>=2?'Several connections fail under pressure':counts.hurt===1?'One critical connection breaks':counts.fragile>=3?'The journey works, but depends on extra effort':'A connected journey with visible dependencies';
  return {moments,counts,headline,sc};
}
function stamp(m){return `<span class="status status-${m.status}">${m.status==='helped'?'Helped':m.status==='fragile'?'Helped, but fragile':'Hurt'}</span>`;}
function momentCard(m){return `<article class="moment-card"><div class="moment-top">${stamp(m)}</div><h3>${escapeHTML(m.title)}</h3><p>${escapeHTML(m.detail)}</p><p class="why"><strong>Design insight:</strong> ${escapeHTML(m.why)}</p></article>`;}
function disruption(){
  if(ids().length!==3||!state.readiness){state.screen=ids().length!==3?'d3':'readiness';save();return render();}
  const p=playState();
  app.innerHTML=shell(`<section class="disruption"><div class="stage">Disruption · Part 1 of 2</div><h2>Arthur’s plan changes.</h2><p>Imaging identifies an unexpected finding. Arthur needs an additional diagnostic step and review from an independent specialist working on the same campus. The specialist is not operated by Covenant Health and has separate intake and referral acceptance rules.</p><p><strong>Opening-day priority:</strong> ${escapeHTML(GAME.decisions.find(x=>x.id===state.readiness.priority).title)} · <strong>Registration:</strong> ${escapeHTML(REGISTRATION[state.readiness.registration].name)}</p><div class="choice-summary">${summary()}</div><div class="reveal-on-dark">${momentCard(p.moments[1])}${momentCard(p.moments[3])}</div><p class="subtle-on-dark">The question is not only whether the information travels—but whether someone can accept and reorganize the next step.</p><div class="actions"><button class="primary" data-action="next-beat">Continue: pressure builds</button><button class="secondary" data-action="back" data-step="3">Revisit departure decision</button></div></section>`,4);
}
function pressure(){
 if(ids().length!==3||!state.readiness){state.screen='readiness';save();return render();}
 const p=playState(),available=usableReserve(),hasCapacity=reserveAvailable();
 const t=resourceTotals(),b=GAME.budgets;
 app.innerHTML=shell(`<section class="disruption pressure-compact"><div class="stage">DISRUPTION · 2 OF 2</div><h2>Demand rises. Arthur’s plan changes.</h2><p class="pressure-lede">Imaging runs 45 minutes behind as urgent-care demand increases. Higher-acuity needs require assessment and possible escalation or transfer; scheduled care still needs protected routes and infection-prevention provisions.</p><div class="pressure-grid"><div class="pressure-status"><strong>What your model does</strong>${momentCard(p.moments[2])}</div><div class="reserve-panel"><span class="watershed-caption">YOUR RESOURCE TRADE-OFF</span><h3>${available?'You can make a targeted response.':hasCapacity?'You preserved resources for a later pressure point.':'Your opening-day resources are committed.'}</h3><p>${available?'A reserve can improve an unresolved coordination or partner handoff here. It cannot create a diagnostic room or override clinical judgment.':hasCapacity?'There is no unresolved operational or partner gap that this particular reserve can improve. Keep your resources; nothing is deducted.':'You can still escalate using existing workflows, but there is no uncommitted change-and-operations reserve to deploy.'}</p>${available?`<div class="actions"><button class="${state.reserveApplied?'secondary':'primary'}" data-action="reserve-toggle">${state.reserveApplied?'✓ Response reserve activated · Undo':'Activate limited response reserve →'}</button></div>`:''}<small>${state.reserveApplied?`Reserve deployed: 1 Change + 1 Operations unit · Remaining available: Change ${b.change-t.change}, Operations ${b.operations-t.operations}`:`Change ${b.change-t.change} left · Operations ${b.operations-t.operations} left`}</small></div></div><div class="actions"><button class="primary" data-action="resolve">See the implications for Arthur →</button><button class="secondary" data-action="back-beat">Back to Arthur’s changed plan</button></div></section>`,4);
}
function designOutput(){
 const a=state.choices.arrival,c=state.choices.care,l=state.choices.leave;
 const A={
 digital:{operations:'Own real-time itinerary updates and escalation when a schedule or destination changes.',place:'Provide digital-ready arrival points, accessible wayfinding fallback and supported check-in locations.',information:'Maintain consistent place names, accessible directions and live appointment status.'},
 legible:{operations:'Keep physical wayfinding and temporary route changes current; provide help at decision points.',place:'Protect clear sightlines, consistent landmarks, barrier-free routes and visible service entries.',information:'Maintain a single destination naming standard shared by signs, maps and appointment instructions.'},
 human:{operations:'Define navigator coverage, cross-service escalation authority and what problems the welcome team may resolve.',place:'Provide staffed welcome positions, privacy for complex discussions and convenient access to multiple routes.',information:'Give navigators role-appropriate access to schedules, destinations and live service readiness.'}}
 const C={
 network:{operations:'Establish linked slots, named sending/receiving owners and an escalation pathway across departments.',place:'Design intuitive, accessible links and handoff points among otherwise distinct service zones.',information:'Create a common itinerary, status model and closed-loop interdepartmental handoffs.'},
 core:{operations:'Establish shared diagnostic scheduling authority and agreed rules for reallocating rooms, staff and slots.',place:'Plan a shared preparation core, compatible multipurpose support spaces and short diagnostic transfer paths.',information:'Expose capacity, readiness, diagnostic status and clinical ownership across participating services.'},
 comes:{operations:'Coordinate mobile staffing, device dispatch, infection control, turnaround and equipment tracking.',place:'Provide flexible care rooms, equipment storage, charging, service routes and adequate clearances.',information:'Connect patient context, room readiness, equipment location and team assignments.'}}
 const L={
 fast:{operations:'Build a reassessment checkpoint before medications, pickup and discharge are finalized.',place:'Provide an organized discharge/pickup interface and pharmacy access that can handle late changes.',information:'Synchronize updated orders, medication readiness, support-person status and discharge instructions.'},
 adaptive:{operations:'Set criteria and ownership for moving Arthur between recovery levels and staffing models.',place:'Reserve adaptable recovery settings with suitable monitoring, utilities and team visibility.',information:'Share recovery readiness, reassessment decisions, staffing and transfer status.'},
 wellness:{operations:'Assign post-visit ownership; confirm that pharmacy and external partners accept referrals and follow-up tasks.',place:'Provide private transition/education locations and access to virtual follow-up support.',information:'Support closed-loop referrals, shared discharge plans, medication reconciliation and partner communication.'}}
 return {operations:[A[a].operations,C[c].operations,L[l].operations,REGISTRATION[state.readiness?.registration||'department'].ops],place:[A[a].place,C[c].place,L[l].place,REGISTRATION[state.readiness?.registration||'department'].place],information:[A[a].information,C[c].information,L[l].information,'Partner referral acceptance and allowed information sharing require explicit agreements.'],foundation:[
  c==='comes'?'Plan resilient wireless coverage, device charging, mobility standards and operational support.':c==='core'?'Plan resilient shared infrastructure, common room standards and diagnostic integration.':'Plan shared workflow standards and reliable connectivity across service boundaries.',
  l==='wellness'?'Agree partner integration, privacy, consent and follow-up accountability before selecting products.':'Preserve the ability to change pathways and operations without rebuilding the clinical environment.'
 ]};
}
function watershedDesignNotes(){
 const a=state.watersheds.arrival,c=state.watersheds.care,l=state.watersheds.leave;
 return [
  `THREE BUILDINGS: ${WATERSHEDS.arrival.options.find(o=>o.id===a)?.design||'Define a campus welcome.'}`,
  `STAFF / CAPACITY: ${WATERSHEDS.care.options.find(o=>o.id===c)?.design||'Define an operational owner.'}`,
  `ADAPTABILITY / INFECTION PREVENTION: ${WATERSHEDS.leave.options.find(o=>o.id===l)?.design||'Plan protected care and transfer routes.'}`
 ];
}
function implications(title,items){return `<section class="implication"><h3>${escapeHTML(title)}</h3><ul>${items.map(v=>`<li>${escapeHTML(v)}</li>`).join('')}</ul></section>`;}
// The design/operations lens sits between Arthur's disruption and the final vision.
function commitmentOptions(ch=state.choices){
 const care=ch.care,arr=ch.arrival,leave=ch.leave;
 const names={
  network:['Cross-service handoff authority','Agree who receives Arthur, owns rebooking and protects linked slots.'],
  core:['Shared diagnostic capacity','Agree joint scheduling rules, pooled readiness visibility and response authority.'],
  comes:['Mobile care readiness','Agree who dispatches mobile teams, maintains equipment and manages room turnaround.']
 };
 const arrival={
  digital:['Accessible arrival and fallback','Protect digital check-in with understandable physical and staffed alternatives.'],
  legible:['Intuitive campus navigation','Protect legible routes, landmarks and barrier-free connections.'],
  human:['Empowered welcome team','Define navigator authority, coverage and access to live journey information.']
 };
 const departure={
  fast:['Responsive departure planning','Reassess discharge, medication and pickup readiness when clinical plans change.'],
  adaptive:['Adaptable recovery settings','Protect changing recovery acuity, monitoring and staffing capacity.'],
  wellness:['Closed-loop partner follow-up','Assign follow-up ownership and confirm that partners accept handoffs.']
 };
 return [{id:'care',title:names[care][0],detail:names[care][1],source:'Care model',operations:designOutputFor(ch).operations[1],place:designOutputFor(ch).place[1]},
         {id:'arrival',title:arrival[arr][0],detail:arrival[arr][1],source:'Arrival',operations:designOutputFor(ch).operations[0],place:designOutputFor(ch).place[0]},
         {id:'leave',title:departure[leave][0],detail:departure[leave][1],source:'Departure',operations:designOutputFor(ch).operations[2],place:designOutputFor(ch).place[2]}];
}
// Temporarily use the current portfolio; this function only reads the design-output mapping.
function designOutputFor(ch){
 const before=state.choices;
 try {state.choices=ch;return designOutput();} finally {state.choices=before;}
}
function lensScreen(){
 if(ids().length!==3||!state.readiness){state.screen=ids().length!==3?'d3':'readiness';save();return render();}
 const d=designOutput(),tab=state.lensTab==='design'?'design':'operations';
 const values=tab==='operations'?d.operations:d.place;
 app.innerHTML=shell(`<section class="panel v15-lens"><div class="stage">DESIGN & OPERATIONS · YOUR FUTURE CAMPUS</div><h2>What must ACHC make possible?</h2><p class="lede">Your three investments each helped Arthur. Here is what your chosen operating model demands.</p><div class="lens-tabs" role="group" aria-label="Choose a lens"><button class="${tab==='operations'?'active':''}" data-action="lens-tab" data-tab="operations" aria-pressed="${tab==='operations'}">Operations & staffing</button><button class="${tab==='design'?'active':''}" data-action="lens-tab" data-tab="design" aria-pressed="${tab==='design'}">Place & engineering</button></div><div class="v15-lens-grid">${values.slice(0,3).map((v,i)=>`<article class="v15-lens-tile"><span>${['01 · Welcome','02 · Connected care','03 · Flexible response'][i]}</span><strong>${escapeHTML(option(state.choices[GAME.decisions[i].id]).name)}</strong><p>${escapeHTML(v)}</p></article>`).join('')}</div><div class="v15-lens-aha"><span class="watershed-caption">YOUR DESIGN MOMENTS</span>${watershedDesignNotes().map(x=>`<p>✓ ${escapeHTML(x)}</p>`).join('')}</div><details class="impact-v14-more"><summary>Explore partner rules, infrastructure and further design requirements</summary><div class="impact-v14-extra"><p><b>${escapeHTML(REGISTRATION[state.readiness.registration].name)}:</b> ${escapeHTML(tab==='operations'?REGISTRATION[state.readiness.registration].ops:REGISTRATION[state.readiness.registration].place)}</p><ul>${(tab==='operations'?d.information:d.foundation).map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul><p>An independent specialist must explicitly accept Arthur's referral. These implications are design questions, not an approved ACHC clinical or building specification.</p>${selectedFutureStrip()}</div></details><div class="actions"><button class="primary" data-action="go-commit">Choose a design commitment →</button><button class="secondary" data-action="lens-back">Back to Arthur’s disruption</button></div></section>`,5);
}
function commitmentScreen(){
 if(ids().length!==3||!state.readiness){state.screen=ids().length!==3?'d3':'readiness';save();return render();}
 const items=commitmentOptions();
 const current=state.commitment;
 app.innerHTML=shell(`<section class="panel"><div class="stage">Design & Operations Lens · 2 of 2</div><h2>What would you protect in the ACHC vision?</h2><p class="lede">Choose one priority from your portfolio. Then decide whether ACHC should enable it in design now, coordinate an operating/partner agreement, or preserve the option for the future. There is no scored right answer.</p><div class="commit-options" role="radiogroup" aria-label="Select one commitment">${items.map(x=>`<label class="commit-option ${current&&current.id===x.id?'chosen':''}"><input type="radio" name="commitment" value="${x.id}" ${current&&current.id===x.id?'checked':''}><span><small>${x.source}</small><strong>${escapeHTML(x.title)}</strong><span>${escapeHTML(x.detail)}</span></span></label>`).join('')}</div><h3 class="lens-heading">What kind of commitment is it?</h3><div class="category-options" role="radiogroup" aria-label="Commitment timing and ownership">${[['enable','Enable now','Protect a design or infrastructure requirement'],['coordinate','Coordinate across services','Resolve ownership, workflow and partner agreements'],['preserve','Preserve for the future','Keep capacity for changing care models']].map(([id,name,detail])=>`<label class="category-option"><input type="radio" name="category" value="${id}" ${current&&current.category===id?'checked':''}><span><strong>${name}</strong><small>${detail}</small></span></label>`).join('')}</div><div id="msg" class="error" aria-live="polite"></div><div class="actions"><button class="primary" data-action="finish">Reveal my ACHC vision</button><button class="secondary" data-action="go-lens">Back to the lenses</button></div></section>`,5);
}
function finishCommitment(){
 const chosen=document.querySelector('input[name="commitment"]:checked');
 const category=document.querySelector('input[name="category"]:checked');
 if(!chosen||!category){document.getElementById('msg').textContent='Choose both one priority and one commitment category to continue.';return;}
 if(!commitmentOptions().some(x=>x.id===chosen.value) || !['enable','coordinate','preserve'].includes(category.value))return;
 state.commitment={id:chosen.value,category:category.value};state.screen='result';state.journeyStep=0;
 if(!state.completed){state.completed=true;event('vision_completed',{choices:state.choices,strengthened:state.strengthened,commitment:state.commitment,readiness:state.readiness,statuses:playState().moments.map(m=>m.status)});}
 save();render();
}
function resolveGame(){
 if(ids().length!==3||!state.readiness){state.screen=ids().length!==3?'d3':'readiness';save();return render();}
 state.screen='lens';state.lensTab='operations';state.completed=false;state.commitment=null;
 event('disruption_resolved',{scores:scores(),readiness:state.readiness,statuses:playState().moments.map(m=>m.status)});
 save();render();
}
function result(){
 if(ids().length!==3||!state.readiness){state.screen=ids().length!==3?'d3':'readiness';save();return render();}
 if(!state.commitment){state.screen='commit';save();return render();}
 const prime=option(state.choices[state.readiness.priority]);const aha=strategicAha();const limits=foregoneFutures();const t=totals(),b=GAME.budgets;
 const icons={arrival:'⌖',care:'◉',leave:'↗'};
 app.innerHTML=shell(`<section class="panel v12-result"><div class="stage">YOUR ACHC FUTURE · SCREEN 1 OF 2</div><h2>What your investments created.</h2><p class="lede">Three meaningful investments. One operational priority at opening. The others still have future value.</p><div class="v12-strategy-grid">${GAME.decisions.map(d=>{const o=option(state.choices[d.id]);const ready=d.id===state.readiness.priority;return `<article class="strategy-tile ${ready?'ready-now':'later-phase'}">${investmentScene(o.id,'card')}<div class="strategy-tile-body"><span class="strategy-phase">${ready?'✓ OPENING DAY':'↗ FUTURE VALUE'}</span><h3>${escapeHTML(o.name)}</h3><p>${escapeHTML(ready?INVESTMENT_STORIES[o.id].opening:INVESTMENT_STORIES[o.id].future)}</p></div></article>`;}).join('')}</div><div class="v12-aha"><div class="aha-label">THE AHA · BECAUSE YOU CHOSE THIS...</div><h3>${escapeHTML(aha.headline)}</h3><p>${limits.length?`${escapeHTML(limits[0].option.name)} would require replacing a selected investment and exceeds this portfolio’s budget. It remains a possible alternative future, not an additional investment.`:`Your other investments can support the building’s future, but are not all operational on day one.`}</p></div><div class="v12-resource-line">${state.reserveApplied?'Response reserve: 1 Change + 1 Operations allocated · ':''}Capital ${resourceTotals().capital}/${b.capital} · Change ${resourceTotals().change}/${b.change} · Operations ${resourceTotals().operations}/${b.operations} · ${modelActive(state.readiness.priority)?'Operating model active at opening':'Full operating model phased'}<span> · ${escapeHTML(REGISTRATION[state.readiness.registration].name)}</span></div><div class="actions"><button class="primary" data-action="view-journey">See what Arthur experienced →</button><button class="secondary" data-action="edit-readiness">Reconsider opening-day priority</button></div></section>`,5);
}
const JOURNEY_IMAGES=['access-0.webp','connected-1.webp','operations-1.webp','distributed-2.webp','adapt-1.webp'];
function journeyResult(){
 if(!state.commitment||!state.readiness){state.screen='commit';save();return render();}
 const p=playState(),n=Math.min(4,Math.max(0,state.journeyStep||0)),m=p.moments[n],d=designOutput();
 const selection=commitmentOptions().find(x=>x.id===state.commitment.id);
 if(!selection){state.screen='commit';save();return render();}
 const arrivalAha={digital:'Digital guidance gave Arthur a clearer start. If the schedule changes, someone still needs to update the itinerary.',legible:'The building helped Arthur find his way. The clearest route still cannot resolve a late appointment.',human:'A human welcome reassured Arthur. The guide needs access and authority to resolve a changed plan.'};
 const diagnosticAha={network:'Arthur has one itinerary across departments. Separate services still need reliable handoffs and protected capacity.',core:'Shared diagnostics created a better episode of care. Shared rooms only reach their potential with shared scheduling authority.',comes:'Arthur travels less when care comes to him. Staff, equipment and supplies must move and arrive together.'};
 const opsAha=state.readiness.priority==='care'?'You made your care model operational at opening. The next test is whether shared capacity decisions can actually be made.':'You prioritized another investment for opening. Diagnostic coordination has future value, but may still rely on manual work today.';
 const partnerAha={central:'A common Covenant welcome helps, but the independent specialist still has separate registration and referral rules.',department:'Department control preserves local workflows, but Arthur may face another intake and handoff.',federated:'A federated welcome can bridge the campus experience, but only agreements can connect partner identity and referral acceptance.'};
 const transitionAha={fast:'Early departure planning reduced uncertainty. An unexpected finding may still require the plan to be rewritten.',adaptive:'Flexible recovery offers Arthur options. Those rooms need staffing and monitoring that can adapt too.',wellness:'Named follow-up helps Arthur leave confidently. The next provider still has to accept and own the handoff.'};
 const aha=[arrivalAha[state.choices.arrival],diagnosticAha[state.choices.care],opsAha,partnerAha[state.readiness.registration],transitionAha[state.choices.leave]];
 const label={helped:'HELPED',fragile:'HELPED, BUT FRAGILE',hurt:'NEEDS ATTENTION'}[m.status]||m.status.toUpperCase();
 app.innerHTML=shell(`<section class="panel v12-journey"><div class="stage">ARTHUR'S EXPERIENCE · SCREEN 2 OF 2</div><h2>What happened to Arthur?</h2><p class="lede">Tap through the five moments. Each shows where your decisions helped—and what still needs to connect.</p><nav class="journey-minimap" aria-label="Five journey moments">${p.moments.map((x,i)=>`<button class="moment-dot ${i===n?'active':''} ${x.status}" data-action="journey-jump" data-step="${i}" aria-label="Moment ${i+1}: ${escapeHTML(x.title)}" aria-current="${i===n?'step':'false'}"><span>${i+1}</span><small>${['Arrival','Diagnostics','Capacity','Partner','Transition'][i]}</small></button>`).join('')}</nav><div class="v12-journey-hero"><div class="v12-journey-image"><img src="assets/${JOURNEY_IMAGES[n]}" alt="Illustrative care environment for moment ${n+1}"/><span class="journey-image-label">MOMENT ${n+1} OF 5</span></div><div class="v12-journey-story"><span class="moment-status ${m.status}">${label}</span><h3>${escapeHTML(m.title)}</h3><p>${escapeHTML(m.detail)}</p><div class="v12-aha compact"><span class="aha-label">AHA MOMENT</span><strong>${escapeHTML(aha[n])}</strong></div><details class="journey-details"><summary>Learn more · Operational and design implications</summary><p>${escapeHTML(m.why)}</p></details></div></div><div class="actions"><button class="primary" data-action="journey-next">${n<4?'Next moment →':'View my design commitment ↓'}</button><button class="secondary" data-action="journey-back">${n>0?'Previous moment':'Back to strategy'}</button></div>${n===4?`<section id="v12-commitment" class="v12-brief"><div class="stage">YOUR ACHC COMMITMENT</div><h3>${escapeHTML(selection.title)}</h3><p>${escapeHTML(selection.detail)}</p><div class="brief-two"><div><b>Operations</b><p>${escapeHTML(selection.operations)}</p></div><div><b>Place / design</b><p>${escapeHTML(selection.place)}</p></div></div><details><summary>Explore full design implications and underlying scores</summary><div class="implication-grid">${implications('Operations',d.operations)}${implications('Place',d.place)}${implications('Information',d.information)}${implications('Foundation',d.foundation)}</div><div class="scoregrid">${GAME.dimensions.map((x,i)=>`<div class="score"><div class="scorehead"><span>${escapeHTML(x)}</span><span>${p.sc[i]}/3</span></div><div class="meter"><span style="width:${p.sc[i]/3*100}%"></span></div></div>`).join('')}</div></details><div class="actions"><button class="primary" data-action="restart">Play again</button><button class="secondary" data-action="go-lens">Explore Design & Operations</button><button class="secondary" data-action="copy-brief">Copy design brief</button><button class="secondary" data-action="go-commit">Change commitment</button></div><div id="msg" class="error" role="status" aria-live="polite"></div></section>`:''}</section>`,5);
}
function copyBrief(){
 const p=playState(),d=designOutput();const lines=[`Arthur · Care Well — ${CFG.gameVersion||'v0.6'}`, ...GAME.decisions.map(x=>`${x.title}: ${option(state.choices[x.id]).name}`),`Operational at opening: ${option(state.strengthened).name}`,`Registration: ${REGISTRATION[state.readiness.registration].name}`,`Registration trade-off: ${REGISTRATION[state.readiness.registration].cost}`,'',...p.moments.map(m=>`${m.key.toUpperCase()} — ${m.status}: ${m.title}. ${m.detail} Design insight: ${m.why}`),'',...Object.entries(d).flatMap(([k,v])=>[k.toUpperCase(),...v.map(x=>`- ${x}`),''])];
 const selected=state.commitment?commitmentOptions().find(x=>x.id===state.commitment.id):null;
 if(selected)lines.push('ACHC COMMITMENT',selected.title,selected.detail,'Category: '+({enable:'Enable now',coordinate:'Coordinate across services',preserve:'Preserve for the future'}[state.commitment.category]),'Operations: '+selected.operations,'Place: '+selected.place);
 if(state.tradeoff?.lost?.length)lines.push('Earlier opening-day operating options deferred by later investment: '+state.tradeoff.lost.map(k=>WATERSHEDS[k].options.find(x=>x.id===state.watersheds[k])?.title||k).join('; '));
 lines.push('', 'WATERSHED DESIGN IMPLICATIONS',...watershedDesignNotes().map(x=>'- '+x),`Reserve used: ${state.reserveApplied?'Yes':'No'}`);
 const value=lines.join('\n');
 const msg=document.getElementById('msg');
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(value).then(()=>{if(msg)msg.textContent='Design brief copied.'}).catch(()=>{if(msg)msg.textContent='Clipboard permission unavailable. Select the brief text to copy.'});}
 else if(msg)msg.textContent='Clipboard unavailable in this browser. Select the brief text to copy.';
}
function restart(){state=fresh();save();render();}
function review(){back(1);}
// All UI actions are delegated here: no inline JS strings and no accidental page reloads.
app.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-action]');if(!btn||btn.disabled)return;
  if(f31?.locked&&['future-toggle','future-confirm','future-invest','future-horizon','future-activate','future-priority','future-next','future-back','future-activation-done','nav-edit'].includes(btn.dataset.action))return;
  if(xpActive){
 const a=btn.dataset.action;
 if(a==='future-reserve'&&xpData?.session.phase==='disruption'){xpCommit(btn.dataset.option);return;}
 if(XP_STORY.includes(xpData?.session.phase)&&!['xp-home','xp-refresh-live','xp-ack','xp-save-commitments'].includes(a))return;
 if(a==='future-confirm'){xpCommit();return;}
 if(a==='future-invest'){xpCommit(btn.dataset.option);return;}
 if(a==='future-toggle'){if(!xpTeam()?.ready){futureToggle(btn.dataset.option);xpDraft=[...f31.order];}return;}
 if(['future-next','future-back','nav-edit','nav-back','future-reset','future-home','future-activation-done'].includes(a))return;
}
switch(btn.dataset.action){
case 'xp-host':xpScreen('host');break;
case 'xp-join':xpScreen('join');break;
case 'xp-home':xpExit();break;
case 'xp-advance':xpAdvance();break;
case 'xp-projector':xpOpenProjector();break;
case 'xp-reassign':xpReassign(Number(btn.dataset.table));break;
case 'xp-ack':xpAck();break;
case 'xp-save-commitments':xpSaveCommitments();break;
case 'xp-finish-incomplete':xpFinishIncomplete44();break;
case 'xp-reopen':xpReopen44();break;
case 'xp-report':xpDownload44('txt');break;
case 'xp-json':xpDownload44('json');break;
case 'xp-create-live':xpConnect('host');break;
case 'xp-join-live':xpConnect('join');break;
case 'xp-resume-live':xpResumeLive();break;
case 'xp-refresh-live':xpRefresh();break;
case 'xp-close-live':xpCloseLive();break;
case 'xp-rehearse':xpRehearse();break;
    case 'nav-review':navReview(btn.dataset.dest||'portfolio');break;
    case 'nav-return':navReturn();break;
    case 'nav-edit':navEdit(btn.dataset.dest);break;
    case 'nav-back':navBack();break;
    case 'future-start':futureStart();break;
    case 'future-horizon':futureHorizon(btn.dataset.option,btn.dataset.horizon);break;
    case 'future-legacy':futureLegacy();break;
    case 'future-finale':futureFinale();break;
    case 'future-horizon-close':futureHorizonClose();break;
    case 'practice-horizon':practiceHorizon=btn.dataset.horizon==='enable'?'enable':'now';practiceScreen();break;
    case 'future-review-today':if(['legacy','finale','horizonClose'].includes(f31?.stage)){f31.stage='result';f31.moment=0;futureResult();}break;
    case 'future-activate':futureActivate(btn.dataset.option);break;
    case 'future-activation-done':futureActivationDone();break;
    case 'future-resume':futureResume();break;
    case 'future-moment':futureMoment(Number(btn.dataset.step));break;
    case 'future-brief':futureBrief();break;
    case 'future-toggle':futureToggle(btn.dataset.option);break;
    case 'future-confirm':futureConfirm();break;
    case 'future-invest':futureInvest(btn.dataset.option);break;
    case 'future-next':futureNext();break;
    case 'future-priority':futurePriority(btn.dataset.option);break;
    case 'future-reserve':f39SelectReserve(btn.dataset.option);break;
    case 'pilot-save':f391SaveNotes();break;
    case 'pilot-export':f391Export();break;
    case 'future-outcome':futureOutcome();break;
    case 'future-reset':if(f31?.stage==='horizonClose')f38Replay();else futureStart();break;
    case 'future-home':futureHome();break;
    case 'future-back':futureBack();break;
    case 'practice-start':practiceChoice=null;practiceHorizon='now';practiceScreen();break;
    case 'practice-pick':if(V3_PRACTICE.some(x=>x.id===btn.dataset.option)){practiceChoice=btn.dataset.option;practiceScreen();}break;
    case 'practice-reset':practiceChoice=null;practiceHorizon='now';practiceScreen();break;
    case 'practice-done':if(!practiceChoice)break;
    case 'practice-exit':practiceChoice=null;render();break;
    case 'begin':begin();break;
    case 'resume':resume();break;
    case 'story-home':storyHome();break;
    case 'open-help':openHelp();break;
    case 'help-next':helpNext();break;
    case 'launch-investments':launchInvestments();break;
    case 'launch-back':state.screen='howto';state.helpReturn=null;save();render();break;
    case 'next-opening':goOpening(btn.dataset.dest);break;
    case 'baseline-next':baselineNext();break;
    case 'baseline-back':baselineBack();break;
    case 'baseline-jump':state.baselineStep=Math.max(0,Math.min(3,Number(btn.dataset.step)||0));save();render();break;
    case 'baseline-finish':baselineFinish();break;
    case 'open-gallery':showGallery();break;
    case 'open-moment':showMoment(btn.dataset.moment,btn.dataset.choice);break;
    case 'close-moment':{const dlg=document.getElementById('moment-dialog');if(dlg){if(typeof dlg.close==='function'&&dlg.open)dlg.close();else dlg.removeAttribute('open');}break;}
    case 'moment-choice':momentView.choice=Math.max(0,Math.min(2,Number(btn.dataset.index)||0));renderMomentDialog();break;
    case 'moment-tab':momentView.tab=['arch','plan','eng'].includes(btn.dataset.tab)?btn.dataset.tab:'arch';renderMomentDialog();break;
    case 'moment-next':momentView.step='impact';momentView.tab='arch';renderMomentDialog();break;
    case 'moment-back':momentView.step='explore';renderMomentDialog();break;
    case 'choose':choose(btn.dataset.decision,btn.dataset.option);break;
    case 'continue-impact':continueImpact(Number(btn.dataset.step));break;
    case 'tradeoff-next':{const n=state.tradeoff?.step||2;state.screen=`reveal${n}`;save();render();break;}
    case 'tradeoff-reconsider':back(state.tradeoff?.step||2);break;
    case 'continue-reveal':continueReveal(Number(btn.dataset.step));break;
    case 'watershed-select':watershedSelect(btn.dataset.stage,btn.dataset.value);break;
    case 'watershed-confirm':watershedConfirm(Number(btn.dataset.step));break;
    case 'watershed-back':watershedBack(Number(btn.dataset.step));break;
    case 'shift-next':shiftNext(Number(btn.dataset.step));break;
    case 'shift-back':shiftBack(Number(btn.dataset.step));break;
    case 'reserve-toggle':if(usableReserve()){state.reserveApplied=!state.reserveApplied;event('reserve_changed',{active:state.reserveApplied});render();}break;
    case 'return-impact':state.screen=`impact${Number(btn.dataset.step)}`;save();render();break;
    case 'back':back(Number(btn.dataset.step));break;
    case 'set-readiness':setReadiness();break;
    case 'next-beat':state.screen='pressure';save();render();break;
    case 'back-beat':state.screen='disruption';save();render();break;
    case 'resolve':resolveGame();break;
    case 'lens-tab':state.lensTab=btn.dataset.tab==='design'?'design':'operations';save();render();break;
    case 'go-lens':state.screen='lens';save();render();break;
    case 'go-commit':state.screen='commit';save();render();break;
    case 'edit-readiness':state.screen='readiness';state.completed=false;state.commitment=null;save();render();break;
    case 'lens-back':state.screen='pressure';save();render();break;
    case 'finish':finishCommitment();break;
    case 'copy-brief':copyBrief();break;
    case 'view-journey':state.screen='journeyResult';state.journeyStep=0;save();render();break;
    case 'journey-jump':state.journeyStep=Math.max(0,Math.min(4,Number(btn.dataset.step)||0));save();render();break;
    case 'journey-next':if(state.journeyStep<4){state.journeyStep++;save();render();}else{document.getElementById('v12-commitment')?.scrollIntoView({behavior:'smooth'});}break;
    case 'journey-back':if(state.journeyStep>0){state.journeyStep--;save();render();}else{state.screen='result';save();render();}break;
    case 'restart':restart();break;
    case 'review':review();break;
  }
});
// A saved unfinished game resumes on refresh; a finished game remains reviewable.

/* 3.0: isolated practice and abbreviated solo progression. */
const V3_MODELS={digital:'department',legible:'central',human:'federated',network:'coordinator',core:'shared',comes:'shared',fast:'fixed',adaptive:'flex',wellness:'response'};
const V3_PRACTICE=[{id:'paper',name:'Printed visit guide',gain:'Information Arthur can keep',burden:'Keep printed information current',cost:[1,1,2]},{id:'reminder',name:'Appointment reminder',gain:'Convenient appointment information',burden:'Maintain accurate contact details',cost:[2,2,1]}];
let practiceChoice=null;
function practiceScreen(){
 const o=V3_PRACTICE.find(x=>x.id===practiceChoice);
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 3.0</div></div><section class="panel"><div class="stage">LEARN TO PLAY · PRACTICE ONLY</div><h2>Help Arthur prepare for an appointment.</h2><p class="lede">Try a card and check your remaining capacity. Change your choice if you like. Nothing carries into the real journey, and no outcomes are revealed.</p><div class="cards">'+V3_PRACTICE.map(x=>'<article class="card"><h3>'+x.name+'</h3><div class="card-snapshot positive"><b>Gains</b><span>'+x.gain+'</span></div><div class="card-snapshot drawback"><b>ACHC takes on</b><span>'+x.burden+'</span></div><div class="costs">'+RESOURCE_NAMES.map((k,i)=>'<span class="cost">'+k+' '+x.cost[i]+'</span>').join('')+'</div><details><summary>Learn more</summary><p>Each card uses a different mix of implementation capacity. Changing your selection replaces the previous spend.</p></details><button class="primary" data-action="practice-pick" data-option="'+x.id+'" aria-pressed="'+(practiceChoice===x.id)+'">'+(practiceChoice===x.id?'✓ Selected':'Try this choice')+'</button></article>').join('')+'</div><div class="resource-ribbon"><strong>Practice capacity · separate from real game</strong><div class="resource-items">'+RESOURCE_NAMES.map((k,i)=>{const used=o?o.cost[i]:0;return '<div class="resource-item"><span>'+k+' <b>'+(4-used)+' left</b></span><div class="resource-track"><i class="'+k+'" style="width:'+used*25+'%"></i></div></div>'}).join('')+'</div></div><p role="status">'+(o?'Practice selection recorded. Try the other card to see capacity change.':'Select a practice card to begin.')+'</p><div class="actions"><button class="primary" data-action="practice-done" '+(o?'':'disabled')+'>Finish practice →</button><button class="secondary" data-action="practice-reset">Reset practice</button><button class="secondary" data-action="practice-exit">Return without practising</button></div></section></div>';
}
const v3Shell=shell;
shell=function(inner,step=0){
 const recap=ids().length?'<aside class="choice-summary" aria-label="Your investment recap">'+GAME.decisions.map(d=>'<div><small>'+({arrival:'Arrival',care:'Care',leave:'Departure'}[d.id])+'</small><strong>'+escapeHTML(option(state.choices[d.id])?.name||'Not chosen')+'</strong></div>').join('')+'</aside>':'';
 return v3Shell(inner,step).replace('</nav>','</nav>'+recap).replace('Single player · '+escapeHTML(CFG.gameVersion||'prototype'),'Solo · 3.0');
};
intro=function(){const saved=load();app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 3.0</div></div><section class="hero intro-v9"><div class="eyebrow">Airdrie Covenant Health Centre · Digital visioning</div><h1>Design the connections.</h1><p>One campus. One patient journey. Choose three futures to shape.</p><div class="opening-visual">'+designScene('access',2,'hero')+'</div><div class="actions"><button class="primary" data-action="begin">Classic journey →</button><button class="primary" data-action="future-start">Build your future →</button><button class="secondary" data-action="practice-start">Learn to Play · no spoilers</button>'+(fload()?'<button class="secondary" data-action="future-resume">Resume future portfolio</button>':'')+(saved&&saved.screen!=='intro'?'<button class="secondary" data-action="resume">Resume saved journey</button>':'')+'</div><p class="small">Play together · Facilitated sessions are planned for a later release.</p></section></div>';};
const v3Campus=campusScreen;
campusScreen=function(){v3Campus();app.querySelector('[data-action="open-gallery"]')?.remove();};
baselineFinish=function(){if(state.baselineStep!==3)return;if(f31?.stage==='story'){f31.stage='select';futureSelect();return;}state.screen='d1';state.helpReturn=null;event('baseline_completed');render();};
openHelp=function(){practiceChoice=null;practiceScreen();};
const v3Choose=choose;
choose=function(did,oid){
 if(!optionAvailable(did,oid))return v3Choose(did,oid);
 const n=GAME.decisions.findIndex(d=>d.id===did)+1;
 for(let i=n;i<GAME.decisions.length;i++)delete state.choices[GAME.decisions[i].id];
 for(let i=n-1;i<GAME.decisions.length;i++)delete state.watersheds[GAME.decisions[i].id];
 state.choices[did]=oid;state.watersheds[did]=V3_MODELS[oid];
 state.readiness=null;state.tradeoff=null;state.strengthened=null;state.reserveApplied=false;state.completed=false;state.commitment=null;
 state.screen='reveal'+n;event('decision_selected',{decision:did,option:oid,operating_model_assumption:state.watersheds[did]});render();
};
investmentImpact=function(n){return investmentReveal(n);};
investmentReveal=function(n){
 const d=GAME.decisions[n-1],id=state.choices[d.id],o=option(id);
 if(!o){state.screen='d'+n;save();return render();}
 const r=ARTHUR_REVEALS[id],key=state.watersheds[d.id]||V3_MODELS[id],m=WATERSHEDS[d.id].options.find(x=>x.id===key),shift=SHIFT_IMPACTS[d.id][key];
 app.innerHTML=shell('<section class="panel arthur-reveal"><div class="stage">INVESTMENT '+n+' OF 3 · '+escapeHTML(o.name)+'</div><h2>'+escapeHTML(r.title)+'</h2><div class="reveal-layout"><div class="reveal-scene">'+investmentScene(id,'hero')+'<div class="reveal-speech">'+escapeHTML(r.voice)+'</div></div><div class="reveal-content"><div class="reveal-story">'+escapeHTML(r.moment)+'</div><div class="reveal-gain"><strong>✓ Gains</strong><p>'+escapeHTML(r.gain)+'</p></div><div class="reveal-limit"><strong>↔ ACHC takes on</strong><p>'+escapeHTML(r.limit)+'</p></div></div></div><div class="reveal-insight"><strong>Design insight</strong><span>'+escapeHTML(r.insight)+'</span></div><p class="small"><b>Working operating-model assumption:</b> '+escapeHTML(m.title)+' · subject to opening-day capacity, not a commitment.</p><details class="impact-v14-more"><summary>Optional · architecture, operations and engineering</summary><p>'+escapeHTML(shift.arch)+'</p><p>'+escapeHTML(shift.ops)+'</p><p>'+escapeHTML(shift.eng)+'</p>'+momentLinkForChoice(d.id,id)+'</details><div class="actions"><button class="primary" data-action="continue-reveal" data-step="'+n+'">'+(n===3?'Choose opening-day priority →':'Next investment →')+'</button><button class="secondary" data-action="back" data-step="'+n+'">Reconsider investment</button></div></section>',n);
};
continueReveal=function(n){if(!state.choices[GAME.decisions[n-1]?.id])return;state.screen=n===3?'readiness':'d'+(n+1);save();render();};
disruption=function(){
 if(ids().length!==3||!state.readiness){state.screen='readiness';save();return render();}
 app.innerHTML=shell('<section class="disruption"><div class="stage">ARTHUR’S PLAN CHANGES</div><h2>One unexpected finding. A campus under pressure.</h2><p>Imaging identifies an unexpected finding. Arthur needs an additional diagnostic step and review by an independent specialist. Imaging is running 45 minutes behind, while urgent-care demand increases.</p><p>Can your investments connect the next steps, protect capacity and ensure someone owns the handoff?</p><div class="actions"><button class="primary" data-action="resolve">See what Arthur experienced →</button><button class="secondary" data-action="edit-readiness">Reconsider opening priority</button></div></section>',4);
};
resolveGame=function(){
 if(ids().length!==3||!state.readiness){state.screen='readiness';save();return render();}
 state.screen='result';state.completed=true;state.journeyStep=0;
 event('vision_completed',{choices:state.choices,watersheds:state.watersheds,readiness:state.readiness,statuses:playState().moments.map(m=>m.status)});render();
};
result=function(){
 if(ids().length!==3||!state.readiness){state.screen='readiness';save();return render();}
 const p=playState(),d=designOutput();
 app.innerHTML=shell('<section class="panel v12-result"><div class="stage">ARTHUR’S EXPERIENCE · YOUR ACHC VISION</div><h2>'+escapeHTML(p.headline)+'</h2><p class="lede">Your decisions made a difference. Here is what worked and what still needs to connect.</p><div class="v12-strategy-grid">'+p.moments.map((m,i)=>'<article class="strategy-tile"><img style="width:100%;max-height:150px;object-fit:cover" src="'+assetURL('assets/'+JOURNEY_IMAGES[i])+'" alt="Illustrative '+escapeHTML(m.key)+' environment"><div class="strategy-tile-body">'+stamp(m)+'<h3>'+escapeHTML(m.title)+'</h3><p>'+escapeHTML(m.detail)+'</p><details><summary>Design insight</summary><p>'+escapeHTML(m.why)+'</p></details></div></article>').join('')+'</div><div class="reveal-insight"><strong>Your opening priority</strong><span>'+escapeHTML(option(state.choices[state.readiness.priority]).name)+' · '+(modelActive(state.readiness.priority)?'Operating model active':'Full operating model phased')+'</span></div><details><summary>Explore design requirements and operating assumptions</summary><div class="implication-grid">'+implications('Operations',d.operations)+implications('Place',d.place)+implications('Information',d.information)+implications('Foundation',d.foundation)+'</div>'+watershedDesignNotes().map(x=>'<p>'+escapeHTML(x)+'</p>').join('')+'</details><div class="actions"><button class="primary" data-action="restart">Play again</button><button class="secondary" data-action="open-gallery">Explore six futures · optional reference</button><button class="secondary" data-action="go-commit">Optional design commitment</button><button class="secondary" data-action="copy-brief">Copy design brief</button></div><div id="msg" role="status"></div></section>',5);
};


/* 3.1 selectable futures pilot. Separate state from classic play and practice.
 * All six use the existing ARTHUR_MOMENTS catalogue. Costs and dependencies
 * are illustrative balancing assumptions, not project estimates. */
const F31_COSTS={access:[[3,2,2],[2,1,2],[2,3,3]],connected:[[1,2,2],[4,3,2],[3,3,4]],distributed:[[2,1,2],[2,3,2],[2,3,2]],intelligent:[[2,1,1],[3,3,2],[2,3,3]],operations:[[1,1,1],[2,3,3],[3,4,3]],adapt:[[2,1,1],[4,2,2],[4,3,1]]};
const F31_IMAGES={access:'access',connected:'connected',distributed:'distributed',intelligent:'work',operations:'operations',adapt:'adapt'};
const F31_BASE={access:'Arrival guidance and ordinary service intake remain available.',connected:'Services retain ordinary diagnostic and handoff workflows.',distributed:'Conventional referral and consultation remain available.',intelligent:'Teams retain ordinary staffing and communication.',operations:'Departments retain ordinary escalation and scheduling.',adapt:'Purpose-designed rooms and safe transfer remain available.'};
const F31_DEPS={access:['operations'],connected:['operations','intelligent'],distributed:['connected','intelligent'],intelligent:['operations'],operations:['connected','intelligent'],adapt:['intelligent','operations']};
const F31_ADV={access:[1,0,2],connected:[1,2,2],distributed:[0,1,2],intelligent:[0,1,2],operations:[0,2,2],adapt:[0,2,2]};
const F31_BUDGET=[8,8,7];
let f31=null;
const fm=()=>window.ARTHUR_MOMENTS;
const fget=id=>fm().find(x=>x.id===id);
const fesc=escapeHTML;
function fsum(picks){const t=[0,0,0];for(const [k,i] of Object.entries(picks))F31_COSTS[k][i].forEach((v,j)=>t[j]+=v);return t;}
function ffit(picks){return fsum(picks).every((v,j)=>v<=F31_BUDGET[j]);}
function fpossible(order,picks){if(!ffit(picks))return false;const missing=order.find(x=>picks[x]===undefined);return !missing||[0,1,2].some(i=>fpossible(order,{...picks,[missing]:i}));}
function fmodel(picks,priority){
 const active={};for(const [id,i] of Object.entries(picks))active[id]=F31_ADV[id][i]>0&&id===priority;
 const result=Object.entries(picks).map(([id,i])=>{
 const choice=fget(id).choices[i], advanced=F31_ADV[id][i]>0;
 const deps=F31_DEPS[id], missing=deps.filter(k=>!active[k]&&!(picks[k]!==undefined&&F31_ADV[k][picks[k]]>0));
 const enabled=deps.filter(k=>!active[k]&&picks[k]!==undefined&&F31_ADV[k][picks[k]]>0);
 const status=!advanced?'baseline':active[id]&&!missing.length&&!enabled.length?'helped':'fragile';
 return {id,choice:choice.title,status,active:active[id],missing,enabled,gain:choice.gain,trade:choice.trade};
 });return result;
}
function fwrap(html){fsave();app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4.9.3 Guided Workshop</div><button class="secondary" data-action="future-home">Home</button></div>'+html+'</div>';}
function frecap(){const t=fspent(f31.picks,f31.active||[]);return '<div class="choice-summary">'+f31.order.map(id=>'<div><small>'+fesc(fget(id).shift)+'</small><strong>'+(f31.picks[id]===undefined?'Not chosen':fesc(fget(id).choices[f31.picks[id]].title))+'</strong></div>').join('')+'</div><div class="resource-ribbon"><strong>Implementation capacity</strong><div class="resource-items">'+RESOURCE_NAMES.map((k,j)=>'<div class="resource-item"><span>'+k+' <b>'+(F31_BUDGET[j]-t[j])+' left</b></span><div class="resource-track"><i class="'+k+'" style="width:'+100*t[j]/F31_BUDGET[j]+'%"></i></div></div>').join('')+'</div></div>';}
function fpic(id,i){return '<img loading="eager" style="width:100%;height:clamp(100px,18vh,170px);object-fit:cover;border-radius:12px" src="'+assetURL('assets/'+F31_IMAGES[id]+'-'+i+'.webp')+'" alt="Illustrative '+fesc(fget(id).shift)+' environment">';}
function futureStart(){f31={stage:'story',order:[],picks:{},index:0,active:[],sessionId:newId(),mode:'solo',moment:0};state=fresh();state.screen='campus';render();}
function futureHome(){f31=null;state.screen='intro';render();}
function futureToggle(id){if(f31?.stage!=='select'||!fget(id))return;const n=f31.order.indexOf(id);if(n>=0)f31.order.splice(n,1);else if(f31.order.length<3)f31.order.push(id);futureSelect();}
function futureSelect(){fwrap('<section class="panel f38-select"><div class="stage">CHOOSE THREE FUTURES · '+f31.order.length+'/3</div><h2>What future will your team design?</h2><p class="lede">Choose three complementary futures. Each shapes Arthur’s visit differently; the other services retain safe baseline capabilities.</p>'+f391Previous()+f38PortfolioHint()+'<div class="cards">'+fm().map(m=>{const clue=F38_CLUES[m.id],selected=f31.order.includes(m.id);return '<article class="card">'+fpic(m.id,1)+'<h3>'+fesc(m.shift)+'</h3><p>'+fesc(m.question)+'</p><div class="f38-clues"><p><b>Arthur’s journey:</b> '+fesc(clue[0])+'</p><p><b>Complements:</b> '+fesc(clue[1])+'</p><p><b>Typical pressure:</b> '+fesc(clue[2])+'</p></div><button class="'+(selected?'primary':'secondary')+'" data-action="future-toggle" data-option="'+m.id+'" aria-pressed="'+selected+'" '+(!selected&&f31.order.length===3?'disabled':'')+'>'+(selected?'✓ Selected '+(f31.order.indexOf(m.id)+1):'Select future')+'</button></article>';}).join('')+'</div><div class="actions"><button class="primary" data-action="future-confirm" '+(f31.order.length===3?'':'disabled')+'>Build these three futures →</button></div></section>');}
function futureConfirm(){if(f31?.stage!=='select'||f31.order.length!==3)return;f31.stage='invest';f31.index=0;futureRound();}
function futureRound(){const id=f31.order[f31.index],m=fget(id);f31.stage='invest';fwrap('<section class="panel"><div class="stage">INVESTMENT '+(f31.index+1)+' OF 3 · '+fesc(m.shift)+'</div><h2>'+fesc(m.question)+'</h2><p class="lede">'+fesc(m.prompt)+'</p>'+frecap()+'<div class="cards">'+m.choices.map((c,i)=>{const ok=fpossible(f31.order,{...f31.picks,[id]:i});return '<article class="card">'+fpic(id,i)+'<h3>'+fesc(c.title)+'</h3><div class="card-snapshot positive"><b>Gains</b><span>'+fesc(c.gain)+'</span></div><div class="card-snapshot drawback"><b>ACHC takes on</b><span>'+fesc(c.trade)+'</span></div><div class="costs">'+RESOURCE_NAMES.map((k,j)=>'<span class="cost">'+k+' '+F31_COSTS[id][i][j]+'</span>').join('')+'</div><button class="primary" data-action="future-invest" data-option="'+i+'" '+(ok?'':'disabled')+'>'+(ok?'Choose this direction':'Budget limit')+'</button></article>';}).join('')+'</div><div class="actions"><button class="secondary" data-action="future-back">Back</button></div></section>');}
function futureInvest(raw){if(f31?.stage!=='invest')return;const i=Number(raw),id=f31.order[f31.index];if(![0,1,2].includes(i)||!fpossible(f31.order,{...f31.picks,[id]:i}))return;f31.picks[id]=i;f31.stage='reveal';const m=fget(id),c=m.choices[i];fwrap('<section class="panel"><div class="stage">YOUR DESIGN SHIFT · '+fesc(m.shift)+'</div><h2>'+fesc(c.title)+'</h2>'+frecap()+'<div class="reveal-layout"><div>'+fpic(id,i)+'</div><div><div class="reveal-gain"><strong>What Arthur could experience</strong><p>'+fesc(F32_STORIES[id][i])+'</p><p>'+fesc(c.gain)+'</p></div><div class="reveal-limit"><strong>ACHC takes on</strong><p>'+fesc(c.trade)+'</p></div></div></div><div class="reveal-insight"><strong>Protect in design</strong><span>'+fesc(c.arch)+'</span></div><details><summary>Architecture · planning · engineering</summary><p>'+fesc(c.arch)+'</p><p>'+fesc(c.plan)+'</p><p>'+fesc(c.eng)+'</p></details><div class="actions"><button class="primary" data-action="future-next">'+(f31.index===2?'Set opening-day priority →':'Next investment →')+'</button><button class="secondary" data-action="future-back">Reconsider</button></div></section>');}
function futureBack(){if(!f31)return;if(f31.stage==='reveal'){delete f31.picks[f31.order[f31.index]];futureRound();}else if(f31.stage==='invest'){if(f31.index===0){f31.stage='select';f31.picks={};futureSelect();}else{f31.index--;delete f31.picks[f31.order[f31.index]];futureRound();}}else if(f31.stage==='priority'){f31.index=2;delete f31.picks[f31.order[2]];futureRound();}}
function futureNext(){if(f31?.stage!=='reveal')return;if(f31.index<2){f31.index++;futureRound();}else{f31.stage='priority';fwrap('<section class="panel"><div class="stage">OPENING DAY</div><h2>Which future will you prioritize for operation?</h2><p class="lede">All three design directions retain value. Only one is assumed to receive opening-day operational focus.</p>'+frecap()+'<div class="cards">'+f31.order.map(id=>'<article class="card"><h3>'+fesc(fget(id).choices[f31.picks[id]].title)+'</h3><button class="primary" data-action="future-priority" data-option="'+id+'">Prioritize at opening</button></article>').join('')+'</div><div class="actions"><button class="secondary" data-action="future-back">Reconsider last investment</button></div></section>');}}
function futurePriority(id){if(f31?.stage!=='priority'||!f31.order.includes(id))return;f31.priority=id;f31.stage='disruption';fwrap('<section class="disruption"><div class="stage">ARTHUR’S PLAN CHANGES</div><h2>One unexpected finding. A campus under pressure.</h2><p>Imaging is delayed, urgent care demand rises, and Arthur needs an additional diagnostic step and an independent specialist review.</p><p>Which of your design choices can help, and which connections still rely on ordinary workflows?</p>'+frecap()+'<div class="actions"><button class="primary" data-action="future-outcome">See Arthur’s experience →</button></div></section>');}
function futureOutcome(){if(f31?.stage!=='disruption')return;f31.stage='result';const results=fmodel(f31.picks,f31.priority);fwrap('<section class="panel"><div class="stage">ARTHUR’S EXPERIENCE · YOUR FUTURE PORTFOLIO</div><h2>What your three futures enable.</h2>'+frecap()+'<div class="cards">'+results.map(r=>'<article class="card">'+fpic(r.id,f31.picks[r.id])+'<div class="stage">'+(r.status==='baseline'?'Baseline direction':r.active?'Opening-day focus':'Future-enabled')+'</div><h3>'+fesc(r.choice)+'</h3><p><b>Potential value:</b> '+fesc(r.gain)+'</p><p><b>Still needs:</b> '+fesc(r.trade)+'</p><p><b>Dependencies:</b> '+(r.missing.length?r.missing.map(k=>fesc(fget(k).shift)+' (baseline)').join(' · '):'Selected dependencies')+(r.enabled.length?' · '+r.enabled.map(k=>fesc(fget(k).shift)+' (future-enabled)').join(' · '):'')+'</p></article>').join('')+'</div><h3>What remains at baseline</h3><p>'+fm().filter(m=>!f31.order.includes(m.id)).map(m=>fesc(F31_BASE[m.id])).join(' ')+'</p><details><summary>Design implications and later-phase priorities</summary>'+f31.order.map(id=>{const c=fget(id).choices[f31.picks[id]];return '<h3>'+fesc(c.title)+'</h3><p>'+fesc(c.now)+'</p><p>'+fesc(c.later)+'</p>';}).join('')+'</details><p class="small">Illustrative dependency assessment, not a clinical outcome prediction. Opening focus is not a guarantee of operational readiness.</p><div class="actions"><button class="primary" data-action="future-reset">Build another portfolio</button><button class="secondary" data-action="future-home">Return home</button></div></section>');}


/* 3.2: explicit design provisions, operating activation and six patient moments.
 * Fictional qualitative rules for a workshop, not clinical predictions. */
const F32_ACT={access:[[0,1,1],[0,0,0],[0,1,1]],connected:[[0,1,0],[0,1,1],[0,1,1]],distributed:[[0,0,0],[0,1,1],[0,1,1]],intelligent:[[0,0,0],[0,1,1],[0,1,1]],operations:[[0,0,0],[0,1,1],[0,1,1]],adapt:[[0,0,0],[0,1,1],[0,0,0]]};
const F32_CAPS={
 access:[{built:['welcome','privateIntake'],live:['guidedArrival']},{built:['localIntake','shortRoutes'],live:['localOwnership']},{built:['welcome','privateIntake','partnerInterface'],live:['guidedArrival','partnerIntake']}],
 connected:[{built:['linkedRoutes'],live:['linkedSlots','handoff']},{built:['sharedPrep','shortRoutes'],live:['linkedSlots','handoff']},{built:['mobileRooms','shortRoutes'],live:['mobileService','handoff']}],
 distributed:[{built:['localConsult'],live:['localSpecialist']},{built:['hybridRoom'],live:['remoteReview']},{built:['hybridRoom','remoteWorkpoint'],live:['remoteReview','followup']}],
 intelligent:[{built:['localWorkpoint'],live:['localOwnership']},{built:['teamHub'],live:['taskOwner','handoff']},{built:['wirelessWorkpoint'],live:['taskOwner','mobileTeam']}],
 operations:[{built:['localCoordination'],live:['localEscalation']},{built:['coordinationHub'],live:['capacityView','resequence']},{built:['regionalLink'],live:['capacityView','regionalEscalation','partnerAcceptance']}],
 adapt:[{built:['specialtySpace'],live:['specialtyReliability']},{built:['flexRoom','equipmentSupport'],live:['flexStaff']},{built:['conversionSpace'],live:[]}]};
const F32_STORIES={
 access:['Arthur sees a single welcome desk, with private space to resolve exceptions.','Arthur goes directly to each service; he may repeat intake.','Arthur is guided across provider boundaries, with private local intake when required.'],
 connected:['Arthur follows linked routes between dedicated services.','Arthur has shared preparation and shorter transfers between compatible tests.','For suitable tests, Arthur can remain in a room while staff and equipment move.'],
 distributed:['Arthur meets the specialist on campus when a slot is available.','Arthur may join a remote specialist review from a private clinical room.','Arthur may receive some follow-up nearer home, if a receiving team accepts responsibility.'],
 intelligent:['Arthur meets familiar local teams with dedicated workpoints.','Arthur’s clinicians can discuss his readiness in a shared team hub.','Arthur’s care team can receive tasks near the point of care if mobile workflows are operational.'],
 operations:['Arthur’s departments manage their own queues from local workpoints.','A shared campus workpoint can help teams negotiate a changed schedule.','The campus can connect to regional escalation and referral teams when agreements are live.'],
 adapt:['Arthur receives care in purpose-designed specialty settings.','A compatible room could accommodate a changed assessment if staffing and equipment are ready.','Arthur’s visit may not change today; the campus protects future conversion without rebuilding core services.']};
const F32_KEY='arthur-care-well-futures-32';
const F32_MOMENTS=[
 ['Arrival','access-0.webp'],['Diagnostics','connected-1.webp'],['Specialist review','distributed-1.webp'],['Capacity pressure','operations-1.webp'],['Procedure readiness','core-story.webp'],['Transition home','wellness-story.webp']];
function fspent(picks,active){const t=fsum(picks);for(const id of active){if(picks[id]!==undefined)F32_ACT[id][picks[id]].forEach((v,j)=>t[j]+=v);}return t;}
function factiveFit(picks,active){return fspent(picks,active).every((v,j)=>v<=F31_BUDGET[j]);}
function fsave(){if(f31&&f31.stage!=='story'){try{localStorage.setItem(F32_KEY,JSON.stringify(f31));}catch{}}}
function fload(){try{const x=JSON.parse(localStorage.getItem(F32_KEY)||'null');if(!x||!Array.isArray(x.order)||new Set(x.order).size!==x.order.length||x.order.length>3||!x.order.every(fget)||!x.picks||!Object.entries(x.picks).every(([k,i])=>x.order.includes(k)&&[0,1,2].includes(i))||!Array.isArray(x.active)||new Set(x.active).size!==x.active.length||!x.active.every(k=>x.picks[k]!==undefined)||!factiveFit(x.picks,x.active))return null;if(!['select','invest','reveal','activation','disruption','result'].includes(x.stage)||!Number.isInteger(x.index)||x.index<0||x.index>2)return null;if(x.stage!=='select'&&x.order.length!==3)return null;if(['activation','disruption','result'].includes(x.stage)&&Object.keys(x.picks).length!==3)return null;return x;}catch{return null;}}
function futureResume(){f31=fload();if(!f31)return futureStart();if(f31.stage==='select')return futureSelect();if(f31.stage==='invest')return futureRound();if(f31.stage==='reveal'){const i=f31.picks[f31.order[f31.index]];f31.stage='invest';return futureInvest(String(i));}if(f31.stage==='activation')return futureActivation();if(f31.stage==='disruption')return futureDisruption();if(f31.stage==='result')return futureResult();}
function fjourney(picks,active){
 const built=new Set(),live=new Set(),owners={};for(const [id,i] of Object.entries(picks)){const c=F32_CAPS[id][i];for(const k of c.built){built.add(k);(owners[k]??=[]).push(id);}if(active.includes(id))for(const k of c.live){live.add(k);(owners[k]??=[]).push(id);}}
 const B=k=>built.has(k),L=k=>live.has(k),any=(...ks)=>ks.some(k=>B(k)||L(k));
 const make=(status,detail,why,keys)=>({status,detail,why,sources:[...new Set(keys.flatMap(k=>owners[k]||[]))]});
 const a=L('guidedArrival')|| (B('localIntake')&&L('taskOwner'))?make('helped','Arthur is guided to the right service. Independent intake exceptions still require local ownership.','Shared welcome needs accountable intake across providers.',['guidedArrival','partnerIntake','taskOwner']):any('welcome','localIntake','shortRoutes','taskOwner')?make('fragile','Arthur finds a clearer route or local desk, but separate intake can still require help.','Legibility and identity continuity are different capabilities.',['welcome','localIntake','shortRoutes','taskOwner']):make('fragile','Arthur uses ordinary directions and asks staff to confirm the next desk.','Basic access remains; an enhanced route was not invested in.',[]);
 const d=(B('sharedPrep')&&L('linkedSlots'))||(B('mobileRooms')&&L('mobileService')&&L('mobileTeam'))?make('helped','Arthur benefits from shared preparation and linked appointments, reducing unnecessary movement; surge resequencing is tested separately.','Space and operational capacity must work together.',['sharedPrep','linkedSlots','resequence','mobileRooms','mobileService','mobileTeam']):any('sharedPrep','linkedRoutes','mobileRooms','flexRoom','shortRoutes','linkedSlots','specialtySpace')?make('fragile','Arthur benefits from the route or preparation space, but teams still negotiate the delayed test.','A physical connection cannot guarantee a slot.',['sharedPrep','linkedRoutes','mobileRooms','flexRoom','shortRoutes','linkedSlots','specialtySpace']):make('hurt','The extra test cannot be fitted into the planned sequence; staff arrange a safe revised appointment.','Baseline diagnostic services remain available, but linked capacity was not protected.',[]);
 const sp=L('remoteReview')&&B('hybridRoom')?make('helped','A suitable remote review is available in a private room; referral acceptance and information exchange still require confirmation.','Hybrid space, available expertise and ownership are all necessary.',['remoteReview','hybridRoom','handoff','taskOwner','partnerAcceptance']):any('hybridRoom','localConsult','regionalLink','handoff','partnerAcceptance')?make('fragile','A consultation route exists, but staff must confirm availability and acceptance; a return visit may be needed.','A room or referral is not a confirmed specialist encounter.',['hybridRoom','localConsult','regionalLink','handoff','partnerAcceptance']):make('hurt','The additional specialist review cannot be confirmed today; a safe referral is arranged.','The campus has not advanced specialist access or accountable referral closure.',[]);
 const cap=L('capacityView')&&L('resequence')?make('helped','A named team can negotiate available slots and protect urgent demand; no additional capacity is assumed.','Visibility becomes valuable through decision authority.',['capacityView','resequence','linkedSlots','taskOwner']):any('coordinationHub','regionalLink','teamHub','wirelessWorkpoint','flexRoom','capacityView','linkedSlots','localCoordination','localWorkpoint')?make('fragile','Staff have useful local or shared workpoints, but still negotiate competing demand manually.','Shared capacity requires authority and staffing, not merely a display.',['coordinationHub','regionalLink','teamHub','wirelessWorkpoint','flexRoom','capacityView','linkedSlots','localCoordination','localWorkpoint']):make('hurt','Separate queues absorb the pressure and Arthur’s planned window is lost; staff arrange a safe alternative.','Local escalation remains available, but cross-service reallocation is not enhanced.',[]);
 const proc=L('handoff')&&(L('linkedSlots')||L('taskOwner'))&&sp.status!=='hurt'?make('helped','The surgical team has an accountable handoff to review the revised plan; clinical clearance remains with the team.','Readiness depends on accepted results and accountable clinical review.',['handoff','linkedSlots','taskOwner','remoteReview']):any('sharedPrep','linkedRoutes','teamHub','specialtySpace','flexRoom','handoff','taskOwner')?make('fragile','The day surgery team has a useful pathway or work environment, but readiness needs manual confirmation or rescheduling.','Preparation space cannot substitute for clinical clearance.',['sharedPrep','linkedRoutes','teamHub','specialtySpace','flexRoom','handoff','taskOwner']):make('hurt','The procedure plan cannot be confirmed today; the surgical team arranges reassessment.','Safe deferral is appropriate when readiness is unconfirmed.',[]);
 const home=L('followup')&&(L('taskOwner')||L('partnerAcceptance')||L('handoff'))?make('helped','Arthur and his wife know the next step and have an accountable receiving contact.','Follow-up requires acceptance, not just a referral.',['followup','taskOwner','partnerAcceptance','handoff']):any('welcome','remoteWorkpoint','hybridRoom','teamHub','regionalLink','localConsult','handoff')?make('fragile','Arthur leaves with instructions, but staff must confirm the receiving service or next appointment.','A connected transition requires named responsibility.',['welcome','remoteWorkpoint','hybridRoom','teamHub','regionalLink','localConsult','handoff']):make('fragile','Arthur receives ordinary discharge or referral instructions and must check the next appointment.','Baseline safe communication remains; closed-loop follow-up was not enhanced.',[]);
 return [a,d,sp,cap,proc,home];
}
function futureNext(){if(f31?.stage!=='reveal')return;if(f31.index<2){f31.index++;futureRound();}else{f31.active=f31.order.filter(id=>F32_ACT[id][f31.picks[id]].every(v=>v===0));f31.stage='activation';futureActivation();}}
function futureActivation(){f31.stage='activation';fwrap('<section class="panel"><div class="stage">OPENING DAY · DESIGN IS NOT OPERATIONS</div><h2>What can you actually activate?</h2><p class="lede">Your physical provisions remain. Use remaining capacity to activate compatible workflows. You may activate several, one, or none of the additional models.</p>'+frecap()+'<div class="cards">'+f31.order.map(id=>{const i=f31.picks[id],cost=F32_ACT[id][i],zero=cost.every(v=>v===0),on=f31.active.includes(id),ok=on||factiveFit(f31.picks,[...f31.active,id]);return '<article class="card"><h3>'+fesc(fget(id).choices[i].title)+'</h3><p>'+ (zero?'Ordinary operating model or physical provision; no added activation spend.':'Additional Change '+cost[1]+' · Operations '+cost[2])+'</p><button class="'+(on?'secondary':'primary')+'" data-action="future-activate" data-option="'+id+'" '+(zero||!ok?'disabled':'')+'>'+(zero?'Baseline / design provision':on?'✓ Activated · undo':ok?'Activate':'Insufficient capacity')+'</button></article>';}).join('')+'</div><div class="actions"><button class="primary" data-action="future-activation-done">Test Arthur’s journey →</button><button class="secondary" data-action="future-back">Reconsider investment</button></div></section>');}
function futureActivate(id){if(f31?.stage!=='activation'||!f31.order.includes(id)||F32_ACT[id][f31.picks[id]].every(v=>v===0))return;const on=f31.active.includes(id),next=on?f31.active.filter(k=>k!==id):[...f31.active,id];if(factiveFit(f31.picks,next))f31.active=next;futureActivation();}
function futureActivationDone(){if(f31?.stage!=='activation')return;f31.stage='disruption';futureDisruption();}
function futureDisruption(){fwrap('<section class="disruption"><div class="stage">ARTHUR’S PLAN CHANGES</div><h2>One unexpected finding. A campus under pressure.</h2><p>Arthur’s imaging is delayed. He needs additional diagnostic review and an independent specialist. Urgent care demand rises at the same time. His surgical readiness must be reassessed.</p>'+f371Art('disruption','f35-hero')+'<p>Time lost at arrival and intake now matters: Arthur’s diagnostic and surgical appointment window is under pressure.</p><p>Can the campus connect people, information, capacity and responsibility?</p>'+frecap()+f39ReservePanel()+'<div class="actions"><button class="primary" data-action="future-outcome" '+(f39ReserveOptions().includes(f31.reserveChoice)?'':'disabled')+'>See what Arthur experienced →</button></div></section>');}
function futureOutcome(){if(f31?.stage!=='disruption'||!f39ReserveOptions().includes(f31.reserveChoice))return;f31.reserveLocked=true;f31.stage='result';f31.moment=0;futureResult();}
function futureMoment(i){if(f31?.stage!=='result'||!Number.isInteger(i)||i<0||i>5)return;f31.moment=i;futureResult();}
function futureResult(){const ms=fjourney(f31.picks,f31.active),i=Math.max(0,Math.min(5,f31.moment||0)),m=ms[i],counts=['helped','fragile','hurt'].map(k=>ms.filter(x=>x.status===k).length);fwrap('<section class="panel"><div class="stage">ARTHUR’S EXPERIENCE · '+(i+1)+' OF 6</div><h2>'+fesc(F32_MOMENTS[i][0])+'</h2>'+frecap()+'<div class="journey-track">'+ms.map((x,j)=>'<button class="journey-node '+(i===j?'active':'')+'" data-action="future-moment" data-step="'+j+'"><strong>'+fesc(F32_MOMENTS[j][0])+'</strong><small>'+fesc(x.status==='helped'?'Helped':x.status==='fragile'?'Fragile':'Needs attention')+'</small></button>').join('')+'</div><div class="baseline-stage"><div class="baseline-scene"><img src="'+assetURL('assets/'+F32_MOMENTS[i][1])+'" alt="Illustrative care environment"></div><div class="baseline-text">'+stamp(m)+'<h3>'+fesc(m.detail)+'</h3><p><b>Design insight:</b> '+fesc(m.why)+'</p><p><b>Your decisions:</b> '+(m.sources.length?m.sources.map(id=>fesc(fget(id).choices[f31.picks[id]].title)).join(' · '):'No enhanced capability selected for this connection')+'</p></div></div><p class="small">Journey summary: '+counts[0]+' helped · '+counts[1]+' fragile · '+counts[2]+' need attention. Illustrative workshop outcomes, not clinical predictions.</p><div class="actions">'+(i<5?'<button class="primary" data-action="future-moment" data-step="'+(i+1)+'">Next moment →</button>':'<button class="primary" data-action="future-brief">View design brief →</button>')+'<button class="secondary" data-action="future-brief">Design brief</button></div></section>');}
function futureBrief(){if(f31?.stage!=='result')return;fwrap('<section class="panel"><div class="stage">YOUR ACHC DESIGN BRIEF</div><h2>What should the campus protect?</h2>'+frecap()+'<div class="cards">'+f31.order.map(id=>{const c=fget(id).choices[f31.picks[id]];return '<article class="card"><h3>'+fesc(c.title)+'</h3><p><b>Physical design:</b> '+fesc(c.arch)+'</p><p><b>Operations:</b> '+fesc(c.plan)+'</p><p><b>Engineering:</b> '+fesc(c.eng)+'</p><p><b>Later:</b> '+fesc(c.later)+'</p></article>';}).join('')+'</div><details><summary>Beyond Arthur · other campus services</summary><p>Urgent care and maternity require safe escalation and distinct clinical provisions. Ambulatory, primary care and partner services require governed handoffs. Day surgery and sterile processing retain specialized requirements. No room or team is assumed interchangeable without validation.</p><p>Unselected futures retain ordinary capabilities: '+fm().filter(m=>!f31.order.includes(m.id)).map(m=>fesc(F31_BASE[m.id])).join(' ')+'</p></details><div class="actions"><button class="primary" data-action="future-reset">Build another portfolio</button><button class="secondary" data-action="future-moment" data-step="0">Review Arthur</button><button class="secondary" data-action="future-home">Home</button></div></section>');}
const oldFutureBack=futureBack;
futureBack=function(){if(f31?.stage==='activation'){f31.active=[];f31.index=2;delete f31.picks[f31.order[2]];futureRound();}else oldFutureBack();};


/* 3.3 implementation horizons: a portfolio commits either the full opening
   model or a limited construction provision. No additional activation round. */
const F33_ENABLE={access:[null,null,[1,1,0]],connected:[null,null,null],distributed:[null,[1,1,0],[1,2,0]],intelligent:[null,null,[1,1,0]],operations:[null,[1,1,0],[2,1,0]],adapt:[null,null,[4,3,1]]};
const F33_PROVISIONS={access:[null,null,'Reserve private intake, shared navigation infrastructure and governed provider interfaces.'],connected:[null,null,null],distributed:[null,'Protect acoustic privacy, AV pathways, power and network readiness in suitable consult rooms.','Protect remote coordination workpoints and secure connectivity for future community pathways.'],intelligent:[null,null,'Protect wireless coverage, charging, device storage and distributed workpoints.'],operations:[null,'Reserve coordination workpoints, data interfaces and expandable connectivity.','Protect enterprise integration interfaces, resilient network pathways and expandable coordination workpoints.'],adapt:[null,null,'Protect conversion zones, service access and selected expandable infrastructure.']};
const F33_KEYS='arthur-care-well-xp-futures-391';
const f33Modes=(id,i)=>id==='adapt'&&i===2?['enable']:F33_ENABLE[id][i]?['now','enable']:['now'];
const f33Cost=(id,i,h)=>h==='enable'?F33_ENABLE[id][i]:F31_COSTS[id][i].map((v,j)=>v+F32_ACT[id][i][j]);
function f33Spend(p,h){const t=[0,0,0];for(const [id,i] of Object.entries(p)){const c=f33Cost(id,i,h[id]);if(!c)return [Infinity,Infinity,Infinity];c.forEach((v,j)=>t[j]+=v);}return t;}
function f33Fit(p,h){return f33Spend(p,h).every((v,j)=>v<=F31_BUDGET[j]);}
function f33Possible(order,p,h){if(!f33Fit(p,h))return false;const id=order.find(k=>p[k]===undefined);return !id||[0,1,2].some(i=>f33Modes(id,i).some(m=>f33Possible(order,{...p,[id]:i},{...h,[id]:m})));}
function f33Today(p,h){const live={};for(const [id,i] of Object.entries(p))if(h[id]==='now')live[id]=i;return fjourney(live,Object.keys(live));}
function f33Legacy(p,h){return fm().map(m=>{const i=p[m.id];if(i===undefined)return {id:m.id,title:m.shift,horizon:'deferred',detail:F31_BASE[m.id]+' Additional future provision not selected; validate retrofit exposure.'};const c=m.choices[i];return {id:m.id,title:c.title,horizon:h[m.id],detail:h[m.id]==='enable'?F33_PROVISIONS[m.id][i]:c.arch,next:h[m.id]==='enable'?c.trade:c.later};});}
function f33Status(h){return h==='now'?'Opening day':h==='enable'?'Future protected':'Not selected';}
function fsave(){if(f31&&f31.stage!=='story')try{localStorage.setItem(F33_KEYS,JSON.stringify(f31));}catch{}}
function fload(){try{const x=JSON.parse(localStorage.getItem(F33_KEYS)||'null');if(!x||!Array.isArray(x.order)||new Set(x.order).size!==x.order.length||x.order.length>3||!x.order.every(fget)||!x.picks||!x.horizons||!Object.entries(x.picks).every(([k,i])=>x.order.includes(k)&&[0,1,2].includes(i)&&f33Modes(k,i).includes(x.horizons[k]))||!f33Fit(x.picks,x.horizons)||!['select','invest','reveal','activation','disruption','result','finale','legacy','horizonClose'].includes(x.stage)||!Number.isInteger(x.index)||x.index<0||x.index>2)return null;if(x.stage!=='select'&&x.order.length!==3)return null;if(['activation','disruption','result','finale','legacy','horizonClose'].includes(x.stage)&&Object.keys(x.picks).length!==3)return null;if(x.stage==='reveal'&&x.picks[x.order[x.index]]===undefined)return null;return x;}catch{return null;}}
function futureStart(){f31={stage:'story',order:[],picks:{},horizons:{},preview:{},index:0,sessionId:newId(),mode:'solo',moment:0};state=fresh();state.screen='campus';render();}
function futureResume(){f31=fload();if(!f31)return futureStart();f31.preview={};if(f31.stage==='select')return futureSelect();if(f31.stage==='invest')return futureRound();if(f31.stage==='reveal')return futureReveal33();if(f31.stage==='activation')return futureActivation();if(f31.stage==='disruption')return futureDisruption();if(f31.stage==='legacy')return futureLegacy();if(f31.stage==='finale')return futureFinale();if(f31.stage==='horizonClose')return futureHorizonClose();return futureResult();}
function frecap(){const t=f33Spend(f31.picks,f31.horizons);if(f31.reserveLocked){const r=f34Evaluate(f31.picks,f31.horizons,f31.reserveChoice).reserve;if(r)r.cost.forEach((v,j)=>t[j]+=v);}return '<div class="choice-summary">'+f31.order.map(id=>'<div><small>'+fesc(fget(id).shift)+'</small><strong>'+(f31.picks[id]===undefined?'Not chosen':fesc(fget(id).choices[f31.picks[id]].title)+' · '+f33Status(f31.horizons[id]))+'</strong></div>').join('')+'</div><div class="resource-ribbon"><strong>Implementation capacity</strong><div class="resource-items">'+RESOURCE_NAMES.map((k,j)=>'<div class="resource-item"><span>'+k+' <b>'+(F31_BUDGET[j]-t[j])+' left</b></span><div class="resource-track"><i class="'+k+'" style="width:'+100*t[j]/F31_BUDGET[j]+'%"></i></div></div>').join('')+'</div></div>';}
function futureRound(){const id=f31.order[f31.index],m=fget(id);f31.stage='invest';f31.preview??={};fwrap('<section class="panel f33-panel"><div class="stage">INVESTMENT '+(f31.index+1)+' OF 3 · '+fesc(m.shift)+'</div><h2>'+fesc(m.question)+'</h2><p class="lede">'+fesc(m.prompt)+'</p>'+frecap()+'<div class="cards">'+m.choices.map((c,i)=>{const modes=f33Modes(id,i),possible=h=>f33Possible(f31.order,{...f31.picks,[id]:i},{...f31.horizons,[id]:h}),h=modes.includes(f31.preview[i])?f31.preview[i]:modes.find(possible)||modes[0],ok=possible(h),cost=f33Cost(id,i,h);return '<article class="card">'+fpic(id,i)+'<h3>'+fesc(c.title)+'</h3><div class="f33-horizons">'+modes.map(x=>'<button class="'+(h===x?'primary':'secondary')+'" data-action="future-horizon" data-option="'+i+'" data-horizon="'+x+'" aria-pressed="'+(h===x)+'">'+(x==='now'?'Opening day':'Enable future')+'</button>').join('')+'</div><div class="card-snapshot positive"><b>'+(h==='now'?'Gains':'Protect in design')+'</b><span>'+fesc(h==='now'?c.gain:F33_PROVISIONS[id][i])+'</span></div><div class="card-snapshot drawback"><b>ACHC takes on</b><span>'+fesc(h==='now'?c.trade:'Future fit-out, governance and activation still required; no enhanced opening-day service assumed.')+'</span></div><div class="costs">'+RESOURCE_NAMES.map((k,j)=>'<span class="cost">'+k+' '+cost[j]+'</span>').join('')+'</div><button class="primary" data-action="future-invest" data-option="'+i+':'+h+'" '+(ok?'':'disabled')+'>'+(ok?'Choose this direction':'Capacity limit')+'</button>'+(!ok?'<p class="small f38-limit">'+fesc(f38Limit(f31.order,{...f31.picks,[id]:i},{...f31.horizons,[id]:h}))+'</p>':'')+'</article>';}).join('')+'</div><div class="actions"><button class="secondary" data-action="future-back">Back</button></div></section>');}
function futureHorizon(raw,h){if(f31?.stage!=='invest')return;const i=Number(raw),id=f31.order[f31.index];if([0,1,2].includes(i)&&f33Modes(id,i).includes(h)){f31.preview[i]=h;futureRound();}}
function futureInvest(raw){if(f31?.stage!=='invest')return;const [v,h]=String(raw).split(':'),i=Number(v),id=f31.order[f31.index];if(![0,1,2].includes(i)||!f33Modes(id,i).includes(h)||!f33Possible(f31.order,{...f31.picks,[id]:i},{...f31.horizons,[id]:h}))return;f31.picks[id]=i;f31.horizons[id]=h;f31.stage='reveal';futureReveal33();}
function futureReveal33(){const id=f31.order[f31.index],i=f31.picks[id],h=f31.horizons[id],c=fget(id).choices[i];fwrap('<section class="panel f33-panel"><div class="stage">YOUR DESIGN SHIFT · '+f33Status(h)+'</div><h2>'+fesc(c.title)+'</h2>'+frecap()+'<div class="reveal-layout"><div>'+fpic(id,i)+'</div><div><div class="reveal-gain"><strong>'+(h==='now'?'What Arthur could experience':'What ACHC protects')+'</strong><p>'+fesc(h==='now'?F32_STORIES[id][i]:F33_PROVISIONS[id][i])+'</p></div><div class="reveal-limit"><strong>What it still needs</strong><p>'+fesc(c.trade)+'</p></div></div></div><div class="reveal-insight"><strong>Design implication</strong><span>'+fesc(h==='now'?c.arch:'Preserve the listed provisions now; verify scope and sizing before design commitment.')+'</span></div><details><summary>Architecture · planning · engineering</summary><p>'+fesc(c.arch)+'</p><p>'+fesc(c.plan)+'</p><p>'+fesc(c.eng)+'</p></details><div class="actions"><button class="primary" data-action="future-next">'+(f31.index===2?'Confirm your portfolio →':'Next investment →')+'</button><button class="secondary" data-action="future-back">Reconsider</button></div></section>');}
function futureNext(){if(f31?.stage!=='reveal')return;if(f31.index<2){f31.index++;f31.preview={};futureRound();}else futureActivation();}
function futureActivation(){f31.stage='activation';fwrap('<section class="panel f33-panel"><div class="stage">OPENING DAY AND BEYOND</div><h2>Your design portfolio is ready.</h2><p class="lede">You have committed to three directions. Opening-day models are tested now; future provisions protect options without assuming operational readiness.</p>'+frecap()+'<div class="cards">'+f31.order.map(id=>'<article class="card"><div class="stage">'+f33Status(f31.horizons[id])+'</div><h3>'+fesc(fget(id).choices[f31.picks[id]].title)+'</h3><p>'+fesc(f31.horizons[id]==='enable'?F33_PROVISIONS[id][f31.picks[id]]:fget(id).choices[f31.picks[id]].gain)+'</p></article>').join('')+'</div><div class="actions"><button class="primary" data-action="future-activation-done">Test Arthur’s journey →</button><button class="secondary" data-action="future-back">Reconsider investment</button></div></section>');}
futureBack=function(){if(!f31)return;if(f31.stage==='activation')f31.index=2;else if(f31.stage==='invest'){if(f31.index===0){f31.stage='select';f31.picks={};f31.horizons={};return futureSelect();}f31.index--;}else if(f31.stage!=='reveal')return;const id=f31.order[f31.index];delete f31.picks[id];delete f31.horizons[id];f31.preview={};futureRound();};
function futureResult(){const evaluation=f34Evaluate(f31.picks,f31.horizons,f31.reserveChoice),ms=evaluation.moments,i=Math.max(0,Math.min(5,f31.moment||0)),m=ms[i],values=[['Clarity',[0]],['Continuity',[1,2,4]],['Confidence',[3,5]]],status=x=>x.condition;fwrap('<section class="panel f33-panel"><div class="stage">ARTHUR TODAY · '+(i+1)+' OF 6</div><h2>'+fesc(F32_MOMENTS[i][0])+'</h2>'+frecap()+'<div class="journey-track">'+ms.map((x,j)=>'<button class="journey-node '+(i===j?'active':'')+'" data-action="future-moment" data-step="'+j+'"><strong>'+fesc(F32_MOMENTS[j][0])+'</strong><small>'+status(x)+'</small></button>').join('')+'</div><div class="baseline-stage"><div class="baseline-scene">'+f37OutcomeArt(i,m)+'</div><div class="baseline-text"><span class="status status-'+m.status+'">'+fesc(m.condition)+'</span>'+'<h3>'+fesc(m.detail)+'</h3><p><b>Design insight:</b> '+fesc(m.why)+'</p><p><b>Your decisions:</b> '+(m.sources.length?m.sources.map(id=>fesc(fget(id).choices[f31.picks[id]].title)).join(' · '):'No enhanced opening-day capability for this connection')+'</p></div></div>'+f48DesignPanel(i,m)+'<div class="three-needs">'+values.map(([v,ix])=>'<span><b>'+v+'</b> · '+(ix.some(j=>ms[j].status==='hurt')?'Design gap':ix.every(j=>ms[j].condition==='Connected')?'Connected':ix.some(j=>ms[j].condition==='Operationally vulnerable')?'Operationally vulnerable':'Supported')+'</span>').join('')+'</div><p class="small">Illustrative workshop outcomes, not clinical predictions. Usable physical provisions receive credit; future workflows are not active.</p>'+(evaluation.reserve?'<p class="small"><b>Response reserve:</b> '+fesc(evaluation.reserve.label)+' · 1 Change + 1 Operations used once. Remaining: '+evaluation.remaining.join(' / ')+'</p>':'')+'<div class="actions">'+(i<5?'<button class="primary" data-action="future-moment" data-step="'+(i+1)+'">Next moment →</button>':'<button class="primary" data-action="future-finale">Hear from Arthur →</button>')+'<button class="secondary" data-action="future-finale">Arthur’s reflection</button></div></section>');}
function futureLegacy(){if(!f31||!['result','finale','legacy','horizonClose'].includes(f31.stage))return;f31.stage='legacy';const rows=f33Legacy(f31.picks,f31.horizons);fwrap('<section class="panel f33-panel"><div class="stage">ACHC AT OPENING · ACHC TOMORROW</div><h2>Translate your choices into design.</h2><p class="lede">A strong opening day and a flexible future are different achievements.</p>'+frecap()+f39OpeningBrief()+'<h3>ACHC tomorrow · protected opportunities</h3><div class="cards">'+rows.filter(x=>x.horizon!=='deferred').map(x=>'<article class="card"><div class="stage">'+f33Status(x.horizon)+'</div><h3>'+fesc(x.title)+'</h3><p>'+fesc(x.detail)+'</p><p><b>Still to resolve:</b> '+fesc(x.next)+'</p></article>').join('')+'</div><details><summary>Unselected futures · potential retrofit exposure</summary>'+rows.filter(x=>x.horizon==='deferred').map(x=>'<p><b>'+fesc(x.title)+':</b> '+fesc(x.detail)+'</p>').join('')+'</details><details><summary>Beyond Arthur · other campus services</summary><p>Urgent care and maternity retain distinct clinical and escalation requirements. Ambulatory, primary care and partner services need governed handoffs. Day surgery and sterile processing retain specialized provisions. Validate applicability before translating these hypotheses into requirements.</p></details><div class="actions"><button class="primary" data-action="future-horizon-close">Look 10 and 20 years ahead →</button><button class="secondary" data-action="future-review-today">Review Arthur</button><button class="secondary" data-action="future-home">Home</button></div></section>');}


/* 3.4: explicit usable provisions, limited manual response reserve, no extra choices. */
const F34_USABLE={access:[[],[],['welcome','privateIntake']],connected:[[],[],[]],distributed:[[],['localConsult'],['localConsult']],intelligent:[[],[],['localWorkpoint']],operations:[[],['localCoordination'],['localCoordination']],adapt:[[],[],[]]};
function f34Evaluate(p,h,reserveChoice='hold'){
 const built=new Set(),live=new Set(),owners={};
 for(const [id,i] of Object.entries(p)){const c=F32_CAPS[id][i];for(const k of h[id]==='now'?c.built:F34_USABLE[id][i]){built.add(k);(owners[k]??=[]).push(id);}if(h[id]==='now')for(const k of c.live){live.add(k);(owners[k]??=[]).push(id);}}
 const B=k=>built.has(k),L=k=>live.has(k),any=(...ks)=>ks.some(k=>B(k)||L(k));
 const mk=(status,detail,why,keys)=>({status,detail,why,sources:[...new Set(keys.flatMap(k=>owners[k]||[]))]});
 const m=[];
 m.push(L('guidedArrival')||B('localIntake')&&L('taskOwner')?mk('helped','Arthur finds his next service with clear guidance.','Accessible arrival and accountable assistance reduce uncertainty.',['guidedArrival','localIntake','taskOwner']):mk('fragile',any('welcome','localIntake','shortRoutes')?'Arthur has a clearer physical route, but still checks in separately.':'Arthur asks staff to confirm his next desk.','Physical legibility helps without implying integrated registration.',['welcome','localIntake','shortRoutes']));
 m.push(B('sharedPrep')&&L('linkedSlots')||B('mobileRooms')&&L('mobileService')&&L('mobileTeam')||B('flexRoom')&&L('flexStaff')&&L('linkedSlots')?mk('helped','Arthur has an appropriate preparation or assessment setting and a linked next appointment.','Compatible space and staffing reduce movement; specialized imaging remains in its designated room.',['sharedPrep','linkedSlots','mobileRooms','mobileService','mobileTeam','flexRoom','flexStaff']):any('sharedPrep','linkedRoutes','mobileRooms','flexRoom','shortRoutes','specialtySpace','linkedSlots')?mk('fragile','Arthur has a useful route or clinical setting, but staff must negotiate the delayed test.','Space alone does not create diagnostic capacity.',['sharedPrep','linkedRoutes','mobileRooms','flexRoom','shortRoutes','specialtySpace','linkedSlots']):mk('hurt','The additional test cannot fit the planned sequence; staff arrange an alternative.','No enhanced diagnostic connection is available.',[]));
 m.push(L('remoteReview')&&B('hybridRoom')?mk('helped','Arthur can access a suitable remote specialist review; information exchange still needs confirmation.','Private space and an operating specialist network enable access.',['remoteReview','hybridRoom']):any('hybridRoom','localConsult','regionalLink','handoff','partnerAcceptance','flexRoom')?mk('fragile','Arthur has a possible review route or appropriate room, but specialist availability and acceptance must be confirmed.','A physical room cannot supply expertise.',['hybridRoom','localConsult','regionalLink','handoff','partnerAcceptance','flexRoom']):mk('hurt','A specialist review cannot be confirmed today; staff arrange a safe referral.','Specialist access remains at baseline.',[]));
 m.push(L('capacityView')&&L('resequence')||L('capacityView')&&L('regionalEscalation')&&L('linkedSlots')||B('flexRoom')&&L('flexStaff')&&(L('taskOwner')||L('linkedSlots'))?mk('helped','Staff can coordinate available slots or a suitable alternative assessment setting while protecting urgent demand.','Authority, compatible space and trained staff matter; no new capacity is assumed.',['capacityView','resequence','regionalEscalation','linkedSlots','flexRoom','flexStaff','taskOwner']):any('coordinationHub','regionalLink','teamHub','wirelessWorkpoint','flexRoom','capacityView','linkedSlots','localCoordination','localWorkpoint')?mk('fragile','Staff have useful workpoints or space but must negotiate competing demand manually.','Visibility and flexibility need accountable decisions.',['coordinationHub','regionalLink','teamHub','wirelessWorkpoint','flexRoom','capacityView','linkedSlots','localCoordination','localWorkpoint']):mk('hurt','Separate queues consume Arthur’s planned window; staff arrange a safe alternative.','Cross-service response is not enhanced.',[]));
 m.push(L('handoff')&&(L('linkedSlots')||L('taskOwner'))&&m[2].status!=='hurt'?mk('helped','The surgical team receives an accountable handoff for reviewing the revised plan.','Clinical clearance remains a separate professional decision.',['handoff','linkedSlots','taskOwner','remoteReview']):any('sharedPrep','linkedRoutes','teamHub','specialtySpace','flexRoom','handoff','taskOwner')?mk('fragile','The surgical team has a useful pathway, but must manually confirm readiness or reschedule.','Preparation and information do not substitute for clearance.',['sharedPrep','linkedRoutes','teamHub','specialtySpace','flexRoom','handoff','taskOwner']):mk('hurt','Readiness cannot be confirmed today; the surgical team arranges reassessment.','Safe deferral is appropriate.',[]));
 m.push(L('followup')&&(L('taskOwner')||L('partnerAcceptance')||L('handoff'))||L('partnerIntake')&&L('taskOwner')&&m[4].status!=='hurt'?mk('helped','Arthur and his wife have a named receiving contact and understand the next step.','Closed-loop responsibility can be supported by community care or coordinated intake and staff workflows.',['followup','taskOwner','partnerAcceptance','handoff','partnerIntake']):mk('fragile',any('welcome','remoteWorkpoint','hybridRoom','teamHub','regionalLink','localConsult','handoff')?'Arthur receives instructions, but the receiving service still needs confirmation.':'Arthur receives ordinary instructions and must check the next appointment.','Baseline communication remains; enhanced closure is not assured.',['welcome','remoteWorkpoint','hybridRoom','teamHub','regionalLink','localConsult','handoff']));
 // Kickoff balance candidate: reward a functional local pathway without implying campus-wide integration.
 // Only operating capabilities can trigger local assistance; future physical provisions alone cannot.
 const support=(i,kind,detail,why,keys,voice)=>{if(m[i].status==='helped')return;m[i]={...mk('helped',detail,why,keys),kind,voice};};
 if(B('localIntake')&&L('localOwnership'))support(0,'Locally supported','Arthur finds the department intake desk and gets help with its next step. He may still register again elsewhere.','Legible routes and accountable departmental intake are a real benefit; shared identity and campus-wide guidance remain separate dependencies.',['localIntake','shortRoutes','localOwnership'],'I knew where my department wanted me to go, even though we still had separate check-ins.');
 if(B('linkedRoutes')&&L('linkedSlots')&&L('handoff'))support(1,'Coordinated pathway','The diagnostic teams coordinate the revised sequence and give Arthur a linked next appointment. He still travels between departments.','Linked appointments and accountable handoffs improve continuity without requiring shared preparation space or creating extra diagnostic capacity.',['linkedRoutes','linkedSlots','handoff'],'The teams helped organize the next test. We still had to move between departments.');
 if(B('localConsult')&&L('localSpecialist'))support(2,'Locally supported','The local consultation team reviews the revised information and organizes the independent specialist referral. Independent review and acceptance are still pending.','A staffed local consultation pathway improves preparation and referral; it cannot substitute for independent specialist availability.',['localConsult','localSpecialist'],'The local team helped me understand what came next, but the independent specialist still needs to review it.');
 if(B('localCoordination')&&L('localEscalation')&&(L('localOwnership')||L('linkedSlots')||L('taskOwner')))support(3,'Locally supported','The department identifies an accountable contact, checks its available options and communicates the revised plan. Campus-wide priority and a new slot remain unconfirmed.','Local escalation and ownership improve the response without conferring cross-campus authority or creating new capacity.',['localCoordination','localEscalation','localOwnership','linkedSlots','taskOwner'],'Someone took responsibility for getting an answer, even though a new appointment was not guaranteed.');
 const spend=f33Spend(p,h),remaining=F31_BUDGET.map((v,j)=>v-spend[j]);let reserve=null;
 // One manual response, never a missing room, specialist, diagnostic slot or clinical clearance.
 if(remaining[1]>=1&&remaining[2]>=1){
  if(reserveChoice==='handoff'&&m[5].status==='fragile'&&(L('handoff')||L('taskOwner')||L('partnerIntake')||L('followup'))){
   reserve={moment:5,cost:[0,1,1],label:'Manual follow-up confirmation'};m[5]={...m[5],status:'helped',detail:'A staff member uses the response reserve to confirm the next contact and explain the plan to Arthur and his wife.',why:'A one-time manual response can close a handoff; it is not a new digital platform.'};
  }else if(reserveChoice==='capacity'&&(m[3].status==='hurt'||m[3].status==='fragile'&&any('localCoordination','coordinationHub','teamHub','localWorkpoint','linkedSlots'))){
   const route=m[3].status==='fragile';reserve={moment:3,cost:[0,1,1],label:'Manual coordination response'};m[3]={...m[3],status:route?'helped':'fragile',detail:route?'A staff member uses the reserve to confirm who will check available options and when Arthur will receive an update. No new slot is guaranteed.':'A staff member starts a manual escalation and gives Arthur an update; an alternative slot still needs to be found.',why:'Reserve buys a named, time-bound exception response, not permanent authority or new clinical capacity.',voice:route?'Someone took responsibility and told me when I would hear back. I still needed a confirmed appointment.':'Someone explained the delay, but we still needed an alternative.'};
  }else if(reserveChoice==='navigation'&&m[0].status==='fragile'){
   reserve={moment:0,cost:[0,1,1],label:'Personal navigation assistance'};m[0]={...m[0],status:'helped',detail:'A staff member uses the response reserve to guide Arthur to his next service.',why:'A person can bridge a navigation gap without creating integrated registration.'};
  }
 }
 // Arrival and intake influence the reliability of the downstream pathway, not clinical clearance.
 if(L('guidedArrival')&&L('partnerIntake')&&m[2].status==='fragile'){m[2].detail+=' Federated intake reduces repeated registration; specialist acceptance is still unconfirmed.';m[2].sources=[...new Set([...m[2].sources,...(owners.partnerIntake||[])])];}
 if((m[0].status==='fragile'||m[0].kind==='Locally supported')&&m[4].status==='helped'&&!L('guidedArrival')){m[4].status='fragile';m[4].detail+=' Earlier manual arrival and intake leave the appointment window vulnerable; staff must reconfirm timing.';m[4].why+=' Arrival reliability protects time for reassessment.';m[4].sources=[...new Set([...m[4].sources,...m[0].sources])];}
 m.forEach((x,i)=>{x.condition=reserve?.moment===i?'Manually supported':x.status==='hurt'?'Design gap':x.status==='helped'?(x.kind||(i===2?'Operationally vulnerable':'Connected')):x.sources.length?'Operationally vulnerable':(i===0||i===5?'Baseline supported':'Operationally vulnerable');});
 return {moments:m,reserve,spend,remaining:remaining.map((v,j)=>v-(reserve?.cost[j]||0))};
}
function f33Today(p,h){return f34Evaluate(p,h).moments;}
const F34_DEP_NOTES={access:'Confirm identity exchange, privacy and exception ownership across providers.',connected:'Confirm joint scheduling, compatible preparation and handoff ownership.',distributed:'Confirm specialist availability, clinical information access and receiving-team acceptance.',intelligent:'Confirm role-based task ownership, device support and secure connectivity.',operations:'Confirm status exchange, decision authority and escalation agreements.',adapt:'Confirm room eligibility, staffing, equipment, cleaning and engineering capacity.'};
function f33Legacy(p,h){return fm().map(m=>{const i=p[m.id];if(i===undefined)return {id:m.id,title:m.shift,horizon:'deferred',detail:F31_BASE[m.id]+' Additional future provision not selected; validate retrofit exposure.'};const c=m.choices[i];return {id:m.id,title:c.title,horizon:h[m.id],detail:h[m.id]==='enable'?F33_PROVISIONS[m.id][i]:c.arch,next:F34_DEP_NOTES[m.id]+' '+(h[m.id]==='enable'?'Future activation remains unfunded.':c.later)};});}


/* 3.5 storytelling and onboarding; 3.4 outcome/resource rules unchanged. */
let practiceHorizon='now';
practiceScreen=function(){
 const o=V3_PRACTICE.find(x=>x.id===practiceChoice),cost=x=>x.id==='reminder'&&practiceHorizon==='enable'?[1,1,0]:x.cost;
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4.9.3 Guided Workshop</div></div><section class="panel f33-panel"><div class="stage">LEARN TO PLAY · NO SPOILERS</div><h2>Practice a choice before meeting Arthur.</h2><p class="lede">In the real journey, choose three of six futures, then one direction per future. Here, try a neutral example. No real outcomes are revealed.</p><div class="cards">'+V3_PRACTICE.map(x=>'<article class="card"><h3>'+fesc(x.name)+'</h3>'+(x.id==='reminder'?'<div class="f33-horizons"><button class="'+(practiceHorizon==='now'?'primary':'secondary')+'" data-action="practice-horizon" data-horizon="now">Opening day</button><button class="'+(practiceHorizon==='enable'?'primary':'secondary')+'" data-action="practice-horizon" data-horizon="enable">Enable future</button></div>':'<div class="stage">Opening day</div>')+'<div class="card-snapshot positive"><b>Gains / protect</b><span>'+fesc(x.id==='reminder'&&practiceHorizon==='enable'?'Reserve a future reminder interface; no live reminders yet.':x.gain)+'</span></div><div class="card-snapshot drawback"><b>ACHC takes on</b><span>'+fesc(x.id==='reminder'&&practiceHorizon==='enable'?'Later integration and staffing still required.':x.burden)+'</span></div><div class="costs">'+RESOURCE_NAMES.map((k,i)=>'<span class="cost">'+k+' '+cost(x)[i]+'</span>').join('')+'</div><button class="primary" data-action="practice-pick" data-option="'+x.id+'" aria-pressed="'+(practiceChoice===x.id)+'">'+(practiceChoice===x.id?'✓ Selected':'Try this choice')+'</button></article>').join('')+'</div><div class="resource-ribbon"><strong>Practice capacity · resets before play</strong><div class="resource-items">'+RESOURCE_NAMES.map((k,i)=>{const used=o?cost(o)[i]:0;return '<div class="resource-item"><span>'+k+' <b>'+(4-used)+' left</b></span><div class="resource-track"><i class="'+k+'" style="width:'+used*25+'%"></i></div></div>'}).join('')+'</div></div><p><b>Capital</b> = physical provisions · <b>Change</b> = integration and governance · <b>Operations</b> = people and support.</p><p>Unavailable choices would leave too little capacity to finish. Unspent Change and Operations may support one limited manual response. Future enablement preserves options, not live services.</p><div class="actions"><button class="primary" data-action="practice-done" '+(o?'':'disabled')+'>Finish practice →</button><button class="secondary" data-action="practice-reset">Reset practice</button><button class="secondary" data-action="practice-exit">Return home</button></div></section></div>';
};
const F35_VOICE=[
 ['I knew where to go. That made a difference.','I found my way, but I still needed to ask someone.','I wasn’t sure where I was meant to go.'],
 ['I didn’t have to keep moving from place to place unnecessarily.','The staff helped me, but the extra test still meant waiting.','We had to change the plan for my tests.'],
 ['I could speak with a specialist about the change.','I’m waiting to hear whether the specialist can see me.','We need another appointment for the review.'],
 ['Someone was able to help coordinate the change.','People were trying to help, but the campus was busy.','My planned appointment window was lost.'],
 ['The surgical team has a clear handoff for reviewing my plan.','The team still needs to confirm whether I’m ready.','My procedure plan needs reassessment.'],
 ['My wife and I know who to contact and what happens next.','We have instructions, but still need to check the next appointment.','We need help understanding the next step.']];
function f35Voice(m,i){return m.voice||F35_VOICE[i][m.status==='helped'?0:m.status==='fragile'?1:2];}
function futureFinale(){if(!f31||!['result','finale'].includes(f31.stage))return;f31.stage='finale';const e=f34Evaluate(f31.picks,f31.horizons,f31.reserveChoice),m=e.moments;const themes=[['Clarity',0],['Continuity',m[4].status==='hurt'?4:m[1].status==='helped'?1:2],['Confidence',5]];
 const ending=m[5].status==='helped'?'“Even when my plan changed, I knew who would help me next.”':'“Everyone was doing their best. I just wish the next step was clearer for us.”';
 fwrap('<section class="panel f33-panel f35-finale"><div class="stage">ARTHUR TODAY · THE HUMAN REVEAL</div><h2>The visit ends. The connections remain.</h2><div class="reveal-layout"><div>'+f371Art('reflection','f35-hero')+'<p class="small">Arthur · fictional reflection</p></div><div><blockquote class="arthur-quote">'+ending+'</blockquote><div class="f35-values">'+themes.map(([t,i])=>'<div><b>'+t+'</b><p>“'+fesc(f35Voice(m[i],i))+'”</p></div>').join('')+'</div></div></div><div class="reveal-insight"><strong>Discuss together</strong><span>Which connection made the greatest difference? Which missing connection could no single department solve?</span></div><div class="actions"><button class="primary" data-action="future-legacy">Review ACHC at opening →</button><button class="secondary" data-action="future-review-today">Review the journey</button></div></section>');
}
const F35_HORIZONS=[
 ['Staffing','More hybrid teams, remote expertise and flexible workpoints.','Explore distributed specialist networks and new human–automation roles.','intelligent','distributed'],
 ['Technology','More interoperable information, contextual tools and secure device connectivity.','Explore governed predictive coordination and more autonomous assistive workflows.','intelligent','operations'],
 ['Operations','Shared capacity visibility and accountable cross-service coordination.','Explore regional orchestration across campus, community and home.','operations','connected'],
 ['Place','Adaptable clinical rooms, expandable infrastructure and hybrid consultation.','Explore conversion of compatible spaces and new campus connections.','adapt','distributed']];
function futureHorizonClose(){if(!f31||!['legacy','horizonClose'].includes(f31.stage))return;f31.stage='horizonClose';if(!xpActive)f31.completedAt??=new Date().toISOString();if(!xpActive)f391Archive(f391Record());const rows=f33Legacy(f31.picks,f31.horizons);const provision=id=>rows.find(x=>x.id===id);fwrap('<section class="panel f33-panel"><div class="stage">DESIGN TEAM CLOSEOUT · +10 / +20 YEARS</div><h2>What will your campus be ready to become?</h2><p class="lede">Illustrative scenarios, not forecasts or approved campus plans. No additional investment choices.</p><div class="f35-horizon-grid"><div><h3>+10 years · anticipated shifts</h3>'+f371Art('campus','f35-horizon-img')+''+F35_HORIZONS.map(([t,a])=>'<p><b>'+t+'</b> · '+fesc(a)+'</p>').join('')+'</div><div><h3>+20 years · longer-shot possibilities</h3>'+f371Art('futureHome','f35-horizon-img')+''+F35_HORIZONS.map(([t,a,b])=>'<p><b>'+t+'</b> · '+fesc(b)+'</p>').join('')+'</div></div><details><summary>How your portfolio connects to these futures</summary>'+F35_HORIZONS.map(([t,a,b,...ids])=>'<p><b>'+t+':</b> '+ids.map(id=>{const x=provision(id);return fesc(x.title)+' — '+f33Status(x.horizon);}).join(' · ')+'</p>').join('')+'<p>Selected provisions may reduce later retrofit; remaining prerequisites require validation. No speculative capability is assumed to be implemented.</p></details><div class="reveal-insight"><strong>One team commitment</strong><span>Agree on one design provision to protect now, one operating dependency to resolve, and one assumption to revisit as the campus evolves.</span></div>'+(xpActive?'':f391PilotPanel())+'<div class="actions"><button class="primary" data-action="future-reset">Replay from portfolio selection</button><button class="secondary" data-action="future-legacy">Review design legacy</button><button class="secondary" data-action="future-home">Home</button></div></section>');}


/* 3.6 navigation: draft editing and read-only review are separate operations. */
const NAV_LOCK_STAGES=['disruption','result','finale','legacy','horizonClose'];
let navOrigin=null;
const navLocked=()=>!!f31&&(f31.locked||NAV_LOCK_STAGES.includes(f31.stage));
const navWrapOriginal=fwrap;
fwrap=function(html){
 if(f31&&NAV_LOCK_STAGES.includes(f31.stage))f31.locked=true;
 if(!f31)return navWrapOriginal(html);
 const locked=navLocked(),story=f31.stage==='story';
 const nav='<div class="nav36" aria-label="Journey navigation"><span class="nav36-status">'+(locked?'Portfolio locked · review only':'Draft portfolio · changes allowed')+'</span><div class="nav36-actions">'+(f31.stage!=='select'?'<button class="secondary" data-action="nav-back">← Previous</button>':'')+'<button class="secondary" data-action="nav-review" data-dest="story">Review Arthur</button><button class="secondary" data-action="nav-review" data-dest="portfolio">Review portfolio</button>'+(!locked&&f31.stage!=='select'?'<button class="secondary" data-action="nav-edit" data-dest="select">Edit futures (reset investments)</button>':'')+'</div></div>';
 navWrapOriginal(nav+html);
};
const navLoad=fload;
fload=function(){const x=navLoad();if(x&&NAV_LOCK_STAGES.includes(x.stage)){x.locked=true;if(!['hold','navigation','capacity','handoff'].includes(x.reserveChoice))x.reserveChoice=x.stage==='disruption'?null:'hold';if(x.stage!=='disruption')x.reserveLocked=true;}return x;};
const navStart=futureStart;
futureStart=function(){navOrigin=null;navStart();};
const navHome=futureHome;
futureHome=function(){navOrigin=null;navHome();};
const navConfirm=futureActivationDone;
futureActivationDone=function(){if(f31?.stage!=='activation'||navLocked())return;f31.locked=true;navConfirm();};
function navReview(dest){
 if(!f31)return;
 navOrigin={stage:f31.stage,index:f31.index,moment:f31.moment};
 let body='';
 if(dest==='story'){
 body='<h2>Arthur and his planned visit</h2><p>Arthur, 72, is preparing for an outpatient procedure. He wants clarity, continuity and confidence.</p><div class="cards">'+BASELINE_STOPS.map(x=>'<article class="card"><h3>'+fesc(x.name)+'</h3><p>'+fesc(x.question)+'</p><p>'+fesc(x.issue)+'</p></article>').join('')+'</div>';
 }else{
 body='<h2>Your design decisions</h2>'+frecap()+'<div class="cards">'+f31.order.map((id,j)=>{const i=f31.picks[id],c=i===undefined?null:fget(id).choices[i];return '<article class="card"><div class="stage">INVESTMENT '+(j+1)+'</div><h3>'+fesc(c?c.title:fget(id).shift)+'</h3>'+(c?'<p><b>'+f33Status(f31.horizons[id])+'</b></p><p>'+fesc(f31.horizons[id]==='enable'?F33_PROVISIONS[id][i]:c.gain)+'</p><p><b>Design:</b> '+fesc(c.arch)+'</p>':'<p>Not chosen yet.</p>')+(!navLocked()&&c?'<button class="secondary" data-action="nav-edit" data-dest="'+j+'">Edit this and later rounds</button>':'')+'</article>';}).join('')+'</div>';
 }
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4.9.3 Guided Workshop</div></div><section class="panel"><div class="stage">REVIEW · '+(navLocked()?'LOCKED':'DRAFT')+'</div>'+body+'<div class="actions"><button class="primary" data-action="nav-return">Return to your current screen →</button></div></section></div>';
}
function navReturn(){
 if(!f31||!navOrigin)return;const o=navOrigin;navOrigin=null;f31.stage=o.stage;f31.index=o.index;f31.moment=o.moment;
 if(o.stage==='select')return futureSelect();if(o.stage==='invest')return futureRound();if(o.stage==='reveal')return futureReveal33();if(o.stage==='activation')return futureActivation();if(o.stage==='disruption')return futureDisruption();if(o.stage==='result')return futureResult();if(o.stage==='finale')return futureFinale();if(o.stage==='legacy')return futureLegacy();if(o.stage==='horizonClose')return futureHorizonClose();
}
function navEdit(dest){
 if(!f31||navLocked())return;navOrigin=null;
 if(dest==='select'){f31.picks={};f31.horizons={};f31.preview={};f31.index=0;f31.stage='select';return futureSelect();}
 const j=Number(dest);if(!Number.isInteger(j)||j<0||j>2||f31.picks[f31.order[j]]===undefined)return;
 for(let k=j;k<3;k++){delete f31.picks[f31.order[k]];delete f31.horizons[f31.order[k]];}
 f31.index=j;f31.preview={};futureRound();
}
function navBack(){
 if(!f31)return;
 if(!navLocked())return futureBack();
 if(f31.stage==='disruption')return navReview('portfolio');
 if(f31.stage==='result'){if(f31.moment>0){f31.moment--;return futureResult();}f31.stage='disruption';return futureDisruption();}
 if(f31.stage==='finale'){f31.stage='result';f31.moment=5;return futureResult();}
 if(f31.stage==='legacy'){f31.stage='finale';return futureFinale();}
 if(f31.stage==='horizonClose')return futureLegacy();
}



/* 3.7.1 Visual manifest. Asset filenames are stable; missing artwork falls back to
   a neutral scene caption rather than depicting a capability not in the portfolio. */
const F371_ART={"portrait":["visual-portrait.webp","Arthur, patient","https://raw.githubusercontent.com/cathylester2026/Arthur-by-Design-0.1/64ef53f7bab72ace3bbdd8a07d136ce05606c92d/public/assets/design-discharge-guide.png"],"arrival":["visual-arrival.webp","Arthur and a staff navigator","https://raw.githubusercontent.com/cathylester2026/Arthur-by-Design-0.1/64ef53f7bab72ace3bbdd8a07d136ce05606c92d/public/assets/design-layered-guidance.png"],"lab":["visual-lab.webp","Outpatient blood collection","assets/lab-journey.webp"],"imaging":["visual-imaging.webp","Arthur in a diagnostic imaging suite",null],"consult":["visual-consult.webp","Arthur, his wife in civilian clothing, and clinician reviewing the plan",null],"disruption":["visual-disruption.webp","Arthur and his wife discuss a changed plan with a clinician",null],"coordination":["visual-coordination.webp","Staff coordinating care",null],"remote":["visual-remote-review.webp","Arthur receives remote specialist review",null],"readiness":["visual-readiness.webp","Arthur and family discuss readiness with a clinician",null],"transition":["visual-transition.webp","Arthur leaving with his wife in civilian clothing",null],"reflection":["visual-reflection.webp","Arthur reflecting on his experience",null],"campus":["visual-campus.webp","Conceptual future campus",null],"reviewPending":["visual-review-pending.webp","Arthur and his wife discuss next steps; review not yet confirmed",null],"readinessPending":["visual-readiness-pending.webp","Arthur and family discuss outstanding clinical review",null],"departurePending":["visual-departure-pending.webp","Arthur and his wife leaving with follow-up still to confirm",null],"arrivalOutcome":["visual-arrival-outcome.webp","Arthur with a staff navigator","https://raw.githubusercontent.com/cathylester2026/Arthur-by-Design-0.1/64ef53f7bab72ace3bbdd8a07d136ce05606c92d/public/assets/design-layered-guidance.png"],"diagnosticsOutcome":["visual-diagnostics-outcome.webp","Arthur receiving laboratory work",null],"futureHome":["visual-future-home.webp","Speculative future home care with remote support",null]};
function f371Art(id,css=''){
 const a=F371_ART[id];if(!a)return '';
 return '<figure class="f371-scene"><img class="'+css+'" src="assets/'+a[0]+'" alt="'+fesc(a[1])+'" data-scene-fallback="'+fesc(a[2]||'')+'"><figcaption hidden>'+fesc(a[1])+' · illustrative scene</figcaption></figure>';
}
app.addEventListener('error',e=>{const img=e.target;if(!img||img.tagName!=='IMG'||!img.hasAttribute('data-scene-fallback'))return;const fallback=img.getAttribute('data-scene-fallback');if(fallback){img.setAttribute('data-scene-fallback','');img.src=fallback;}else{img.hidden=true;const cap=img.parentElement?.querySelector('figcaption');if(cap)cap.hidden=false;}},true);
function f37OutcomeArt(i,m){
 let id=['arrivalOutcome','diagnosticsOutcome','reviewPending','reviewPending','readinessPending','departurePending'][i];
 // A navigator, completed test, or virtual specialist must not imply an unearned outcome.
 if(i===0&&m.status!=='helped')id=null;
 if(i===1&&m.status==='hurt')id=null;
 if(i===2&&m.status==='helped')id='remote';
 if(i===3&&m.status==='helped')id='coordination';
 if(i===4&&m.status==='helped')id='readiness';
 if(i===5&&m.status==='helped')id='transition';
 if(m.kind||m.voice)id=null; // no image suggesting unearned integration or new capacity
 return id?f371Art(id):'<div class="scene36-placeholder"><strong>'+fesc(F32_MOMENTS[i][0])+'</strong><p>'+fesc(m.detail)+'</p></div>';
}



/* 4.8: Convert the outcome into a design discussion, not a new score or an approved requirement.
   The 4.7 evaluator and its opening-day/future distinction are unchanged. */
const F48_DESIGN=[
 {physical:['Where should welcome, assisted navigation and private exception handling live?','Which entrances and departmental thresholds need a legible, accessible route?','Where is the minimum accessible welcome and exception space needed?'],local:'Which local intake thresholds work well, and where must people still change registration queues?',dependency:['Who maintains arrival information and owns exceptions across providers?','Who takes responsibility when intake or wayfinding crosses a provider boundary?'],future:'What identity, network and wayfinding provisions should be protected for future shared intake?',shared:['Front door and intake locations','Exception ownership across providers','Future identity and wayfinding interfaces']},
 {physical:['What linked preparation, waiting and transfer spaces support the revised test sequence?','Where can shared preparation or shorter routes reduce movement without duplicating specialty rooms?','Which compatible spaces and transfer routes are essential if another diagnostic test is needed?'],local:'Which pathways between departmental diagnostic rooms should be protected even without a shared preparation core?',dependency:['Who controls linked appointments, preparation and handoff when the schedule changes?','Who can negotiate an available diagnostic slot and communicate a revised itinerary?'],future:'Which flexible preparation zones, equipment routes and scheduling interfaces should remain adaptable?',shared:['Preparation and diagnostic routes','Linked scheduling and handoffs','Flexible prep and equipment paths']},
 {physical:['Where can a private, accessible specialist consultation take place?','Which existing consult room can support a private review without promising specialist availability?','Where would a patient wait or receive a safe referral if specialist review is unavailable?'],local:'What should local consultation rooms support while the independent specialist review remains pending?',dependency:['Who confirms specialist acceptance, clinical information access and escalation?','How will local teams arrange an independent review if no specialist can be confirmed?'],future:'What privacy, acoustic, audiovisual and network provisions should be reserved for hybrid specialist access?',shared:['Consultation privacy and access','Specialist acceptance and referral','Hybrid consultation infrastructure']},
 {physical:['Where can coordination and escalation occur with access to appropriate information?','Which local workpoints or coordination spaces support the response to competing demand?','Where should staff manage exception responses if capacity cannot be resequenced?'],local:'How should departmental coordination spaces connect to campus escalation without assuming shared authority?',dependency:['Who has authority to protect urgent demand and coordinate the next available option?','Who provides the next update, and who can actually change a cross-service schedule?'],future:'What interoperable status, communication and flexible workpoint infrastructure should be protected?',shared:['Coordination workpoints','Capacity / escalation authority','Status and communication interfaces']},
 {physical:['Where should teams review revised readiness and conduct private preparation or assessment?','Which preparation and consultation spaces support reassessment without implying clearance?','What safe reassessment, deferral and transfer pathway does the layout need to support?'],local:'Where can the receiving team reassess readiness while clinical clearance is still pending?',dependency:['Who accepts the handoff and confirms all remaining clinical prerequisites?','Who must confirm clinical prerequisites before the procedure can proceed or safely be deferred?'],future:'What modular preparation, secure information and handoff provisions should support future workflow change?',shared:['Reassessment and preparation','Handoff and clinical clearance','Modular space and secure exchange']},
 {physical:['Where can Arthur and his support person receive private instructions and a confirmed next contact?','What space is needed for understandable instructions and assisted follow-up?','Where can staff help patients resolve an unclear next appointment or contact?'],local:'What local departure and navigation support can be provided pending a receiving-service confirmation?',dependency:['Who accepts responsibility for follow-up and communicates the next step?','Who confirms the receiving contact before Arthur leaves, especially across provider boundaries?'],future:'What follow-up, pharmacy and virtual-care interfaces should the design protect without assuming future activation?',shared:['Departure and support-person space','Closed-loop follow-up responsibility','Future care interfaces']}
];
function f48DesignQuestions(i,m){
 const d=F48_DESIGN[i];if(!d||!m)return null;
 const status=m.status,local=m.kind==='Locally supported'||m.kind==='Coordinated pathway'||m.condition==='Manually supported';
 const severity=status==='helped'?0:status==='hurt'?2:1;
 return {moment:F32_MOMENTS[i][0],condition:m.condition,physical:local?d.local:d.physical[severity],dependency:d.dependency[status==='helped'?0:1],future:d.future};
}
function f48DesignRows(t){
 const e=f34Evaluate(t.picks,t.horizons,t.reserve_choice||'hold');
 return e.moments.map((m,i)=>f48DesignQuestions(i,m));
}
function f48DesignPanel(i,m){
 const q=f48DesignQuestions(i,m);if(!q)return '';
 return '<details class="f48-design"><summary>Translate into design</summary><div class="f48-questions">'+[['Physical design',q.physical],['Operating dependency',q.dependency],['Future provision',q.future]].map(([label,value])=>'<div><strong>'+fesc(label)+'</strong><p>'+fesc(value)+'</p></div>').join('')+'</div><p class="small">Workshop questions, not approved design requirements.</p></details>';
}
function f48SharedPanel(i){
 const d=F48_DESIGN[i];if(!d)return '';
 return '<div class="f48-project"><strong>Translate into design</strong><div class="f48-questions">'+[['Physical',d.shared[0]],['Operations',d.shared[1]],['Future',d.shared[2]]].map(([label,value])=>'<div><strong>'+fesc(label)+'</strong><p>'+fesc(value)+'</p></div>').join('')+'</div></div>';
}

/* 4.0 entry shell. Local rehearsal is deliberately not presented as network play. */
let xpLocal=null;
function xpHome(){
 const saved=load();
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div></div><section class="hero intro-v9"><div class="eyebrow">Airdrie Covenant Health Centre · Digital visioning</div><h1>One campus. Many perspectives.</h1><p>Design the connections that shape Arthur’s experience and the campus of tomorrow.</p><div class="xp-entry">'+[
 ['future-start','Build Your Future · solo','Build three futures and experience Arthur’s journey.'],
 ['xp-join','Join a design team','Join the facilitated workshop with a session code.'],
 ['xp-host','Facilitate a session','Create a live workshop and guide the story.'],
 ['practice-start','Learn to play','Try the mechanics without spoilers.']
 ].map(([a,t,d])=>'<button class="xp-mode" data-action="'+a+'"><strong>'+t+'</strong><span>'+d+'</span></button>').join('')+'</div><div class="actions">'+(fload()?'<button class="secondary" data-action="future-resume">Resume solo portfolio</button>':'')+'<button class="secondary" data-action="begin">Guided demonstration</button>'+(saved&&saved.screen!=='intro'?'<button class="secondary" data-action="resume">Resume classic journey</button>':'')+'</div></section></div>';
}
function xpScreen(mode){
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div></div><section class="panel"><div class="stage">FACILITATED EXPERIENCE · SETUP PILOT</div><h2>'+(mode==='host'?'Prepare your workshop':'Join a design team')+'</h2><p class="lede">Live multi-device sessions are not connected yet. Solo play and practice remain available.</p>'+(mode==='host'?'<div class="xp-entry"><label>Number of tables<input id="xp-tables" type="number" min="1" max="20" value="6"></label><label>Participants per table<input id="xp-size" type="number" min="1" max="10" value="5"></label></div><p>One shared portfolio per table. Rotate decision ownership through the three investment rounds.</p><button class="primary" data-action="xp-rehearse">Preview workshop setup</button>':'<p>Session-code joining will be enabled when the shared session service is configured. No local code will connect separate devices.</p>')+'<div class="actions"><button class="secondary" data-action="xp-home">Return home</button></div></section></div>';
}
function xpRehearse(){
 const t=Number(document.getElementById('xp-tables')?.value),n=Number(document.getElementById('xp-size')?.value);
 if(!Number.isInteger(t)||t<1||t>20||!Number.isInteger(n)||n<1||n>10){const p=document.createElement('p');p.textContent='Enter 1–20 tables and 1–10 participants per table.';p.setAttribute('role','alert');app.querySelector('.panel').append(p);return;}
 xpLocal={tables:t,size:n};app.innerHTML='<div class="shell"><section class="panel"><div class="stage">LOCAL REHEARSAL · NOT A LIVE SESSION</div><h2>'+t+' teams · '+(t*n)+' participant places</h2><p>Proposed workshop configuration. No participant connections or session codes have been created.</p><div class="xp-entry">'+Array.from({length:t},(_,i)=>'<article class="card"><h3>Table '+(i+1)+'</h3><p>'+n+' participant places</p><p>Decision owners: '+[0,1,2].map(j=>'Participant '+(j%n+1)).join(' → ')+'</p></article>').join('')+'</div><div class="actions"><button class="secondary" data-action="xp-host">Edit setup</button><button class="secondary" data-action="xp-home">Home</button></div></section></div>';
}
intro=xpHome;


/* Connected lobby pilot: bearer-like workshop credentials never appear in share URLs. */
let xpConnection=null,xpTimer=null,xpBusy=false,xpGeneration=0;
const xpStop=()=>{clearInterval(xpTimer);xpTimer=null;xpGeneration++;};
function xpLoad(){try{return JSON.parse(sessionStorage.getItem('cw4-lobby')||'null')}catch{return null}}
async function xpCall(action,body={}){
 const r=await fetch(CFG.lobbyUrl,{method:'POST',headers:{'Content-Type':'application/json',apikey:CFG.lobbyPublishableKey},body:JSON.stringify({action,...body,engineVersion:'3.9.2-balance'})});
 const data=await r.json();if(!r.ok)throw Error(data.error||'Session service unavailable');if(data.session&&data.session.engine_version!=='3.9.2-balance')throw Error('The live lobby is not yet running the 3.9.2-balance strategic engine. Use solo mode or the matching workshop release.');return data;
}
function xpNotice(msg){const e=document.getElementById('xp-status');if(e)e.textContent=msg;}
function xpScreenLive(mode){
 xpStop();
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div></div><section class="panel"><div class="stage">CONNECTED LOBBY · PILOT</div><h2>'+(mode==='host'?'Create your workshop':'Join a design team')+'</h2><p>Use table and seat numbers only. No participant names or clinical data are collected.</p><div class="xp-entry">'+(mode==='host'?'<label>Tables<input id="xp-tables" type="number" min="1" max="20" value="6"></label><label>Seats per table<input id="xp-size" type="number" min="1" max="10" value="5"></label>':'<label>Session code<input id="xp-code" maxlength="12" autocomplete="off" autocapitalize="characters"></label><label>Table number<input id="xp-table" type="number" min="1" max="20" value="1"></label>')+'</div><p id="xp-status" role="status"></p><div class="actions"><button class="primary" data-action="'+(mode==='host'?'xp-create-live':'xp-join-live')+'">'+(mode==='host'?'Create live lobby':'Join live lobby')+'</button>'+(xpLoad()?'<button class="secondary" data-action="xp-resume-live">Resume lobby</button>':'')+'<button class="secondary" data-action="xp-home">Home</button></div><p class="small">Shared table decisions and facilitator-controlled release of outcomes.</p></section></div>';
}
async function xpConnect(mode){
 if(xpBusy)return;xpBusy=true;const gen=xpGeneration;xpNotice('Connecting…');
 try{
 const body=mode==='host'?{tables:Number(document.getElementById('xp-tables').value),seats:Number(document.getElementById('xp-size').value)}:{code:document.getElementById('xp-code').value.trim().toUpperCase(),table:Number(document.getElementById('xp-table').value)};
 const d=await xpCall(mode==='host'?'create':'join',body);if(gen!==xpGeneration)return;
 xpConnection={code:d.session.code,token:d.token,role:d.role};sessionStorage.setItem('cw4-lobby',JSON.stringify(xpConnection));await xpRefresh(true);
 }catch(e){xpNotice(e.message)}finally{xpBusy=false;}
}
async function xpRefresh(start=false){
 const gen=xpGeneration;if(!xpConnection)return;
 try{const d=await xpCall('status',xpConnection);if(gen!==xpGeneration)return;xpRenderLobby(d);if(start){clearInterval(xpTimer);xpTimer=setInterval(()=>xpRefresh(),3000);}if(d.session.phase==='closed'){clearInterval(xpTimer);xpTimer=null;}}
 catch(e){if(gen!==xpGeneration)return;xpNotice(e.message+' · Retry or return home.');}
}
function xpRenderLobby(d){
 const s=d.session,host=d.role==='host',closed=s.phase==='closed';
 const tables=host?Array.from({length:s.table_count},(_,i)=>i+1):[d.member.table_no];
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div></div><section class="panel"><div class="stage">'+(closed?'SESSION CLOSED':'LIVE LOBBY · '+(host?'FACILITATOR':'PARTICIPANT'))+'</div><h2>'+ (host?'Workshop lobby':'Table '+d.member.table_no+' · Seat '+d.member.seat_no)+'</h2><p>Session code: <strong>'+fesc(s.code)+'</strong></p><p id="xp-status" role="status">'+(closed?'The facilitator closed this session.':host?d.roster.length+' / '+s.table_count*s.seats_per_table+' seats joined':'Waiting for the facilitator to begin Arthur’s journey.')+'</p><div class="xp-entry">'+tables.map(t=>'<article class="card"><h3>Table '+t+'</h3><p>'+d.roster.filter(x=>x.table_no===t).length+' / '+s.seats_per_table+' joined</p><p>'+Array.from({length:s.seats_per_table},(_,i)=>d.roster.some(x=>x.table_no===t&&x.seat_no===i+1)?'● '+(i+1):'○ '+(i+1)).join(' · ')+'</p></article>').join('')+'</div><div class="actions">'+(host&&!closed?'<button class="secondary" data-action="xp-close-live">Close lobby</button>':'')+'<button class="secondary" data-action="xp-refresh-live">Refresh</button><button class="secondary" data-action="xp-home">Home</button></div></section></div>';
}
async function xpResumeLive(){xpConnection=xpLoad();if(xpConnection)await xpRefresh(true);}
async function xpCloseLive(){if(!xpConnection||xpBusy)return;xpBusy=true;try{await xpCall('close',xpConnection);await xpRefresh();}catch(e){xpNotice(e.message)}finally{xpBusy=false;}}
xpScreen=xpScreenLive;


/* 4.1: shared table decisions. Reuse the original rendering and engine. */
let xpData=null,xpViewKey='',xpDraft=[],xpActive=false,xpPending=false;
const xpPhaseRound=p=>/^round[123]$/.test(p)?Number(p.slice(-1)):0;
const xpTeam=()=>xpData?.teams?.find(t=>t.table_no===xpData?.member?.table_no);
const xpOwner=()=>!!xpTeam()&&xpTeam().owner===xpData.member.seat_no;
const xpOriginalWrap=fwrap;
const xpOriginalSave=fsave;
fsave=function(){if(!xpActive)xpOriginalSave();};
fwrap=function(html){
 if(!xpActive)return xpOriginalWrap(html);
 const t=xpTeam(),phase=xpData.session.phase,ready=t?.ready;
 const banner='<div class="nav36"><strong>Table '+xpData.member.table_no+' · Seat '+xpData.member.seat_no+'</strong><span>'+ (phase==='reveal'?'Portfolio locked · review only':ready?'Decision committed · wait for facilitator':xpOwner()?'You are the decision owner':'Discuss together · Seat '+t?.owner+' commits')+'</span><button class="secondary" data-action="xp-refresh-live">Refresh</button><button class="secondary" data-action="xp-home">Home</button></div>';
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div></div>'+banner+'<p id="xp-status" role="status"></p>'+html+'</div>';
 for(const b of app.querySelectorAll('button[data-action]')){
  const a=b.dataset.action;
  if(['future-back','nav-back','nav-edit','nav-review','future-reset','future-home'].includes(a)){b.hidden=true;continue;}
  if(phase==='select'&&a==='future-confirm'){b.disabled=b.disabled||!xpOwner()||ready;b.textContent=ready?'Committed':'Commit team futures';}
  if(/^round/.test(phase)&&a==='future-invest'){b.disabled=b.disabled||!xpOwner()||ready;if(!xpOwner()&&!ready&&b.textContent==='Choose this direction')b.textContent='Discuss this direction';}
  if(/^round/.test(phase)&&a==='future-next'){b.disabled=true;b.textContent='Waiting for facilitator';}
  if(phase==='select'&&a==='future-toggle'&&ready)b.disabled=true;
 }
};
const xpBaseHome=xpHome;
const xpOldStop=xpStop;
function xpExit(){xpOldStop();xpActive=false;xpData=null;xpViewKey='';f31=null;storyHome();}
function xpMakeState(t,stage,index=0){
 f31={stage,order:[...t.futures],picks:{...t.picks},horizons:{...t.horizons},preview:{},index,moment:0,mode:'xplayer',locked:stage==='result',sessionId:xpData.session.id,reserveChoice:t.reserve_choice||null,reserveLocked:!!t.reserve_choice};
}
function xpRenderParticipant(d){
 const t=xpTeam(),p=d.session.phase,r=xpPhaseRound(p);
 if(!t)return;
 if(p==='select'){
  xpMakeState(t,'select');f31.order=t.ready?[...t.futures]:[...xpDraft];futureSelect();
 }else if(r){
  xpMakeState(t,t.ready?'reveal':'invest',r-1);if(t.ready)futureReveal33();else futureRound();
 }else if(p==='reveal'){
  xpMakeState(t,'result');futureResult();
 }
}
const xpLobbyOriginal=xpRenderLobby;
xpRenderLobby=function(d){
 const previous=xpData;xpData=d;
 const p=d.session.phase;
 if(d.role==='participant'&&['select','round1','round2','round3','reveal'].includes(p)){
  const t=xpTeam();const k=p+':'+t?.revision+':'+t?.owner;
  if(k===xpViewKey&&xpActive)return;
  xpViewKey=k;xpActive=true;if(p==='select'&&previous?.session.phase!==p)xpDraft=[];
  xpRenderParticipant(d);return;
 }
 xpActive=false;xpViewKey='';
 if(d.role!=='host'||p==='closed')return xpLobbyOriginal(d);
 const t=d.teams||[],active=d.activeTables||[],ready=p==='lobby'?active.length>0:active.length>0&&active.every(n=>t.find(x=>x.table_no===n)?.ready);
 const phases={lobby:'Start future selection',select:'Open investment 1',round1:'Open investment 2',round2:'Open investment 3',round3:'Release Arthur’s outcomes'};
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div></div><section class="panel"><div class="stage">FACILITATOR · '+fesc(p.toUpperCase())+'</div><h2>Workshop control</h2><p>Session code: <strong>'+fesc(d.session.code)+'</strong> · '+d.roster.length+' joined</p><p id="xp-status" role="status">'+(p==='reveal'?'Teams can now review Arthur’s outcomes.':ready?'Ready to advance.':'Waiting for occupied tables.')+'</p><div class="xp-entry">'+Array.from({length:d.session.table_count},(_,i)=>{const n=i+1,m=t.find(x=>x.table_no===n),seats=d.roster.filter(x=>x.table_no===n);return '<article class="card"><h3>Table '+n+'</h3><p>'+seats.length+'/'+d.session.seats_per_table+' joined</p><p>'+(m?.ready?'Committed':seats.length?(p==='lobby'?'Ready to start':'Decision owner: Seat '+m?.owner):'Empty table')+'</p>'+(m?.futures?.length?'<p>'+m.futures.map(x=>fesc(fget(x).shift)).join(' · ')+'</p>':'')+'</article>';}).join('')+'</div><div class="actions">'+(phases[p]?'<button class="primary" data-action="xp-advance" '+(ready?'':'disabled')+'>'+phases[p]+'</button>':'')+'<button class="secondary" data-action="xp-refresh-live">Refresh</button><button class="secondary" data-action="xp-close-live">Close session</button><button class="secondary" data-action="xp-home">Home</button></div></section></div>';
};
async function xpCommit(raw){
 if(xpPending||!xpActive||!xpOwner()||xpTeam()?.ready)return;
 const t=xpTeam(),p=xpData.session.phase;
 let body={phase:p,revision:t.revision};
 if(p==='select'){if(f31.order.length!==3)return;body.futures=[...f31.order];}
 else if(p==='disruption'){if(!f39ReserveOptions().includes(raw))return;body.reserveChoice=raw;}
 else{const [i,h]=String(raw).split(':');body.choice=Number(i);body.horizon=h;const k=t.futures[xpPhaseRound(p)-1];if(!f33Possible(t.futures,{...t.picks,[k]:body.choice},{...t.horizons,[k]:h}))return;}
 xpPending=true;try{await xpCall('commit',{...xpConnection,...body});await xpRefresh();}catch(e){xpNotice(e.message)}finally{xpPending=false;}
}
async function xpAdvance(){if(xpPending||xpData?.role!=='host')return;xpPending=true;try{await xpCall('advance',{...xpConnection,phase:xpData.session.phase});await xpRefresh();}catch(e){xpNotice(e.message)}finally{xpPending=false;}}


/* 4.2 synchronized story: render the existing solo scenes, but never let local navigation advance the shared story. */
const XP_STORY=['campus','arthur','baseline0','baseline1','baseline2','baseline3','portfolio','disruption','outcome0','outcome1','outcome2','outcome3','outcome4','outcome5','reflection','legacy','horizons','complete'];
const XP_CUES={
 lobby:['Welcome the teams','Ask participants to join their assigned tables.','Introduce the campus'],
 campus:['One campus. Many services.','Where do people, information and responsibility cross organizational boundaries?','Meet Arthur'],
 arthur:['Meet Arthur','What would make this visit feel connected to Arthur and his wife?','Arrival'],
 baseline0:['Arrival','Who owns the front door?','Laboratory'],
 baseline1:['Laboratory','How does the next service know Arthur is ready?','Imaging'],
 baseline2:['Imaging','What must travel with Arthur across services?','Pre-check consult'],
 baseline3:['Pre-check consult','Who is accountable for readiness and the next step?','Choose three futures'],
 select:['Choose three futures','Agree on a shared vision before committing.','Open investment 1'],
 round1:['Investment 1','Discuss benefits, obligations and implementation horizons.','Open investment 2'],
 round2:['Investment 2','Consider the capacity already committed.','Open investment 3'],
 round3:['Investment 3','What are you protecting for opening day and beyond?','Review portfolios'],
 portfolio:['Your design portfolio','Distinguish operational readiness from protected future provisions.','Introduce the disruption'],
 disruption:['Arthur’s plan changes','Discuss one eligible reserve response or retain capacity. The decision owner commits for the table.','Reveal arrival'],
 outcome0:['Arrival','Which choices helped Arthur find his way?','Reveal diagnostics'],
 outcome1:['Diagnostics','What connected the diagnostic results to the next service?','Reveal specialist review'],
 outcome2:['Specialist review','What made expertise available or fragile?','Reveal capacity pressure'],
 outcome3:['Capacity pressure','What did physical design and operational coordination enable?','Reveal readiness'],
 outcome4:['Procedure readiness','Who owns the handoff and remaining prerequisites?','Reveal transition home'],
 outcome5:['Transition home','Does Arthur know what happens next?','Hear from Arthur'],
 reflection:['Arthur’s reflection','Which connection made the greatest difference?','Explore design legacy'],
 legacy:['ACHC tomorrow','What provisions should survive design development?','Look 10 and 20 years ahead'],
 horizons:['The future campus','Agree on one provision, dependency and assumption.','Complete workshop'],
 complete:['Workshop complete','Capture the team’s learning.','']
};
function xpStoryControls(){
 for(const b of app.querySelectorAll('button[data-action]')){
  if(b.dataset.action==='future-reserve'&&xpData?.session.phase==='disruption'){b.hidden=false;b.disabled=!!xpTeam()?.ready||!xpOwner()||xpPending;continue;}
  if(!['xp-home','xp-refresh-live'].includes(b.dataset.action))b.hidden=true;
 }
}
const xpWrap41=fwrap;
fwrap=function(html){
 if(xpActive&&/^outcome[0-5]$/.test(xpData?.session.phase||'')){
  const i=Number(xpData.session.phase.slice(-1));
  // Avoid revealing statuses of later moments, including aggregate values and reserve use.
  html=html.replace(/<div class="journey-track">[\s\S]*?<\/div>/,'<div class="journey-track">'+F32_MOMENTS.map((m,j)=>'<span class="journey-node '+(i===j?'active':'')+'"><strong>'+fesc(m[0])+'</strong><small>'+(j>i?'Not yet revealed':j===i?'Current moment':'Reviewed')+'</small></span>').join('')+'</div>').replace(/<div class="three-needs">[\s\S]*?<\/div>/,'').replace(/<p class="small"><b>Response reserve:[\s\S]*?<\/p>/,'');
 }
 xpWrap41(html);
 if(xpActive&&XP_STORY.includes(xpData?.session.phase))xpStoryControls();
};
function xpStoryParticipant(d){
 const p=d.session.phase,t=xpTeam(),cue=XP_CUES[p];
 if(!t)return;
 if(p==='campus'||p==='arthur'||/^baseline[0-3]$/.test(p)){
  state=fresh();state.screen=p==='campus'?'campus':p==='arthur'?'arthur':'baseline';state.baselineStep=p.startsWith('baseline')?Number(p.slice(-1)):0;
  if(p==='campus')campusScreen();else if(p==='arthur')arthurScreen();else baselineScreen();
  xpStoryControls();
  const top=app.querySelector('.topbar');if(top)top.innerHTML='<div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div><button class="secondary" data-action="xp-home">Home</button>';
  const panel=app.querySelector('.story-panel');if(panel)panel.insertAdjacentHTML('beforebegin','<div class="nav36"><strong>Table '+d.member.table_no+' · Seat '+d.member.seat_no+'</strong><span>Facilitator controls the journey</span><button class="secondary" data-action="xp-refresh-live">Refresh</button></div><p id="xp-status" role="status"></p>');
  return;
 }
 xpMakeState(t,'result');f31.locked=true;
 if(p==='portfolio'){futureActivation();return;}
 if(p==='disruption'){f31.stage='disruption';futureDisruption();return;}
 if(/^outcome[0-5]$/.test(p)){f31.moment=Number(p.slice(-1));futureResult();return;}
 if(p==='reflection'){futureFinale();return;}
 if(p==='legacy'){futureLegacy();return;}
 if(p==='horizons'||p==='complete'){f31.stage='legacy';futureHorizonClose();return;}
}
const xpRender41=xpRenderLobby;
xpRenderLobby=function(d){
 const p=d.session.phase,old=xpData;
 if(d.role==='participant'&&XP_STORY.includes(p)){
  xpData=d;const k=p+':'+xpTeam()?.revision+':'+xpTeam()?.owner;
  if(xpActive&&xpViewKey===k)return;
  xpActive=true;xpViewKey=k;xpStoryParticipant(d);return;
 }
 if(d.role!=='host'||p==='closed')return xpRender41(d);
 xpData=d;xpActive=false;xpViewKey='';
 const active=d.activeTables||[],teams=d.teams||[],decision=['select','round1','round2','round3'].includes(p),ready=active.length>0&&(!decision||active.every(n=>teams.find(t=>t.table_no===n)?.ready)),cue=XP_CUES[p]||['Workshop control','',''];
 const k=JSON.stringify([p,d.roster,teams]);if(k===xpHostKey)return;xpHostKey=k;
 app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div></div><section class="panel"><div class="stage">FACILITATOR · '+fesc(p.toUpperCase())+'</div><h2>'+fesc(cue[0])+'</h2><p>Session code: <strong>'+fesc(d.session.code)+'</strong> · '+d.roster.length+' joined</p><div class="reveal-insight"><strong>Discussion prompt</strong><span>'+fesc(cue[1])+'</span></div><p id="xp-status" role="status">'+(decision?teams.filter(t=>t.ready).length+' / '+active.length+' occupied tables committed':p==='complete'?'Workshop complete':ready?'Advance when discussion is complete.':'Waiting for participants.')+'</p><div class="xp-entry">'+Array.from({length:d.session.table_count},(_,i)=>{const n=i+1,t=teams.find(x=>x.table_no===n),count=d.roster.filter(x=>x.table_no===n).length;return '<article class="card"><h3>Table '+n+'</h3><p>'+count+'/'+d.session.seats_per_table+' joined</p><p>'+(decision?(t?.ready?'Committed':count?'Decision owner: Seat '+t?.owner:'Empty table'):count?'In session':'Empty table')+'</p></article>';}).join('')+'</div><div class="actions">'+(cue[2]?'<button class="primary" data-action="xp-advance" '+(ready?'':'disabled')+'>'+fesc(cue[2])+' →</button>':'')+'<button class="secondary" data-action="xp-refresh-live">Refresh</button><button class="secondary" data-action="xp-close-live">Close session</button><button class="secondary" data-action="xp-home">Home</button></div></section></div>';
};
let xpHostKey='';
const xpExit42=xpExit;
xpExit=function(){xpHostKey='';xpExit42();};


/* 4.3: facilitation and cross-table comparisons. Existing solo engine remains the source. */
let xpProjector=null,xpAckKey='',xpCommitDraft={},xpHost43Key='';
const xpPhase43=()=>xpData?.session.phase;
const xpDecision43=p=>['select','round1','round2','round3','disruption'].includes(p);
const xpStatusLabel=s=>s==='helped'?'Helped':s==='hurt'?'Needs attention':'Fragile';
function xpComparisons(d){
 const p=d.session.phase,limit=/^outcome[0-5]$/.test(p)?Number(p.slice(-1)):['reflection','legacy','horizons','complete'].includes(p)?5:-1;
 const teams=(d.teams||[]).filter(t=>t.futures.length===3&&Object.keys(t.picks).length===3);
 if(limit<0||!teams.length)return '';
 const data=teams.map(t=>({t,e:f34Evaluate(t.picks,t.horizons,t.reserve_choice||'hold')}));
 let html='<section class="panel xp-comparison"><div class="stage">COMPARE THE CONNECTIONS · NOT A LEADERBOARD</div><h2>Arthur today · different design choices</h2><div class="xp-table-scroll"><table><thead><tr><th>Journey moment</th>'+teams.map(t=>'<th>Table '+t.table_no+'</th>').join('')+'</tr></thead><tbody>'+F32_MOMENTS.slice(0,limit+1).map((m,i)=>'<tr><th>'+fesc(m[0])+'</th>'+data.map(({e})=>'<td><span class="xp-status '+e.moments[i].status+'">'+fesc(e.moments[i].condition)+'</span></td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 if(/^outcome/.test(p))html+='<div class="xp-entry">'+data.map(({t,e})=>{const m=e.moments[limit];return '<article class="card"><h3>Table '+t.table_no+' · '+fesc(m.condition)+'</h3>'+f37OutcomeArt(limit,m)+'<p>'+fesc(m.detail)+'</p><p><b>Design insight:</b> '+fesc(m.why)+'</p></article>';}).join('')+'</div>';
 if(limit===5&&['legacy','horizons','complete'].includes(p))html+=xpOpening46(teams);
 if(limit===5&&['reflection','legacy','horizons','complete'].includes(p))html+='<h3>ACHC tomorrow · protected provisions</h3><div class="xp-entry">'+data.map(({t,e})=>'<article class="card"><h3>Table '+t.table_no+'</h3><p>Remaining capacity (capital / change / operations): '+e.remaining.join(' / ')+'</p>'+f33Legacy(t.picks,t.horizons).filter(x=>x.horizon!=='deferred').map(x=>'<p><b>'+fesc(x.title)+' · '+f33Status(x.horizon)+'</b><br>'+fesc(x.detail)+'</p>').join('')+(e.reserve?'<p>Response reserve: '+fesc(e.reserve.label)+'</p>':'')+'</article>').join('')+'</div>';
 return html+'</section>';
}
function xpSharedScene(d){
 const p=d.session.phase,cue=XP_CUES[p]||['Workshop','',''];
 const scene={campus:'campus',arthur:'portrait',baseline0:'arrival',baseline1:'lab',baseline2:'imaging',baseline3:'consult',disruption:'disruption',reflection:'reflection',legacy:'campus',horizons:'futureHome',complete:'campus'}[p];
 let html='<section class="panel xp-projection"><div class="stage">ARTHUR · CARE WELL</div><h1>'+fesc(cue[0])+'</h1>';
 if(p==='lobby')html+='<h2>Join session '+fesc(d.session.code)+'</h2><p>'+d.roster.length+' participants joined</p>';
 if(scene)html+=f371Art(scene,'xp-projection-img');
 if(p==='arthur')html+='<p>Arthur, 72, needs laboratory work, imaging and a pre-check consultation before his planned outpatient procedure.</p><p><b>Clarity · Continuity · Confidence</b></p>';
 if(/^baseline[0-3]$/.test(p)){const stop=BASELINE_STOPS[Number(p.slice(-1))];html+='<h2>'+fesc(stop.question)+'</h2><blockquote>“'+fesc(stop.feel)+'”</blockquote><p>'+fesc(stop.issue)+'</p>';}
 if(p==='disruption')html+='<p>Arthur’s imaging is delayed. Additional diagnostic review and an independent specialist are needed. Urgent care demand rises at the same time.</p><p>Time lost at arrival and intake now matters. His procedural readiness must be reassessed.</p>';
 if(xpDecision43(p))html+='<p>'+d.teams.filter(t=>t.ready).length+' of '+d.activeTables.length+' tables committed.</p>';
 return html+'<div class="reveal-insight"><strong>Discuss together</strong><span>'+fesc(cue[1])+'</span></div></section>'+xpComparisons(d);
}
function xpUpdateProjector(d){
 if(!xpProjector||xpProjector.closed)return;
 try{xpProjector.document.body.innerHTML='<main class="shell">'+xpSharedScene(d)+'</main>';}catch{}
}
function xpOpenProjector(){
 if(xpData?.role!=='host')return;
 xpProjector=window.open('','cw4-presentation','popup,width=1280,height=800');
 if(!xpProjector){xpNotice('Allow pop-ups to open the presentation view.');return;}
 const doc=xpProjector.document;
 doc.open();doc.write('<!doctype html><html><head><meta charset="utf-8"><title>Arthur · Workshop presentation</title><base href="'+fesc(new URL('.',location.href).href)+'"><link rel="stylesheet" href="styles.css?v=4.6.0"></head><body></body></html>');doc.close();xpUpdateProjector(xpData);
}
async function xpReassign(t){
 const team=xpData?.teams.find(x=>x.table_no===t),el=document.getElementById('xp-owner-'+t);if(!team||!el||xpPending)return;
 xpPending=true;try{await xpCall('reassign',{...xpConnection,phase:xpPhase43(),revision:team.revision,table:t,seat:Number(el.value)});await xpRefresh();}catch(e){xpNotice(e.message)}finally{xpPending=false;}
}
async function xpAck(){
 const p=xpPhase43();if(!xpActive||!p||xpData?.role!=='participant')return;
 try{await xpCall('ack',{...xpConnection,phase:p});if(xpData?.session.phase===p){xpAckKey=xpData.session.id+':'+p;xpAckButton();}}catch(e){xpNotice(e.message);}
}
function xpAckButton(){
 const b=document.querySelector('#xp-ack43');if(!b)return;
 const done=xpAckKey===xpData.session.id+':'+xpPhase43()||xpData.roster.some(m=>m.seat_no===xpData.member.seat_no&&m.acknowledged_phase===xpPhase43());
 b.disabled=done;b.textContent=done?'Scene acknowledged ✓':'Ready for discussion';
}
function xpCapture(){
 const t=xpTeam(),p=xpPhase43();if(p!=='horizons'||!t)return '';
 const seats=xpData.roster.map(m=>m.seat_no).sort((a,b)=>a-b),owner=t.owner??seats[Math.min(3,seats.length-1)],saved=t.commitments||{};
 if(xpData.member.seat_no!==owner)return '<section class="panel"><h3>Team commitments</h3><p>Seat '+owner+' records the team’s agreement.</p>'+Object.entries(saved).map(([k,v])=>'<p><b>'+fesc(k)+':</b> '+fesc(v)+'</p>').join('')+'</section>';
 return '<section class="panel"><h3>Record your team commitments</h3><p>Use design workshop information only; do not enter patient or personal information.</p>'+[['provision','One design provision to protect'],['dependency','One operating dependency to resolve'],['assumption','One assumption to revisit']].map(([k,l])=>'<label class="xp-field">'+l+'<textarea maxlength="500" id="xp-c-'+k+'">'+fesc(xpCommitDraft[k]??saved[k]??'')+'</textarea></label>').join('')+'<button class="primary" data-action="xp-save-commitments">Save team commitments</button></section>';
}
async function xpSaveCommitments(){
 const t=xpTeam();if(!t||xpPending)return;
 const c=Object.fromEntries(['provision','dependency','assumption'].map(k=>[k,document.getElementById('xp-c-'+k)?.value||'']));
 xpCommitDraft=c;xpPending=true;try{await xpCall('commitments',{...xpConnection,phase:'horizons',revision:t.revision,commitments:c});xpCommitDraft={};await xpRefresh();xpNotice('Team commitments saved.');}catch(e){xpNotice(e.message)}finally{xpPending=false;}
}
const xpRender42=xpRenderLobby;
xpRenderLobby=function(d){
 const p=d.session.phase,prev=xpData;
 if(d.role==='host'&&p!=='closed'){
  xpData=d;xpActive=false;xpViewKey='';
  const teams=d.teams||[],active=[...new Set((d.roster||[]).map(m=>Number(m.table_no)).filter(n=>Number.isInteger(n)&&n>0))],decision=xpDecision43(p),ready=active.length>0&&(!decision||active.every(n=>teams.find(t=>Number(t.table_no)===n)?.ready)),cue=XP_CUES[p]||['Workshop control','',''];
  const key=JSON.stringify([d.session.id,p,active,ready,d.roster.map(m=>[m.table_no,m.seat_no,m.acknowledged_phase]),teams]);
  xpUpdateProjector(d);if(key===xpHost43Key)return;xpHost43Key=key;
  const saved=teams.filter(t=>Object.keys(t.commitments||{}).length===3).length;
  app.innerHTML='<div class="shell"><div class="topbar"><div class="brand">Arthur · Care Well 4XPlayer 4.9.3 Guided Workshop</div></div><section class="panel"><div class="stage">FACILITATOR · '+fesc(p.toUpperCase())+'</div><h2>'+fesc(cue[0])+'</h2><p>Session <strong>'+fesc(d.session.code)+'</strong> · '+d.roster.length+' joined</p><div class="reveal-insight"><strong>Discussion prompt</strong><span>'+fesc(cue[1])+'</span></div><p id="xp-status" role="status">'+(decision?teams.filter(t=>t.ready).length+' / '+active.length+' tables committed':d.roster.filter(m=>m.acknowledged_phase===p).length+' / '+d.roster.length+' participants acknowledged this scene')+'</p><div class="xp-entry">'+Array.from({length:d.session.table_count},(_,i)=>{const n=i+1,t=teams.find(x=>x.table_no===n),seats=d.roster.filter(x=>x.table_no===n);return '<article class="card"><h3>Table '+n+'</h3><p>'+seats.length+'/'+d.session.seats_per_table+' joined · '+seats.filter(m=>m.acknowledged_phase===p).length+' ready</p><p>'+(decision?(t?.ready?'Committed':seats.length?'Decision owner: Seat '+t?.owner:'Empty table'):p==='horizons'?(t?.ready?'Commitments saved':'Closeout owner: Seat '+t?.owner):seats.length?'In session':'Empty table')+'</p>'+((decision||p==='horizons')&&t&&!t.ready?'<label>Reassign owner<select id="xp-owner-'+n+'">'+seats.map(m=>'<option value="'+m.seat_no+'" '+(m.seat_no===t.owner?'selected':'')+'>Seat '+m.seat_no+'</option>').join('')+'</select></label><button class="secondary" data-action="xp-reassign" data-table="'+n+'">Reassign</button>':'')+'</article>';}).join('')+'</div><div class="actions">'+(cue[2]?'<button class="primary" data-action="xp-advance" '+(ready?'':'disabled')+'>'+fesc(cue[2])+' →</button>':'')+'<button class="secondary" data-action="xp-projector">Open presentation</button><button class="secondary" data-action="xp-refresh-live">Refresh</button><button class="secondary" data-action="xp-close-live">Close session</button><button class="secondary" data-action="xp-home">Home</button></div>'+(p==='horizons'||p==='complete'?'<p>'+saved+' / '+active.length+' tables recorded commitments.</p><div class="xp-entry">'+teams.map(t=>'<article class="card"><h3>Table '+t.table_no+' commitments</h3>'+Object.entries(t.commitments||{}).map(([k,v])=>'<p><b>'+fesc(k)+':</b> '+fesc(v)+'</p>').join('')+'</article>').join('')+'</div>':'')+'</section>'+xpComparisons(d)+'</div>';
  return;
 }
 if(p==='closed'){xpUpdateProjector(d);if(xpProjector&&!xpProjector.closed)xpProjector.document.body.textContent='Workshop closed.';}
 const before=xpViewKey;if(p==='horizons'&&prev?.session.phase===p){for(const k of ['provision','dependency','assumption']){const e=document.getElementById('xp-c-'+k);if(e)xpCommitDraft[k]=e.value;}}
 xpRender42(d);
 if(d.role==='participant'&&xpActive&&XP_STORY.includes(p)){
  if(before!==xpViewKey||!document.getElementById('xp-ack43')){
   const shell=app.querySelector('.shell');if(shell){shell.insertAdjacentHTML('beforeend','<div class="actions"><button id="xp-ack43" class="secondary" data-action="xp-ack">Ready for discussion</button></div>'+xpCapture());}
  }
  xpAckButton();
 }
};
const xpExit43=xpExit;
xpExit=function(){xpHost43Key='';xpAckKey='';xpCommitDraft={};if(xpProjector&&!xpProjector.closed)xpProjector.close();xpProjector=null;xpExit43();};


/* 4.4 operational layer: no changes to solo catalogue, costs or outcomes. */
const XP_PHASES44=['lobby','campus','arthur','baseline0','baseline1','baseline2','baseline3','select','round1','round2','round3','portfolio','disruption','outcome0','outcome1','outcome2','outcome3','outcome4','outcome5','reflection','legacy','horizons','complete','closed'];
let xpPoll44=0,xpApplied44=0,xpProjectKey44='',xpNet44='Connecting',xpRefresh44Busy=false,xpRefresh44Queued=false;
const xpMissing44=d=>(d.activeTables||[]).filter(n=>!['provision','dependency','assumption'].every(k=>String(d.teams.find(t=>t.table_no===n)?.commitments?.[k]||'').trim()));
function xpProgress44(d){
 const idx=XP_PHASES44.indexOf(d.session.phase),pct=Math.max(0,Math.min(100,Math.round(idx/22*100)));
 return '<div class="xp-progress44"><span>Workshop progress · '+pct+'%</span><progress max="100" value="'+pct+'"></progress><span id="xp-network44" role="status">'+fesc(xpNet44)+'</span></div>';
}
function xpConnection44(m){if(!m.last_poll_at)return 'Connecting';return Date.now()-Date.parse(m.last_poll_at)<18000?'Connected':'Not recently seen';}
function xpRefreshNetwork44(){const el=document.getElementById('xp-network44');if(el)el.textContent=xpNet44;}
async function xpRefresh44(start=false){
 if(!xpConnection)return;
 if(start){clearInterval(xpTimer);xpTimer=setInterval(()=>xpRefresh44(),3000);}
 if(xpRefresh44Busy){xpRefresh44Queued=true;if(start&&!xpTimer)xpTimer=setInterval(()=>xpRefresh44(),3000);return;}
 xpRefresh44Busy=true;const gen=xpGeneration,id=++xpPoll44;
 try{
 const d=await xpCall('status',xpConnection);
 if(gen!==xpGeneration||id<xpApplied44)return;
 if(xpData?.session.id===d.session.id&&Number(d.session.phase_revision||0)<Number(xpData.session.phase_revision||0))return;
 xpApplied44=id;xpNet44='Connected';xpRenderLobby(d);xpRefreshNetwork44();
 if(start&&!xpTimer)xpTimer=setInterval(()=>xpRefresh44(),3000);
 if(d.session.phase==='closed'){clearInterval(xpTimer);xpTimer=null;}
 }catch(e){if(gen===xpGeneration){xpNet44='Connection interrupted · retrying';xpRefreshNetwork44();xpNotice(e.message);if(start&&!xpTimer)xpTimer=setInterval(()=>xpRefresh44(),3000);}}
 finally{xpRefresh44Busy=false;if(xpRefresh44Queued){xpRefresh44Queued=false;if(xpConnection)xpRefresh44();}}
}
xpRefresh=xpRefresh44;
const xpCall43=xpCall;
xpCall=async function(action,body={}){
 const r=await xpCall43(action,body);
 // Invalidate any status response begun before a completed mutation.
 if(!['status','create','join'].includes(action))xpApplied44=++xpPoll44;
 return r;
};
const xpAdvance43=xpAdvance;
xpAdvance=async function(){
 if(xpData?.session.phase==='horizons'&&xpMissing44(xpData).length){xpNotice('Outstanding commitments. Reassign or explicitly complete without them.');return;}
 return xpAdvance43();
};
async function xpFinishIncomplete44(){
 if(xpPending||xpData?.session.phase!=='horizons')return;
 const reason=document.getElementById('xp-incomplete-reason')?.value.trim();
 if(!reason){xpNotice('Enter a reason before completing without all commitments.');return;}
 xpPending=true;try{await xpCall('advance',{...xpConnection,phase:'horizons',allowIncomplete:true,reason});await xpRefresh();}catch(e){xpNotice(e.message)}finally{xpPending=false;}
}
async function xpReopen44(){if(xpPending||xpData?.session.phase!=='complete')return;xpPending=true;try{await xpCall('reopen',{...xpConnection,phase:'complete'});await xpRefresh();}catch(e){xpNotice(e.message)}finally{xpPending=false;}}
xpCloseLive=async function(){if(!xpConnection||xpBusy)return;const p=xpData?.session.phase,unfinished=!['lobby','complete','closed'].includes(p);if(!window.confirm(unfinished?'Abort this unfinished workshop? Existing records will be retained.':'Close this session? Participants will no longer be able to join or submit.'))return;xpBusy=true;try{await xpCall('close',{...xpConnection,confirmAbort:unfinished});await xpRefresh();}catch(e){xpNotice(e.message)}finally{xpBusy=false;}};
function xpReport44(d){
 const teams=(d.teams||[]).filter(t=>t.futures.length===3&&Object.keys(t.picks).length===3);
 const counts={};for(const t of teams)for(const id of t.futures)counts[id]=(counts[id]||0)+1;
 const ordered=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
 const lines=['ACHC DIGITAL VISIONING WORKSHOP','Arthur Care Well · Workshop findings','Strategic engine: 3.9.2-balance','Session: '+d.session.code,'Created: '+(d.session.created_at||'Not recorded'),'Completed: '+(d.session.completed_at||'Not completed'),'Phase: '+d.session.phase,'Participants joined: '+d.roster.length,'Configured tables: '+d.session.table_count+' · Seats per table: '+d.session.seats_per_table,'Complete portfolios: '+teams.length,'Commitments outstanding: '+(xpMissing44(d).join(', ')||'None'),'Incomplete closeout reason: '+(d.session.closeout_note||'None'),'','WORKSHOP HYPOTHESES — not approved design requirements or clinical predictions.','','COLLECTIVE STRATEGIC PRIORITIES',...ordered.map(([id,n])=>fget(id).shift+' — '+n+' of '+teams.length+' tables'),''];
 for(const t of teams){const e=f34Evaluate(t.picks,t.horizons,t.reserve_choice||'hold');lines.push('TABLE '+t.table_no,'Investments:',...t.futures.map(id=>fget(id).choices[t.picks[id]].title+' — '+f33Status(t.horizons[id])),'Capacity remaining (capital / change / operations): '+e.remaining.join(' / '),'Response reserve choice: '+(F39_RESERVE[t.reserve_choice]||'Not recorded'),'Response reserve applied: '+(e.reserve?.label||'Not used'),'Patient journey:',...e.moments.map((m,i)=>F32_MOMENTS[i][0]+' — '+m.condition+' | '+m.detail+' | Design insight: '+m.why),'ACHC at opening:',...xpOpeningRows46(t).map(x=>x.title+' | Physical: '+x.physical+' | Operations: '+x.operations+' | Engineering: '+x.engineering+' | Validate: '+x.validate),'Design translation — questions for planning, not requirements:',...f48DesignRows(t).map(q=>q.moment+' | Physical: '+q.physical+' | Operating dependency: '+q.dependency+' | Future provision: '+q.future),'Protected provisions and dependencies:',...f33Legacy(t.picks,t.horizons).filter(x=>x.horizon!=='deferred').map(x=>x.title+' — '+f33Status(x.horizon)+' | '+x.detail),'Team commitments:',...['provision','dependency','assumption'].map(k=>k+': '+(t.commitments?.[k]||'Not submitted')),'');}
 if(typeof f493EvidenceRows==='function'&&d.session.capture_version==='4.9.3'){lines.push('','DISCUSSION EVIDENCE',...f493EvidenceRows(d).slice(1).map(r=>r.slice(1).join(' | ')),'');}lines.push('FOLLOW-UP','Validate these workshop hypotheses against clinical, operational, technical and design requirements before adoption.');
 return lines.join('\n');
}
function xpDownload44(kind){
 const d=xpData;if(d?.role!=='host'||!['complete','horizons'].includes(d.session.phase))return;
 const data=kind==='json'?JSON.stringify({version:'4.9.3-facilitated',discussion:d.discussion||null,engineVersion:'3.9.2-balance',session:{code:d.session.code,created_at:d.session.created_at,completed_at:d.session.completed_at,phase:d.session.phase,closeout_note:d.session.closeout_note,table_count:d.session.table_count,seats_per_table:d.session.seats_per_table},participant_count:d.roster.length,teams:d.teams.map(t=>({table:t.table_no,futures:t.futures,picks:t.picks,horizons:t.horizons,reserveChoice:t.reserve_choice||null,commitments:t.commitments,discussionNotes:t.discussion_notes||{},opening:Object.keys(t.picks).length===3?xpOpeningRows46(t):null,evaluation:Object.keys(t.picks).length===3?f34Evaluate(t.picks,t.horizons,t.reserve_choice||'hold'):null,legacy:Object.keys(t.picks).length===3?f33Legacy(t.picks,t.horizons):null,designTranslation:Object.keys(t.picks).length===3?f48DesignRows(t):null}))},null,2):xpReport44(d);
 const url=URL.createObjectURL(new Blob([data],{type:kind==='json'?'application/json':'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='ACHC-workshop-'+d.session.code+'.'+(kind==='json'?'json':'txt');a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const xpScene43=xpSharedScene;
xpSharedScene=function(d){
 if(/^outcome[0-5]$/.test(d.session.phase)){
 const i=Number(d.session.phase.slice(-1)),cue=XP_CUES[d.session.phase],teams=d.teams.filter(t=>Object.keys(t.picks).length===3);
 return '<section class="panel xp-projection xp-focus44"><div class="stage">ARTHUR TODAY · '+(i+1)+' OF 6</div><h1>'+fesc(cue[0])+'</h1><div class="xp-project-grid44">'+teams.map(t=>{const m=f34Evaluate(t.picks,t.horizons,t.reserve_choice||'hold').moments[i];return '<article class="card"><h2>Table '+t.table_no+'</h2><span class="xp-status '+m.status+'">'+fesc(m.condition)+'</span>'+f37OutcomeArt(i,m)+'<p>'+fesc(m.detail)+'</p></article>';}).join('')+'</div><div class="reveal-insight"><strong>Discuss together</strong><span>'+fesc(cue[1])+'</span></div>'+f48SharedPanel(i)+'</section>';
 }
 return xpScene43(d);
};
xpUpdateProjector=function(d){
 if(!xpProjector||xpProjector.closed)return;
 const key=JSON.stringify([d.session.id,d.session.phase,d.roster.length,d.teams.map(t=>[t.table_no,t.revision,t.ready])]);
 if(key===xpProjectKey44)return;
 try{xpProjector.document.body.innerHTML='<main class="shell">'+xpSharedScene(d)+'</main>';xpProjectKey44=key;}catch{}
};
const xpOpen43=xpOpenProjector;xpOpenProjector=function(){xpProjectKey44='';xpOpen43();};
const xpRender43=xpRenderLobby;
xpRenderLobby=function(d){
 const phase=d.session.phase,prev=xpData;
 const selections={};let reason='';
 if(d.role==='host'&&prev?.session.id===d.session.id&&prev?.session.phase===phase){for(const t of d.teams){const e=document.getElementById('xp-owner-'+t.table_no);if(e)selections[t.table_no]=e.value;}reason=document.getElementById('xp-incomplete-reason')?.value||'';}
 xpRender43(d);
 if(d.role==='host'&&/^outcome[0-5]$/.test(phase)){const panel=app.querySelector('.panel');if(panel&&!panel.querySelector('.f48-project'))panel.insertAdjacentHTML('beforeend',f48SharedPanel(Number(phase.slice(-1))));}
 if(d.role==='host'&&phase!=='closed'){
 const shell=app.querySelector('.shell'),panel=app.querySelector('.panel');
 if(shell&&!document.getElementById('xp-network44'))shell.insertAdjacentHTML('afterbegin',xpProgress44(d));
 if(panel&&!document.getElementById('xp-roster44')){
 panel.insertAdjacentHTML('beforeend','<div id="xp-roster44"></div>');
 if(['horizons','complete'].includes(phase)){
 const missing=xpMissing44(d);panel.insertAdjacentHTML('beforeend','<section class="xp-close44" id="xp-close44"><h3>Workshop closeout and report</h3><p>'+(missing.length?'Outstanding tables: '+missing.join(', '):'All occupied tables recorded commitments.')+'</p>'+(phase==='horizons'&&missing.length?'<label class="xp-field">Reason for completing with outstanding commitments<textarea id="xp-incomplete-reason" maxlength="250">'+fesc(reason)+'</textarea></label><button class="secondary" data-action="xp-finish-incomplete">Complete without outstanding commitments</button>':'')+(phase==='complete'?'<button class="secondary" data-action="xp-reopen">Reopen commitment capture</button>':'')+'<div class="actions"><button class="primary" data-action="xp-report">Download workshop report</button><button class="secondary" data-action="xp-json">Download structured data</button></div></section>');
 }
 }
 const roster=document.getElementById('xp-roster44');if(roster)roster.innerHTML='<details><summary>Participant connection status</summary>'+d.roster.map(m=>'<p>Table '+m.table_no+' · Seat '+m.seat_no+' — '+xpConnection44(m)+'</p>').join('')+'</details>';
 for(const [t,v] of Object.entries(selections)){const e=document.getElementById('xp-owner-'+t);if(e&&Array.from(e.options).some(o=>o.value===v))e.value=v;}
 const advance=app.querySelector('[data-action="xp-advance"]');if(advance&&phase==='horizons'&&xpMissing44(d).length)advance.disabled=true;
 }else if(d.role==='participant'&&xpActive){const shell=app.querySelector('.shell');if(shell&&!document.getElementById('xp-network44'))shell.insertAdjacentHTML('afterbegin',xpProgress44(d));}
 xpRefreshNetwork44();
};
const xpExit44=xpExit;
xpExit=function(){xpProjectKey44='';xpNet44='Connecting';xpRefresh44Queued=false;xpExit44();};


/* 4.5 pilot polish: recover same-browser seats, retain reports after closure, keep refresh controls stable. */
const xpLoad44=xpLoad;
xpLoad=function(){try{const saved=xpLoad44();if(saved)return saved;const v=JSON.parse(localStorage.getItem('cw4-last-lobby')||'null');return v&&v.code&&v.token?v:null;}catch{return null;}};
const xpConnect44=xpConnect;
xpConnect=async function(mode){await xpConnect44(mode);try{const v=xpLoad44();if(v)localStorage.setItem('cw4-last-lobby',JSON.stringify(v));}catch{}};
const xpResume44=xpResumeLive;
xpResumeLive=async function(){xpConnection=xpLoad();if(!xpConnection)return;try{sessionStorage.setItem('cw4-lobby',JSON.stringify(xpConnection));}catch{}await xpRefresh(true);};
const xpDownload45base=xpDownload44;
xpDownload44=function(kind){
 const d=xpData;if(d?.role==='host'&&d.session.phase==='closed'&&d.session.completed_at){
 const snapshot={...d,session:{...d.session,phase:'complete'}};
 xpData=snapshot;try{xpDownload45base(kind);}finally{xpData=d;}return;
 }return xpDownload45base(kind);
};
const xpRender44=xpRenderLobby;
xpRenderLobby=function(d){
 const prev=xpData,oldRoster=document.getElementById('xp-roster44')?.querySelector('details'),wasOpen=!!oldRoster?.open;
 const samePhase=prev?.session.id===d.session.id&&prev?.session.phase===d.session.phase;
 const oldScroll=typeof window.scrollY==='number'?window.scrollY:0;
 xpRender44(d);
 if(d.role==='host'&&d.session.phase==='closed'&&d.session.completed_at){
 const panel=app.querySelector('.panel');if(panel&&!document.getElementById('xp-closed-export45'))panel.insertAdjacentHTML('beforeend','<div id="xp-closed-export45" class="actions"><button class="primary" data-action="xp-report">Download workshop report</button><button class="secondary" data-action="xp-json">Download structured data</button></div>');
 }
 if(wasOpen){const details=document.getElementById('xp-roster44')?.querySelector('details');if(details)details.open=true;}
 if(d.role==='host'&&samePhase&&typeof window.scrollTo==='function')window.scrollTo(0,oldScroll);
 if(d.role==='participant'&&d.session.phase==='lobby'&&xpLoad()){
 const panel=app.querySelector('.panel');if(panel&&!document.getElementById('xp-lobby45'))panel.insertAdjacentHTML('beforeend','<p id="xp-lobby45" class="small">Your seat is saved in this browser. Return using Resume lobby if you reload or close this tab.</p>');
 }
};

/* 3.8 strategic clarity. No changes to investment costs or outcome rules. */
const F38_CLUES={
 access:['Arrival, registration and partner intake','Intelligent Work · Distributed Care','Capital and Change'],
 connected:['Diagnostics, linked appointments and readiness','Operations · Intelligent Work','Change and Operations'],
 distributed:['Specialist review and follow-up','Connected Care · Operations','Change and Operations'],
 intelligent:['Task ownership, handoffs and mobile teams','Connected Care · Adaptability','Change and Operations'],
 operations:['Capacity coordination and escalation','Connected Care · Adaptability','Change and Operations'],
 adapt:['Compatible clinical space and conversion','Operations · Intelligent Work','Capital and Change']
};
function f38Completions(order,p={},h={}){
 const id=order.find(k=>p[k]===undefined);
 if(!id)return [f33Spend(p,h)];
 return [0,1,2].flatMap(i=>f33Modes(id,i).flatMap(mode=>f38Completions(order,{...p,[id]:i},{...h,[id]:mode})));
}
function f38Limit(order,p,h){
 const rows=f38Completions(order,p,h);
 const labels=['Capital','Change','Operations'];
 const direct=f33Spend(p,h).map((v,j)=>v>F31_BUDGET[j]?labels[j]:null).filter(Boolean);
 if(direct.length)return 'This direction exceeds your remaining '+direct.join(' and ')+' capacity.';
 const unavoidable=labels.filter((k,j)=>rows.every(t=>t[j]>F31_BUDGET[j]));
 if(unavoidable.length)return 'This direction leaves insufficient '+unavoidable.join(' and ')+' capacity to complete the portfolio.';
 const nearest=rows.map(t=>t.map((v,j)=>Math.max(0,v-F31_BUDGET[j]))).sort((a,b)=>a.reduce((x,y)=>x+y,0)-b.reduce((x,y)=>x+y,0))[0];
 return nearest?'No remaining combination fits all three budgets. Closest completion exceeds '+nearest.map((v,j)=>v?labels[j]+' by '+v:null).filter(Boolean).join(' and ')+'.':'No feasible completion remains.';
}
function f38PortfolioHint(){
 if(f31.order.length!==3)return '<p class="small">Choose three to preview the combined implementation envelope.</p>';
 const rows=f38Completions(f31.order).filter(t=>t.every((v,j)=>v<=F31_BUDGET[j]));
 if(!rows.length)return '<p class="small">No feasible portfolio: revise the selected futures.</p>';
 const labels=['Capital','Change','Operations'];
 const avg=labels.map((k,j)=>rows.reduce((a,t)=>a+t[j]/F31_BUDGET[j],0)/rows.length);
 const high=Math.max(...avg),low=Math.min(...avg);
 const pressure=high-low<.08?'Balanced resource pressure':labels[avg.indexOf(high)]+'-intensive portfolio';
 const flexibility=rows.length<=30?'Tight':rows.length<=60?'Moderate':'Broad';
 return '<div class="reveal-insight f38-envelope"><strong>'+pressure+' · '+flexibility+' choice envelope</strong><span>'+rows.length+' feasible combinations of directions and horizons. '+labels.map((k,j)=>k+' '+Math.min(...rows.map(t=>t[j]))+'–'+Math.max(...rows.map(t=>t[j]))+' / '+F31_BUDGET[j]).join(' · ')+'. Ranges are independent, not a single portfolio. No outcome is predicted.</span></div>';
}
function f38Replay(){
 if(xpActive||f31?.stage!=='horizonClose')return;
 navOrigin=null;
 f391SaveNotes();const previous=f391Record();f391Archive(previous);
 f31={stage:'select',order:[],picks:{},horizons:{},preview:{},index:0,sessionId:newId(),mode:'solo',moment:0,locked:false,previous,replayOf:previous.sessionId};
 futureSelect();
}

/* 3.9 — explicit response reserve and design translation. */
const F39_RESERVE={navigation:'Help Arthur navigate',capacity:'Coordinate competing capacity',handoff:'Confirm the receiving handoff',hold:'Retain capacity for future pressures'};
function f39ReserveOptions(){
 if(!f31)return ['hold'];
 return ['hold',...['navigation','capacity','handoff'].filter(k=>f34Evaluate(f31.picks,f31.horizons,k).reserve)];
}
function f39SelectReserve(k){if(f31?.stage!=='disruption'||f31.reserveLocked||!f39ReserveOptions().includes(k))return;f31.reserveChoice=k;futureDisruption();}
function f39ReservePanel(){
 const options=f39ReserveOptions();
 if(options.length===1&&!f31.reserveLocked)f31.reserveChoice='hold';
 return '<div class="card f39-reserve"><h3>Campus response reserve</h3><p>'+ (options.length===1?'No eligible additional manual intervention; ordinary safe care remains.':'Choose one response for 1 Change + 1 Operations, or retain the capacity. No new room, specialist or clinical clearance is created.')+'</p><div class="actions">'+options.map(k=>'<button class="'+(f31.reserveChoice===k?'primary':'secondary')+'" data-action="future-reserve" data-option="'+k+'" aria-pressed="'+(f31.reserveChoice===k)+'" '+(f31.reserveLocked?'disabled':'')+'>'+fesc(F39_RESERVE[k])+'</button>').join('')+'</div>'+(f31.reserveLocked?'<p class="small">Response locked for review.</p>':'')+'</div>';
}
function f39OpeningBrief(){
 return '<h3>ACHC at opening · design and operating implications</h3><div class="cards">'+f31.order.map(id=>{const c=fget(id).choices[f31.picks[id]],now=f31.horizons[id]==='now';return '<article class="card"><div class="stage">'+f33Status(f31.horizons[id])+'</div><h3>'+fesc(c.title)+'</h3><p><b>Protect physically:</b> '+fesc(now?c.arch:F33_PROVISIONS[id][f31.picks[id]])+'</p><p><b>Operating model:</b> '+fesc(now?c.plan:'Baseline operations; future workflow not activated.')+'</p><p><b>Engineering:</b> '+fesc(now?c.eng:'Validate the specific reserved pathways and capacity; do not assume full fit-out.')+'</p><p><b>Validate:</b> '+fesc(F34_DEP_NOTES[id])+'</p></article>';}).join('')+'</div><p class="small">Workshop hypotheses, not approved functional-program requirements.</p>';
}

/* 3.9.1 — local pilot records. No remote collection or change to gameplay. */
const F391_KEY='arthur-care-well-xp-balance-pilot-392';
let f391Memory=[];
function f391Records(){
 try{const v=JSON.parse(localStorage.getItem(F391_KEY)||'[]');return Array.isArray(v)?v:f391Memory;}catch{return f391Memory;}
}
function f391Archive(record){
 if(!record)return;
 const rows=f391Records().filter(x=>x.sessionId!==record.sessionId);
 rows.push(record);f391Memory=rows;
 try{localStorage.setItem(F391_KEY,JSON.stringify(rows));}catch{}
}
function f391Record(){
 const e=f34Evaluate(f31.picks,f31.horizons,f31.reserveChoice);
 return {version:'3.9.2-balance',sessionId:f31.sessionId,replayOf:f31.replayOf||null,completedAt:f31.completedAt||null,
 futures:f31.order.map((id,j)=>({order:j+1,id,future:fget(id).shift,direction:fget(id).choices[f31.picks[id]].title,horizon:f31.horizons[id]})),
 budget:{capital:F31_BUDGET[0],change:F31_BUDGET[1],operations:F31_BUDGET[2]},
 remaining:{capital:e.remaining[0],change:e.remaining[1],operations:e.remaining[2]},
 reserveChoice:f31.reserveChoice||'hold',reserveApplied:e.reserve?.label||null,
 outcomes:e.moments.map((m,j)=>({moment:F32_MOMENTS[j][0],condition:m.condition})),
 commitments:{protect:f31.pilotNotes?.protect||'',dependency:f31.pilotNotes?.dependency||'',assumption:f31.pilotNotes?.assumption||''},
 feedback:f31.pilotNotes?.feedback||''};
}
function f391Previous(){
 const p=f31.previous;if(!p||!Array.isArray(p.futures))return '';
 return '<div class="reveal-insight f391-previous"><strong>Previous portfolio</strong><span>'+p.futures.map(x=>fesc(x.future)+' · '+fesc(f33Status(x.horizon))).join(' | ')+'. Try a different combination or opening/future balance.</span></div>';
}
function f391Comparison(){
 const p=f31.previous;if(!p||!Array.isArray(p.outcomes))return '';
 const now=f391Record();return '<details><summary>Compare with previous playthrough</summary><p><b>Previous:</b> '+p.futures.map(x=>fesc(x.future)+' — '+fesc(x.direction)+' ('+fesc(f33Status(x.horizon))+')').join(' · ')+'</p><p><b>Current:</b> '+now.futures.map(x=>fesc(x.future)+' — '+fesc(x.direction)+' ('+fesc(f33Status(x.horizon))+')').join(' · ')+'</p><p><b>Reserve:</b> '+fesc(F39_RESERVE[p.reserveChoice]||p.reserveChoice)+' → '+fesc(F39_RESERVE[now.reserveChoice]||now.reserveChoice)+'</p>'+now.outcomes.map((m,j)=>'<p><b>'+fesc(m.moment)+':</b> '+fesc(p.outcomes[j]?.condition||'—')+' → '+fesc(m.condition)+'</p>').join('')+'</details>';
}
function f391PilotPanel(){
 const n=f31.pilotNotes||{};
 return '<section class="card f391-pilot"><h3>Facilitator record</h3><p>Choices and outcomes are recorded on this device only. Export JSON to retain the record. Do not enter participant names or patient information.</p>'+f391Comparison()+['protect','dependency','assumption','feedback'].map((k,j)=>'<label for="pilot-'+k+'">'+['Design provision to protect','Operating dependency to resolve','Assumption to revisit','Optional observations / feedback'][j]+'</label><textarea id="pilot-'+k+'" rows="2" maxlength="2000">'+fesc(n[k]||'')+'</textarea>').join('')+'<div class="actions"><button class="secondary" data-action="pilot-save">Save notes locally</button><button class="secondary" data-action="pilot-export">Export pilot records (JSON)</button></div><p id="pilot-status" role="status" class="small"></p></section>';
}
function f391SaveNotes(){
 if(f31?.stage!=='horizonClose')return;
 const notes={};for(const k of ['protect','dependency','assumption','feedback']){const el=document.getElementById('pilot-'+k);notes[k]=el&&typeof el.value==='string'?el.value.slice(0,2000):f31.pilotNotes?.[k]||'';}
 f31.pilotNotes=notes;fsave();f391Archive(f391Record());const status=document.getElementById('pilot-status');if(status)status.textContent='Notes captured. Export to retain a copy.';
}
function f391Export(){
 if(f31?.stage!=='horizonClose')return;f391SaveNotes();
 const blob=new Blob([JSON.stringify({schema:'care-well-pilot-1',records:f391Records()},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='arthur-care-well-pilot-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

/* 4.6 synchronized strategic parity. */
function xpOpeningRows46(t){
 return t.futures.map(id=>{const c=fget(id).choices[t.picks[id]],now=t.horizons[id]==='now';return {title:c.title,horizon:t.horizons[id],physical:now?c.arch:F33_PROVISIONS[id][t.picks[id]],operations:now?c.plan:'Baseline operations; future workflow not activated.',engineering:now?c.eng:'Validate the specific reserved pathways and capacity; do not assume full fit-out.',validate:F34_DEP_NOTES[id]};});
}
function xpOpening46(teams){
 return '<h3>ACHC at opening · design and operating implications</h3><div class="xp-entry">'+teams.map(t=>'<article class="card"><h3>Table '+t.table_no+'</h3>'+xpOpeningRows46(t).map(x=>'<details><summary>'+fesc(x.title)+' · '+fesc(f33Status(x.horizon))+'</summary><p><b>Physical:</b> '+fesc(x.physical)+'</p><p><b>Operations:</b> '+fesc(x.operations)+'</p><p><b>Engineering:</b> '+fesc(x.engineering)+'</p><p><b>Validate:</b> '+fesc(x.validate)+'</p></details>').join('')+'</article>').join('')+'</div>';
}


/* 4.6 mobile entry: public session-code link and locally generated QR (version 5-L). */
function xpJoinURL46(code){
 const u=new URL('.',location.href);u.searchParams.set('join',code);return u.href;
}
function xpQR46(value){
 const bytes=[...new TextEncoder().encode(value)];if(bytes.length>106)return '';
 const bits=[],put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
 put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));put(0,Math.min(4,864-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));for(let i=0;data.length<108;i++)data.push(i%2?17:236);
 const mul=(a,b)=>{let z=0;while(b){if(b&1)z^=a;b>>=1;a<<=1;if(a&256)a^=285}return z};
 let g=[1],root=1;for(let i=0;i<26;i++){const h=Array(g.length+1).fill(0);g.forEach((v,j)=>{h[j]^=v;h[j+1]^=mul(v,root)});g=h;root=mul(root,2)}
 const work=[...data,...Array(26).fill(0)];for(let i=0;i<108;i++){const k=work[i];g.forEach((v,j)=>work[i+j]^=mul(v,k))}
 const stream=[...data,...work.slice(108)].flatMap(v=>Array.from({length:8},(_,i)=>(v>>(7-i))&1));
 const n=37,m=Array.from({length:n},()=>Array(n).fill(null)),set=(x,y,v)=>{if(x>=0&&x<n&&y>=0&&y<n)m[y][x]=v};
 for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2&&d!==4?1:0)}
 for(let i=8;i<n-8;i++){set(i,6,1-i%2);set(6,i,1-i%2)}
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(30+x,30+y,Math.max(Math.abs(x),Math.abs(y))===1?0:1);
 const fmt=0x77c4,b=i=>(fmt>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,b(i));set(8,7,b(6));set(8,8,b(7));set(7,8,b(8));for(let i=9;i<15;i++)set(14-i,8,b(i));
 for(let i=0;i<8;i++)set(n-1-i,8,b(i));for(let i=8;i<15;i++)set(8,n-15+i,b(i));set(8,n-8,1);
 let k=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let i=0;i<n;i++){const y=((right+1)&2)===0?n-1-i:i;for(let j=0;j<2;j++){const x=right-j;if(m[y][x]===null)m[y][x]=(stream[k++]||0)^((x+y)%2===0?1:0)}}}
 let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y][x])d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 return '<svg class="xp-qr46" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" role="img" aria-label="Scan to join workshop" shape-rendering="crispEdges"><rect width="45" height="45" fill="white"/><path d="'+d+'" fill="#000"/></svg>';
}
function xpJoinPanel46(code){
 const url=xpJoinURL46(code);
 return '<section class="xp-join46"><div>'+xpQR46(url)+'</div><div><h3>Scan to join your design team</h3><p>Open your phone camera, scan, then choose your assigned table.</p><p><strong>Session code: '+fesc(code)+'</strong></p><a href="'+fesc(url)+'">Open participant join page</a></div></section>';
}
const xpMobileScene46=xpSharedScene;
xpSharedScene=function(d){const html=xpMobileScene46(d);return d.session.phase==='lobby'?html.replace('</section>',xpJoinPanel46(d.session.code)+'</section>'):html};
const xpMobileRender46=xpRenderLobby;
xpRenderLobby=function(d){
 xpMobileRender46(d);
 if(d.role==='host'&&d.session.phase==='lobby'&&!app.querySelector('.xp-join46'))app.querySelector('.panel')?.insertAdjacentHTML('beforeend',xpJoinPanel46(d.session.code));
 document.documentElement.classList.toggle('xp-phone46',d.role==='participant');
};
const xpMobileExit46=xpExit;
xpExit=function(){document.documentElement.classList.remove('xp-phone46');xpMobileExit46();};
function xpJoinFromURL46(){
 const u=new URL(location.href),code=(u.searchParams.get('join')||'').toUpperCase();
 if(!/^[0-9A-F]{12}$/.test(code))return;
 xpScreen('join');const el=document.getElementById('xp-code');if(el)el.value=code;
 document.documentElement.classList.add('xp-phone46');
}

/* 4.6: place live commitment outside the selection panel and card stack.
   Run on every render (including local toggles) after existing owner checks. */
const xpDecisionWrap46=fwrap;
fwrap=function(html){
 xpDecisionWrap46(html);
 if(!xpActive||xpData?.session.phase!=='select')return;
 const panel=app.querySelector('.f38-select'),button=panel?.querySelector('button[data-action="future-confirm"]');
 if(!button)return;
 const old=button.parentElement;
 const bar=document.createElement('section');
 bar.className='xp-decision46';
 bar.setAttribute('aria-label','Team futures commitment');
 bar.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px;margin:8px 0 12px;background:#fff;border:1px solid #bcd3c6;border-radius:12px;position:relative;z-index:20;isolation:isolate;';
 const count=document.createElement('span');
 count.textContent=f31.order.length+'/3 futures selected';
 count.style.cssText='flex:1 1 140px;font-weight:700;';
 button.style.cssText='flex:1 1 190px;min-height:44px;max-width:100%;white-space:normal;transform:none;';
 bar.append(count,button);
 panel.before(bar);
 if(old&&!old.children.length)old.remove();
};

/* A3: same-browser re-entry must recover the existing seat, not allocate another.
   Match the exact workshop and participant role; never reuse host credentials for a join.
   Cross-device/private-browser identity is intentionally not inferred. */
function xpSavedParticipantA3(code){
 try{
  const keys=['cw4-lobby','cw4-last-lobby'];
  for(const k of keys){
   const store=k==='cw4-lobby'?sessionStorage:localStorage;
   const a=JSON.parse(store.getItem(k)||'null');
   if(a?.role==='participant'&&a.code===code&&typeof a.token==='string')return a;
  }
 }catch{}
 return null;
}
async function xpRecoverParticipantA3(saved){
 if(xpBusy)return;
 xpBusy=true;
 try{
  xpConnection=saved;
  sessionStorage.setItem('cw4-lobby',JSON.stringify(saved));
  localStorage.setItem('cw4-last-lobby',JSON.stringify(saved));
  xpNotice('Recovering your existing seat…');
  await xpRefresh(true);
 }catch(e){xpNotice('Unable to recover your seat. Retry or ask the facilitator.');}
 finally{xpBusy=false;}
}
const xpConnectA3=xpConnect;
xpConnect=async function(mode){
 if(mode==='join'){
  const code=document.getElementById('xp-code')?.value.trim().toUpperCase();
  const saved=xpSavedParticipantA3(code);
  if(saved)return xpRecoverParticipantA3(saved);
 }
 return xpConnectA3(mode);
};
const xpJoinURLA3=xpJoinFromURL46;
xpJoinFromURL46=function(){
 xpJoinURLA3();
 const code=(new URL(location.href).searchParams.get('join')||'').toUpperCase();
 const saved=xpSavedParticipantA3(code);
 if(saved)xpRecoverParticipantA3(saved);
};

/* A3.2 staged: only show host admission controls when the upgraded API advertises support.
   Private participant credential is handed directly to the late arrival, never projected. */
let xpLateInviteA32=null;
function xpLateControlsA32(d){
 const old=document.getElementById('xp-late-a32');if(old)old.remove();
 if(d.role!=='host'||!d.lateAdmissionAvailable)return;
 const panel=app.querySelector('.panel');if(!panel)return;
 const tables=d.teams.filter(t=>d.roster.filter(m=>m.table_no===t.table_no).length<d.session.seats_per_table);
 if(!tables.length&&!xpLateInviteA32)return;
 const box=document.createElement('section');box.id='xp-late-a32';box.className='panel';
 const heading=document.createElement('h3');heading.textContent='Admit a late participant';box.append(heading);
 const note=document.createElement('p');note.textContent='Use an available seat on an existing team. Share the private link only with the late participant. Existing decisions and automatic owner rotation are preserved.';box.append(note);
 if(tables.length){
  const select=document.createElement('select');select.setAttribute('aria-label','Team for late participant');
  for(const t of tables){const o=document.createElement('option');o.value=String(t.table_no);o.textContent='Table '+t.table_no;select.append(o);}
  const button=document.createElement('button');button.className='secondary';button.textContent='Create private seat link';
  button.addEventListener('click',async()=>{
   if(xpPending)return;
   if(!window.confirm('Reserve one seat on Table '+select.value+' for a late participant?'))return;
   xpPending=true;button.disabled=true;
   try{
    const r=await xpCall('admit-late',{...xpConnection,table:Number(select.value),phase:d.session.phase,phaseRevision:d.session.phase_revision});
    const url=new URL(location.href);url.search='';url.hash=new URLSearchParams({late:r.code,seatToken:r.token}).toString();
    xpLateInviteA32={session:d.session.id,table:r.member.table_no,seat:r.member.seat_no,url:url.href};
    await xpRefresh();xpLateControlsA32(xpData);
   }catch(e){xpNotice(e.message);note.textContent=e.message;}
   finally{xpPending=false;button.disabled=false;}
  });box.append(select,button);
 }
 if(xpLateInviteA32?.session===d.session.id){
  const label=document.createElement('p');label.textContent='Private link for Table '+xpLateInviteA32.table+' · Seat '+xpLateInviteA32.seat;box.append(label);
  const input=document.createElement('input');input.readOnly=true;input.value=xpLateInviteA32.url;input.setAttribute('aria-label','Private participant link');input.addEventListener('focus',()=>input.select());box.append(input);
  const clear=document.createElement('button');clear.className='secondary';clear.textContent='Hide private link';clear.addEventListener('click',()=>{xpLateInviteA32=null;xpLateControlsA32(d);});box.append(clear);
 }
 panel.append(box);
}
const xpRenderA32=xpRenderLobby;
xpRenderLobby=function(d){xpRenderA32(d);if(xpLateInviteA32?.session!==d.session.id)xpLateInviteA32=null;xpLateControlsA32(d);};
async function xpPrivateAdmissionA32(){
 const params=new URLSearchParams(location.hash.slice(1)),code=params.get('late'),token=params.get('seatToken');
 if(!/^[0-9A-F]{12}$/.test(code||'')||!/^[0-9a-f]{64}$/.test(token||''))return;
 history.replaceState(null,'',location.pathname+location.search);
 xpScreen('join');document.getElementById('xp-code').value=code;
 const existing=xpLoad();
 if(existing?.code===code){
  if(existing.role==='participant'){await xpRecoverParticipantA3(existing);return;}
  if(existing.role==='host'){xpNotice('Open this private link on the participant’s own phone, not the facilitator browser.');return;}
 }
 try{
  const a={code,token,role:'participant'},d=await xpCall('status',a);
  if(d.role!=='participant'||!d.member||d.session.phase==='closed'||d.session.phase==='complete')throw Error('Seat is not available');
  await xpRecoverParticipantA3(a);
 }catch(e){xpNotice('Private seat link could not be opened. Ask the facilitator for assistance.');}
}

render();
xpJoinFromURL46();
xpPrivateAdmissionA32();
