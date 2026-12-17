
import { f34Evaluate } from "./engine-391.ts";
const origin="https://cathylester2026.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"content-type,apikey","Access-Control-Allow-Methods":"POST,OPTIONS","Cache-Control":"no-store"};
const reply=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{...cors,"Content-Type":"application/json"}});
const base=Deno.env.get("SUPABASE_URL")!;
const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("");
async function db(table:string,query:string,method="GET",body?:unknown){
 const r=await fetch(base+"/rest/v1/"+table+"?"+query,{method,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=representation"},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json();return {ok:r.ok,status:r.status,data};
}
const valid=(v:unknown)=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
const codeOK=(v:unknown)=>typeof v==="string"&&/^[0-9A-F]{12}$/.test(v);
const sessionFields="id,code,table_count,seats_per_table,phase,expires_at,created_at,closeout_note,completed_at,phase_revision,engine_version,capture_version,discussion_released";
const CAT:any={"access":[{"now":[3,3,3]},{"now":[2,1,2]},{"now":[2,4,4],"enable":[1,1,0]}],"connected":[{"now":[1,3,2]},{"now":[4,4,3]},{"now":[3,4,5]}],"distributed":[{"now":[2,1,2]},{"now":[2,4,3],"enable":[1,1,0]},{"now":[2,4,3],"enable":[1,2,0]}],"intelligent":[{"now":[2,1,1]},{"now":[3,4,3]},{"now":[2,4,4],"enable":[1,1,0]}],"operations":[{"now":[1,1,1]},{"now":[2,4,4],"enable":[1,1,0]},{"now":[3,5,4],"enable":[2,1,0]}],"adapt":[{"now":[2,1,1]},{"now":[4,3,3]},{"enable":[4,3,1]}]};const BUDGET=[8,8,7];

const phases=["lobby","campus","arthur","baseline0","baseline1","baseline2","baseline3","select","round1","round2","round3","portfolio","disruption","outcome0","outcome1","outcome2","outcome3","outcome4","outcome5","reflection","legacy","horizons","complete","closed"];
const validFutures=(a:any)=>Array.isArray(a)&&a.length===3&&new Set(a).size===3&&a.every((k:any)=>typeof k==='string'&&Object.hasOwn(CAT,k));
function possible(order:string[],p:any,h:any):boolean{
 const t=[0,0,0];for(const k of Object.keys(p)){const c=CAT[k]?.[p[k]]?.[h[k]];if(!order.includes(k)||!c)return false;c.forEach((v:number,j:number)=>t[j]+=v);}
 if(t.some((v,j)=>v>BUDGET[j]))return false;
 const k=order.find(k=>p[k]===undefined);return !k||CAT[k].some((opt:any,i:number)=>Object.keys(opt).some(m=>possible(order,{...p,[k]:i},{...h,[k]:m})));
}
const fields="table_no,futures,picks,horizons,revision,owner_overrides,commitments,reserve_choice,discussion_notes";

Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({error:"Origin not allowed"},403);
 try{
 const raw=await req.text();if(raw.length>4096)return reply({error:"Request too large"},413);
 const b=JSON.parse(raw);if(!b||typeof b!=="object")return reply({error:"Invalid request"},400);
 if(b.action==="create"){
 // Creation is a public pilot endpoint; no personal details accepted. Host token is returned only once.
 if(b.engineVersion!=="3.9.2-balance")return reply({error:"Isolated balance candidate only"},409);
 const t=b.tables,n=b.seats;if(!Number.isInteger(t)||t<1||t>20||!Number.isInteger(n)||n<1||n>10)return reply({error:"Invalid table configuration"},400);
 const secret=token();const r=await db("cw4_sessions","select="+sessionFields,"POST",{table_count:t,seats_per_table:n,host_hash:await hash(secret),engine_version:"3.9.2-balance",...(b.captureVersion==="4.9.3"?{capture_version:"4.9.3"}:{})});
 if(!r.ok)return reply({error:"Session creation failed"},503);
 return reply({session:r.data[0],token:secret,role:"host"});
 }
 if(!codeOK(b.code))return reply({error:"Enter the 12-character session code"},400);
 const sr=await db("cw4_sessions","code=eq."+b.code+"&select="+sessionFields+",host_hash");
 if(!sr.ok)return reply({error:"Session service unavailable"},503);
 const s=sr.data[0];if(!s||Date.parse(s.expires_at)<=Date.now())return reply({error:"Session not found or expired"},404);
 const {host_hash,...safe}=s;
 const modern=s.engine_version==="3.9.2-balance";
 if(!modern||b.engineVersion!=="3.9.2-balance")return reply({error:"Workshop engine version differs. Use the matching game release or start a new session."},409);
 if(b.action==="join"){
 if(s.phase!=="lobby")return reply({error:"Session is closed"},409);
 const t=b.table;if(!Number.isInteger(t)||t<1||t>s.table_count)return reply({error:"Invalid table number"},400);
 const secret=token(),h=await hash(secret);
 for(let seat=1;seat<=s.seats_per_table;seat++){
 const r=await db("cw4_members","select=id,table_no,seat_no","POST",{session_id:s.id,token_hash:h,table_no:t,seat_no:seat});
 if(r.ok)return reply({session:safe,member:r.data[0],token:secret,role:"participant"});
 if(r.status!==409)return reply({error:"Join failed"},503);
 }
 return reply({error:"Table is full. Choose another table."},409);
 }
 if(!valid(b.token))return reply({error:"Session credential required"},401);
 const h=await hash(b.token);const host=h===host_hash;
 let member=null;
 if(!host){const r=await db("cw4_members","session_id=eq."+s.id+"&token_hash=eq."+h+"&select=id,table_no,seat_no");if(!r.ok||!r.data[0])return reply({error:"Invalid session credential"},403);member=r.data[0];}
 if(b.action==="close"){if(!host)return reply({error:"Facilitator only"},403);if(s.phase!=="lobby"&&s.phase!=="complete"&&s.phase!=="closed"&&b.confirmAbort!==true)return reply({error:"Confirm aborting an unfinished workshop"},409);const r=await db("cw4_sessions","id=eq."+s.id+"&select="+sessionFields,"PATCH",{phase:"closed",phase_revision:Number(s.phase_revision||0)+1});if(!r.ok)return reply({error:"Unable to close session"},503);return reply({session:r.data[0],role:"host"});}
 
 if(b.action==="capture493"){
  if(!["release","vote","note"].includes(b.captureAction)||typeof b.phase!=="string")return reply({error:"Invalid capture action"},400);
  const r=await db("rpc/cw4_capture493","","POST",{p_code:s.code,p_hash:h,p_phase:b.phase,p_action:b.captureAction,p_value:typeof b.value==="string"?b.value:""});
  return r.ok&&!r.data?.error?reply({ok:true}):reply({error:r.data?.error||"Capture unavailable"},409);
 }
 const all=await db("cw4_members","session_id=eq."+s.id+"&select=table_no,seat_no,acknowledged_phase,last_seen_at,last_poll_at,late_admitted&order=table_no,seat_no");
 if(!all.ok)return reply({error:"Roster unavailable"},503);
 const active=[...new Set(all.data.map((x:any)=>x.table_no))];
 const teams=await db("cw4_teams","session_id=eq."+s.id+"&select="+fields);
 if(!teams.ok)return reply({error:"Team state unavailable"},503);
 const getTeam=(t:number)=>teams.data.find((x:any)=>x.table_no===t);
 const capture=s.capture_version==="4.9.3";
 const released=(p:string)=>!!s.discussion_released?.[p];
 const round=/^round[123]$/.test(s.phase)?Number(s.phase.slice(-1)):0;
 const owner=(t:number)=>{const roster=all.data.filter((x:any)=>x.table_no===t);const seats=roster.filter((x:any)=>!x.late_admitted).map((x:any)=>x.seat_no);const override=getTeam(t)?.owner_overrides?.[s.phase];return roster.some((x:any)=>x.seat_no===override)?override:seats.length?seats[(s.phase==="disruption"?Math.min(4,seats.length-1):["select","horizons"].includes(s.phase)?Math.min(3,seats.length-1):Math.max(0,round-1))%seats.length]:null;};
 const ready=(t:number)=>{const a=getTeam(t);return s.phase==='select'?validFutures(a?.futures):round?!!a&&Object.keys(a.picks).length===round:s.phase==='disruption'&&modern?!!a&&typeof a.reserve_choice==='string':s.phase==='horizons'?!!a&&['provision','dependency','assumption'].every(k=>typeof a.commitments?.[k]==='string'&&a.commitments[k].trim().length>0):false;};

 // A3.2: admission is host-only; the transaction rechecks stage, team and capacity.
 if(b.action==='admit-late'){
  if(!host)return reply({error:"Facilitator only"},403);
  if(!modern||!Number.isInteger(b.table)||b.phase!==s.phase||b.phaseRevision!==s.phase_revision)return reply({error:"Invalid or stale admission"},409);
  const secret=token();
  const r=await db("rpc/cw4_admit_late","","POST",{p_code:s.code,p_host_hash:h,p_table:b.table,p_member_hash:await hash(secret),p_phase_revision:s.phase_revision});
  if(!r.ok)return reply({error:"Late admission service unavailable"},503);
  if(r.data?.error||!r.data?.member)return reply({error:r.data?.error||"Admission refused"},409);
  return reply({member:r.data.member,token:secret,code:s.code,role:"participant"});
 }
 if(b.action==='reassign'){
  if(!host)return reply({error:"Facilitator only"},403);
  const t=b.table,a=getTeam(t);
  if(!['select','round1','round2','round3','horizons',...(modern?['disruption']:[])].includes(s.phase)||b.phase!==s.phase||!a||ready(t)||a.revision!==b.revision||!all.data.some((m:any)=>m.table_no===t&&m.seat_no===b.seat))return reply({error:"Invalid or stale reassignment"},409);
  const r=await db("cw4_teams","session_id=eq."+s.id+"&table_no=eq."+t+"&revision=eq."+a.revision+"&select="+fields,"PATCH",{owner_overrides:{...a.owner_overrides,[s.phase]:b.seat},revision:a.revision+1});
  if(!r.ok||!r.data.length)return reply({error:"Decision changed. Refresh."},409);
  return reply({ok:true});
 }
 if(b.action==='ack'){
  if(host||!member||b.phase!==s.phase||s.phase==='closed')return reply({error:"Invalid acknowledgement"},409);
  const r=await db("cw4_members","id=eq."+member.id+"&select=id","PATCH",{acknowledged_phase:s.phase,last_seen_at:new Date().toISOString()});
  return r.ok?reply({ok:true}):reply({error:"Acknowledgement failed"},503);
 }
 if(b.action==='commitments'){
  if(host||!member||s.phase!=='horizons'||b.phase!==s.phase)return reply({error:"Commitment capture is not open"},409);
  const t=member.table_no,a=getTeam(t),seats=all.data.filter((x:any)=>x.table_no===t).map((x:any)=>x.seat_no);
  if(!a||member.seat_no!==owner(t)||a.revision!==b.revision)return reply({error:"Only the team closeout owner may submit"},403);
  const c=b.commitments;if(!c||!['provision','dependency','assumption'].every(k=>typeof c[k]==='string'&&c[k].trim().length>0&&c[k].length<=500))return reply({error:"Enter all three commitments, up to 500 characters each"},400);
  const r=await db("cw4_teams","session_id=eq."+s.id+"&table_no=eq."+t+"&revision=eq."+a.revision+"&select="+fields,"PATCH",{commitments:{provision:c.provision.trim(),dependency:c.dependency.trim(),assumption:c.assumption.trim()},revision:a.revision+1});
  return r.ok&&r.data.length?reply({ok:true}):reply({error:"Commitments changed. Refresh."},409);
 }


 if(b.action==='reopen'){
  if(!host||s.phase!=='complete'||b.phase!==s.phase)return reply({error:"Only the facilitator can reopen completed closeout"},409);
  const r=await db("cw4_sessions","id=eq."+s.id+"&phase=eq.complete&phase_revision=eq."+s.phase_revision+"&select="+sessionFields,"PATCH",{phase:"horizons",phase_revision:Number(s.phase_revision)+1,closeout_note:null,completed_at:null});
  return r.ok&&r.data.length?reply({ok:true}):reply({error:"Phase changed. Refresh."},409);
 }
 if(b.action==='advance'){
  if(!host)return reply({error:"Facilitator only"},403);
  const idx=phases.indexOf(s.phase);
  if(idx<0||idx>=phases.indexOf('complete')||b.phase!==s.phase)return reply({error:"Phase changed. Refresh."},409);
  if(capture&&["campus","round1","reflection"].includes(s.phase)&&!released(s.phase))return reply({error:"Open table discussion before advancing"},409);
  if(!active.length)return reply({error:"At least one participant must join"},409);
  const missing=s.phase==='horizons'?active.filter(t=>!ready(t)):[];
  if(missing.length&&b.allowIncomplete!==true)return reply({error:"Outstanding commitments: tables "+missing.join(", ")+". Save them or explicitly complete without them."},409);
  if(missing.length&&(typeof b.reason!=='string'||!b.reason.trim()||b.reason.length>250))return reply({error:"Provide a short reason for incomplete closeout"},400);
  if(['select','round1','round2','round3',...(modern?['disruption']:[])].includes(s.phase)&&!active.every(ready))return reply({error:"Wait for all occupied tables to commit"},409);
  if(s.phase==='lobby'){
   for(const t of active){if(getTeam(t))continue;const r=await db("cw4_teams","select="+fields,"POST",{session_id:s.id,table_no:t});if(!r.ok&&r.status!==409)return reply({error:"Team initialization failed"},503);}
  }
  const r=await db("cw4_sessions","id=eq."+s.id+"&phase=eq."+s.phase+"&phase_revision=eq."+s.phase_revision+"&select="+sessionFields,"PATCH",{phase:phases[idx+1],phase_revision:Number(s.phase_revision)+1,...(s.phase==="horizons"?{completed_at:new Date().toISOString(),closeout_note:missing.length?b.reason.trim():null}:{})});
  if(!r.ok||!r.data.length)return reply({error:"Phase changed. Refresh."},409);
  return reply({ok:true});
 }
 if(b.action==='commit'){
  if(host||!member||!['select','round1','round2','round3',...(modern?['disruption']:[])].includes(s.phase)||b.phase!==s.phase)return reply({error:"Not an active decision phase"},409);
  const t=member.table_no,a=getTeam(t);
  if(member.seat_no!==owner(t))return reply({error:"Only the current decision owner may commit"},403);
  if(!a||a.revision!==b.revision||ready(t))return reply({error:"Already committed or stale revision"},409);
  if(capture&&s.phase==="round1"&&!released(s.phase))return reply({error:"Wait for the guided discussion"},409);
  if(capture&&round&&!(typeof b.rationale==="string"&&b.rationale.trim().length>0&&b.rationale.length<=240))return reply({error:"Record a short table rationale"},400);
  let update:any;
  if(s.phase==='select'){
   if(!validFutures(b.futures)||!possible(b.futures,{},{}))return reply({error:"Choose three distinct affordable futures"},400);
   update={futures:b.futures};
  }else if(s.phase==='disruption'){
   if(!validFutures(a.futures)||Object.keys(a.picks).length!==3||!possible(a.futures,a.picks,a.horizons))return reply({error:'Invalid completed portfolio'},400);
   const choice=b.reserveChoice;
   if(!['hold','navigation','capacity','handoff'].includes(choice)||choice!=='hold'&&!f34Evaluate(a.picks,a.horizons,choice).reserve)return reply({error:'This reserve response is not eligible'},400);
   update={reserve_choice:choice};
  }else{
   const k=a.futures[round-1];
   if(!validFutures(a.futures)||Object.keys(a.picks).length!==round-1||!Number.isInteger(b.choice)||!CAT[k]?.[b.choice]?.[b.horizon])return reply({error:"Invalid investment"},400);
   const p={...a.picks,[k]:b.choice},h={...a.horizons,[k]:b.horizon};
   if(!possible(a.futures,p,h))return reply({error:"Insufficient capacity to complete portfolio"},400);
   update={picks:p,horizons:h,...(capture?{discussion_notes:{...a.discussion_notes,[s.phase]:b.rationale.trim()}}:{})};
  }
  const r=await db("cw4_teams","session_id=eq."+s.id+"&table_no=eq."+t+"&revision=eq."+a.revision+"&select="+fields,"PATCH",{...update,revision:a.revision+1});
  if(!r.ok||!r.data.length)return reply({error:"Decision changed. Refresh."},409);
  return reply({ok:true});
 }
 if(b.action!=="status")return reply({error:"Unknown action"},400);
 if(member&&s.phase!=="closed"){const hb=await db("cw4_members","id=eq."+member.id+"&select=id","PATCH",{last_poll_at:new Date().toISOString()});if(!hb.ok)return reply({error:"Connection update failed"},503);}

 const mr=await db("cw4_members","session_id=eq."+s.id+"&select=table_no,seat_no,acknowledged_phase,last_seen_at,last_poll_at"+(host?"":"&table_no=eq."+member.table_no)+"&order=table_no,seat_no");
 if(!mr.ok)return reply({error:"Roster unavailable"},503);
 let discussion:any=null;
 if(capture){
  const vr=await db("cw4_members","session_id=eq."+s.id+"&select=table_no,seat_no,discussion_votes"+(host?"":"&id=eq."+member.id));
  if(!vr.ok)return reply({error:"Discussion capture unavailable"},503);
  if(host){
   const counts:any={},votes:any[]=[];
   for(const p of ["campus","round1","reflection"]){
    counts[p]=vr.data.filter((m:any)=>typeof m.discussion_votes?.[p]==="string").length;
    if(released(p))for(const m of vr.data)if(m.discussion_votes?.[p])votes.push({phase:p,table:m.table_no,seat:m.seat_no,value:m.discussion_votes[p]});
   }
   discussion={counts,votes};
  }else discussion={own:vr.data[0]?.discussion_votes||{}};
 }
 return reply({session:safe,role:host?"host":"participant",member,discussion,roster:mr.data,teams:(host?teams.data:teams.data.filter((x:any)=>x.table_no===member.table_no)).map((x:any)=>({...x,owner:owner(x.table_no),ready:ready(x.table_no)})),activeTables:host?active:[member.table_no],lateAdmissionAvailable:host&&modern&&["campus","arthur","baseline0","baseline1","baseline2","baseline3","select","round1","round2","round3"].includes(s.phase)});
 }catch{return reply({error:"Session request failed"},500);}
});
