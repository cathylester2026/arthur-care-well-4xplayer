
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
const sessionFields="id,code,table_count,seats_per_table,phase,expires_at";
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({error:"Origin not allowed"},403);
 try{
 const raw=await req.text();if(raw.length>4096)return reply({error:"Request too large"},413);
 const b=JSON.parse(raw);if(!b||typeof b!=="object")return reply({error:"Invalid request"},400);
 if(b.action==="create"){
 // Creation is a public pilot endpoint; no personal details accepted. Host token is returned only once.
 const t=b.tables,n=b.seats;if(!Number.isInteger(t)||t<1||t>20||!Number.isInteger(n)||n<1||n>10)return reply({error:"Invalid table configuration"},400);
 const secret=token();const r=await db("cw4_sessions","select="+sessionFields,"POST",{table_count:t,seats_per_table:n,host_hash:await hash(secret)});
 if(!r.ok)return reply({error:"Session creation failed"},503);
 return reply({session:r.data[0],token:secret,role:"host"});
 }
 if(!codeOK(b.code))return reply({error:"Enter the 12-character session code"},400);
 const sr=await db("cw4_sessions","code=eq."+b.code+"&select="+sessionFields+",host_hash");
 if(!sr.ok)return reply({error:"Session service unavailable"},503);
 const s=sr.data[0];if(!s||Date.parse(s.expires_at)<=Date.now())return reply({error:"Session not found or expired"},404);
 const {host_hash,...safe}=s;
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
 if(b.action==="close"){if(!host)return reply({error:"Facilitator only"},403);const r=await db("cw4_sessions","id=eq."+s.id+"&select="+sessionFields,"PATCH",{phase:"closed"});if(!r.ok)return reply({error:"Unable to close session"},503);return reply({session:r.data[0],role:"host"});}
 if(b.action!=="status")return reply({error:"Unknown action"},400);
 const mr=await db("cw4_members","session_id=eq."+s.id+"&select=table_no,seat_no"+(host?"":"&table_no=eq."+member.table_no)+"&order=table_no,seat_no");
 if(!mr.ok)return reply({error:"Roster unavailable"},503);
 return reply({session:safe,role:host?"host":"participant",member,roster:mr.data});
 }catch{return reply({error:"Session request failed"},500);}
});
