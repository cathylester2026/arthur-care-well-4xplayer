import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import {chromium} from 'playwright';
import {handler} from './capture-handler-test.mjs';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(req.method==='POST'&&path==='functions/v1/care-well-lobby'){try{let chunks=[];for await(const c of req)chunks.push(c);const r=await handler(new Request('http://localhost/'+path,{method:'POST',body:Buffer.concat(chunks)}));res.writeHead(r.status,{'Content-Type':'application/json'});return res.end(await r.text());}catch(e){res.writeHead(500);return res.end(JSON.stringify({error:String(e)}));}}
 if(!/^(?:[a-zA-Z0-9.-]+\.(?:html|js|css)|assets\/[a-z0-9-]+\.webp)$/.test(path)){res.writeHead(404);return res.end();}
 try{res.writeHead(200,{'Content-Type':mime[path.slice(path.lastIndexOf('.'))]});res.end(await fs.readFile(path));}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(8799,'127.0.0.1',r));
let browser;const errors=[],base='http://127.0.0.1:8799/',results=[];
try{
 browser=await chromium.launch({headless:true});const hc=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true}),host=await hc.newPage();
 host.on('pageerror',e=>errors.push(String(e)));host.on('dialog',d=>d.accept());
 await host.goto(base);await host.locator('[data-action="xp-host"]').click();await host.locator('#xp-tables').fill('1');await host.locator('#xp-size').fill('2');await host.locator('[data-action="xp-create-live"]').click();
 await host.waitForFunction(()=>xpData?.session?.capture_version==='4.9.3');const url=await host.locator('.xp-join46 a').getAttribute('href'),people=[];
 for(const width of [360,390]){const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.goto(url);await p.locator('[data-action="xp-join-live"]').click();await p.waitForFunction(()=>xpData?.role==='participant');people.push(p);}
 await host.waitForFunction(()=>xpData.roster.length===2);
 const phase=async p=>{await Promise.all([host,...people].map(page=>page.waitForFunction(p=>xpData?.session.phase===p,p)));}
 const advance=async p=>{await host.locator('[data-action="xp-advance"]').click();await phase(p);};
 const check=async(p,label)=>{const o=await p.evaluate(()=>({w:document.documentElement.scrollWidth,v:innerWidth}));assert(o.w<=o.v+2,label+JSON.stringify(o));};
 await advance('campus');assert(await host.locator('[data-action="xp-advance"]').isDisabled());assert.equal(await host.locator(':scope .f492-story').count(),1);
 assert.equal(await host.locator('.reveal-insight:visible').count(),0);
 await people[0].locator('[data-f493="vote"][data-value="movement"]').click();await people[1].locator('[data-f493="vote"][data-value="information"]').click();
 await host.waitForFunction(()=>xpData.discussion?.counts?.campus===2);assert.equal(await host.locator('.f493-count').count(),0);
 await people[0].reload();await people[0].waitForFunction(()=>xpData?.discussion?.own?.campus==='movement');
 await host.locator('[data-f493="release"]').click();await host.waitForFunction(()=>xpData.session.discussion_released.campus===true);
 assert.equal(await host.locator('.f493-count').count(),5);
 await people[0].locator('#f493-note').fill('Preserve the handoffs');await people[0].locator('[data-f493="note"]').click();await host.waitForFunction(()=>xpData.teams[0].discussion_notes.campus==='Preserve the handoffs');
 for(const p of people)await check(p,'campus');await check(host,'campus host');results.push('campus: private votes, refresh recovery, aggregate release, table note, phone layouts');
 for(const p of ['arthur','baseline0','baseline1','baseline2','baseline3','select'])await advance(p);
 const owner=async()=>{const seat=await host.evaluate(()=>xpData.teams[0].owner);for(const p of people)if(await p.evaluate(()=>xpData.member.seat_no)===seat)return p;throw Error('owner not found');};
 let p=await owner();
 // Use the real selection actions (first three futures).
 for(const id of ['access','connected','adapt'])await p.locator('[data-action="future-toggle"][data-id="'+id+'"],[data-action="future-toggle"][data-option="'+id+'"]').first().click();
 await p.locator('[data-action="future-confirm"]').click();await host.waitForFunction(()=>xpData.teams[0].ready);
 await advance('round1');await host.locator('.f493-guide').waitFor();await host.locator('.f493-guide img').evaluate(i=>i.decode());await check(host,'round1 host');
 const popupPromise=host.waitForEvent('popup');await host.locator('[data-action="xp-projector"]').click();const popup=await popupPromise;await popup.locator('.f493-guide').waitFor();
 p=await owner();assert.equal(await p.locator('[data-action="future-invest"]:enabled').count(),0);
 await people[0].locator('[data-f493="vote"][data-value="experience"]').click();await people[1].locator('[data-f493="vote"][data-value="flexibility"]').click();await host.waitForFunction(()=>xpData.discussion.counts.round1===2);
 await host.locator('[data-f493="release"]').click();await p.locator('#f493-rationale').waitFor();await popup.locator('.f493-count').first().waitFor();assert.equal(await popup.locator('.f493-guide').count(),0);await popup.close();
 for(const person of people)await check(person,'round1 phone');
 let card=p.locator('[data-action="future-invest"]:enabled').first();await card.click();assert(await p.locator('#f493-rationale').isVisible());
 await p.locator('#f493-rationale').fill('Prioritize a clear arrival');await card.click();await host.waitForFunction(()=>xpData.teams[0].ready);assert.equal(await host.evaluate(()=>xpData.teams[0].discussion_notes.round1),'Prioritize a clear arrival');
 results.push('round1: visual tutorial, projector update, phone gate, rationale persists');
 for(const round of ['round2','round3']){await advance(round);p=await owner();await p.locator('#f493-rationale').fill('Build complementary capability '+round);await p.locator('[data-action="future-invest"]:enabled').first().click();await host.waitForFunction(()=>xpData.teams[0].ready);}
 await advance('portfolio');await advance('disruption');p=await owner();await p.locator('[data-action="future-reserve"]:enabled').first().click();await host.waitForFunction(()=>xpData.teams[0].ready);
 for(const phaseName of ['outcome0','outcome1','outcome2','outcome3','outcome4','outcome5','reflection'])await advance(phaseName);
 await people[0].locator('[data-f493="vote"]').first().click();await host.waitForFunction(()=>xpData.discussion.counts.reflection===1);await host.locator('[data-f493="release"]').click();await host.waitForFunction(()=>xpData.session.discussion_released.reflection);
 await advance('legacy');await advance('horizons');p=await owner();for(const k of ['provision','dependency','assumption'])await p.locator('#xp-c-'+k).fill('Synthetic '+k);await p.locator('[data-action="xp-save-commitments"]').click();await host.waitForFunction(()=>xpData.teams[0].ready);await advance('complete');
 const dl=host.waitForEvent('download');await host.locator('#f493-export').click();const file=await dl;const csv=await fs.readFile(await file.path(),'utf8');assert(csv.includes('Preserve the handoffs')&&csv.includes('Prioritize a clear arrival')&&csv.includes('Individual perspective'));
 const jsonDownload=host.waitForEvent('download');await host.locator('[data-action="xp-json"]').click();const jf=await jsonDownload;const obj=JSON.parse(await fs.readFile(await jf.path(),'utf8'));assert.equal(obj.teams[0].discussionNotes.round1,'Prioritize a clear arrival');assert.equal(obj.discussion.votes.length,5);
 results.push('full journey: three rationales, reserve, six outcomes, reflection, commitments, CSV and JSON exports');
 assert.deepEqual(errors,[]);
 console.log('PASS',JSON.stringify(results),'zero browser errors');await fs.writeFile('capture-browser-results.json',JSON.stringify({results,errors},null,2));
}finally{await browser?.close();server.close();}
