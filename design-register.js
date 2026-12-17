/* 4.8.1: editable workshop hypotheses for the project team. No scoring or backend changes. */
const F481_REGISTER_HEADERS=['Session','Table','Source','Journey moment / future','Outcome / horizon','Planning dimension','Evidence or decision','Question / action for validation','Disposition','Assigned owner','Target milestone','Validation evidence / notes'];
function f481RegisterRows(d){
 if(d?.role!=='host'||!['horizons','complete'].includes(d.session.phase)&&!(d.session.phase==='closed'&&d.session.completed_at))return [];
 const rows=[];const add=(t,source,moment,condition,dimension,evidence,question)=>rows.push([d.session.code,String(t.table_no),source,moment,condition,dimension,evidence,question,'To validate','','','']);
 for(const t of [...(d.teams||[])].sort((a,b)=>a.table_no-b.table_no)){
  if(t.futures?.length!==3||Object.keys(t.picks||{}).length!==3)continue;
  const e=f34Evaluate(t.picks,t.horizons,t.reserve_choice||'hold');
  const choices=t.futures.map(id=>fget(id).choices[t.picks[id]].title+' ('+f33Status(t.horizons[id])+')').join('; ');
  const context=choices+' | Reserve: '+(e.reserve?.label||'Not used');
  f48DesignRows(t).forEach((q,i)=>{const m=e.moments[i];const evidence=m.detail+' | '+context;for(const [dimension,key] of [['Physical design','physical'],['Operating dependency','dependency'],['Future provision','future']])add(t,'Simulated outcome — hypothesis',q.moment,q.condition,dimension,evidence,q[key]);});
  for(const x of xpOpeningRows46(t))for(const [dimension,key] of [['Physical design','physical'],['Operations','operations'],['Engineering','engineering']]){if(x[key])add(t,'Opening-day design implication — hypothesis',x.title,f33Status(x.horizon),dimension,x[key],x.validate||'Validate the enabling requirement with the project team.');}
  for(const x of f33Legacy(t.picks,t.horizons).filter(x=>x.horizon==='enable'))add(t,'Future-protected investment — hypothesis',x.title,'Future protected','Future provision',x.detail,x.next||'Confirm protected provision and activation dependency.');
  for(const [key,dimension] of [['provision','Design provision'],['dependency','Operating dependency'],['assumption','Assumption']])if(String(t.commitments?.[key]||'').trim())add(t,'Recorded team commitment — pending validation','Workshop closeout','Team recorded',dimension,t.commitments[key],'Confirm scope, accountable owner and evidence with the project team.');
 }
 return rows;
}
function f481CsvCell(value){const raw=String(value??'');const safe=/^[\s\u0000-\u001f]*[=+\-@]/.test(raw)?"'"+raw:raw;return '"'+safe.replaceAll('"','""')+'"';}
function f481RegisterCsv(d){return '\uFEFF'+[F481_REGISTER_HEADERS,...f481RegisterRows(d)].map(row=>row.map(f481CsvCell).join(',')).join('\r\n')+'\r\n';}
function f481DownloadRegister(){const d=xpData;const rows=f481RegisterRows(d);if(!rows.length)return;const url=URL.createObjectURL(new Blob([f481RegisterCsv(d)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='ACHC-design-register-'+d.session.code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const f481BaseRender=xpRenderLobby;
xpRenderLobby=function(d){f481BaseRender(d);if(d?.role!=='host'||!['horizons','complete','closed'].includes(d.session.phase)||d.session.phase==='closed'&&!d.session.completed_at||!f481RegisterRows(d).length)return;const group=app.querySelector('#xp-close44 .actions')||app.querySelector('#xp-closed-export45');if(!group||group.querySelector('#xp-design-register481'))return;const b=document.createElement('button');b.type='button';b.id='xp-design-register481';b.className='secondary';b.textContent='Download editable design register (CSV)';b.addEventListener('click',f481DownloadRegister);group.append(b);};
