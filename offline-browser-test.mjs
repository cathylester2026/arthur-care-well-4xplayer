import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';import {chromium} from 'playwright';
let browser;try{
 browser=await chromium.launch({headless:true});const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true,offline:true}),p=await ctx.newPage();
 const errors=[],requests=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 await p.goto(pathToFileURL(resolve('ACHC_XPlayer_4.9.3_Offline_Response_Collector.html')).href);
 await p.locator('[data-action="future-start"]').click();await p.locator('#f493-offline').waitFor();
 await p.locator('[data-f493-offline="movement"]').click();await p.locator('#f493-offline-note').fill('Protect the arrival handoff');
 await p.evaluate(()=>{f31.order=['access','connected','adapt'];f31.index=0;futureRound();});
 await p.locator('[data-f493-offline="experience"]').click();await p.locator('#f493-offline-note').fill('Prioritize Arthur');
 await p.evaluate(()=>{for(const id of f31.order){outer:for(let i=0;i<3;i++){for(const h of f33Modes(id,i)){if(f33Possible(f31.order,{...f31.picks,[id]:i},{...f31.horizons,[id]:h})){f31.picks[id]=i;f31.horizons[id]=h;break outer;}}}}f31.reserveChoice='hold';f31.reserveLocked=true;f31.stage='finale';futureFinale();});
 await p.locator('[data-f493-offline="arrival"]').click();await p.locator('#f493-offline-note').fill('Check routing');
 await p.evaluate(()=>{f31.stage='legacy';futureHorizonClose();});
 await p.locator('#f491-export').waitFor();const dl=p.waitForEvent('download');await p.locator('#f491-export').click();const file=await dl;const json=JSON.parse(await fs.readFile(await file.path(),'utf8'));assert.equal(json.records[0].discussionVotes.campus,'movement');assert.equal(json.records[0].discussionVotes.round1,'experience');assert.equal(json.records[0].discussionVotes.reflection,'arrival');assert.equal(json.records[0].discussionNotes.round1,'Prioritize Arthur');
 await p.evaluate(()=>f491ShowCollection());await p.locator('#f491-files').setInputFiles(await file.path());await p.waitForFunction(()=>F491_ROWS.size===1);const d=p.waitForEvent('download');await p.getByRole('button',{name:'Download consolidated discussion evidence (CSV)'}).click();const csv=await fs.readFile(await (await d).path(),'utf8');assert(csv.includes('Protect the arrival handoff')&&csv.includes('Individual perspective'));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('PASS: offline mobile, three capture points, JSON export, consolidation and CSV, no HTTP requests or JS errors (fixture-assisted navigation)');
}finally{await browser?.close();}
