import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import { chromium } from 'playwright';
import {handler,db} from './release-late-handler-test.mjs';
const snapshots=JSON.parse(await fs.readFile('rehearsal-snapshots.json','utf8'));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(req.method==='POST'&&file==='functions/v1/care-well-lobby'){
  try{let chunks=[];for await(const c of req)chunks.push(c);
   const r=await handler(new Request('http://127.0.0.1:8799/'+file,{method:'POST',body:Buffer.concat(chunks)}));
   res.writeHead(r.status,{'Content-Type':'application/json'});return res.end(await r.text());
  }catch(e){res.writeHead(500);return res.end(JSON.stringify({error:String(e)}));}
 }

 if(!['index.html','config.js','design-moments.js','design-ui.js','asset-bundle.js','app.js','design-register.js','facilitator-49.js','facilitator-visual-492.js','styles.css'].includes(file)&&!/^assets\/[a-z0-9-]+\.webp$/.test(file)){res.writeHead(404);return res.end();}
 try{res.writeHead(200,{'Content-Type':mime[file.slice(file.lastIndexOf('.'))]});res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(8799,'127.0.0.1',r));
const base='http://127.0.0.1:8799/';
let browser;let hostScenes=0,decodedImages=0;
const errors=[],overflow=[],results=[];
try{
 browser=await chromium.launch({headless:true});
 for(const [width,height] of [[390,844],[360,800],[768,1024],[1440,900]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<500,hasTouch:width<500});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base);
  await page.locator('[data-action="xp-join"]').click();
  await page.locator('#xp-code').fill('AABBCCDDEEFF');
  assert.equal(await page.locator('#xp-code').inputValue(),'AABBCCDDEEFF');
  let count=0;
  for(const [phase,s] of Object.entries(snapshots)){
   for(const d of [s.host,s.participants[0],s.participants[3]]){
    await page.evaluate(d=>{xpActive=false;xpViewKey='';xpHost43Key='';xpRenderLobby(d);},d);
    await page.locator('#app').waitFor();
    const o=await page.evaluate(()=>({w:document.documentElement.scrollWidth,v:innerWidth,body:document.querySelector('#app').innerText.length}));
    assert(o.body>40,phase+' blank');
    if(d.role==='host'&&!['lobby','closed'].includes(phase)){
      const scene=page.locator('.f492-story');assert.equal(await scene.count(),1,phase+' missing visual');
      assert(await scene.locator('.f492-question').innerText());
      await scene.locator('img').evaluate(img=>img.decode());hostScenes++;decodedImages++;
      assert(await page.locator('[data-action="xp-projector"]').isVisible());
    }
    const sceneImages=page.locator('img:visible');
    for(const img of await sceneImages.all()) { const src=await img.getAttribute('src');if(src?.startsWith('assets/')){await img.evaluate(el=>{el.loading='eager';return el.decode()});decodedImages++;} }

    if(o.w>o.v+2)overflow.push({width,phase,role:d.role,scroll:o.w,viewport:o.v});
    count++;
   }
  }
  await page.evaluate(d=>{xpRenderLobby(d)},snapshots.campus.host);
  await page.locator('[data-f49="start"]').click();
  await page.locator('[data-f49="pause"]').click();
  await page.locator('[data-f49="reset"]').click();
  await page.evaluate(d=>{xpRenderLobby(d)},snapshots.outcome0.host);
  const popupPromise=page.waitForEvent('popup');
  await page.locator('[data-action="xp-projector"]').click();
  const popup=await popupPromise;
  await popup.waitForLoadState();
  await popup.locator('.xp-projection').waitFor();
  assert(await popup.locator('.xp-projection').innerText());await popup.locator('.f492-visual img').evaluate(img=>img.decode());assert(await popup.locator('.f492-question').innerText());
  assert(!(await popup.locator('body').innerText()).includes('Private link'));
  await popup.close();
  results.push({width,height,phaseRoleRenders:count,clock:'pass',projector:'pass'});
  await ctx.close();
 }
 // Real separate browser contexts, HTTP transport and the actual edge handler; database remains mocked.
 const hostContext=await browser.newContext({viewport:{width:1440,height:900}});
 const host=await hostContext.newPage();host.on('pageerror',e=>errors.push(String(e)));
 await host.goto(base);await host.locator('[data-action="xp-host"]').click();
 await host.locator('#xp-tables').fill('1');await host.locator('#xp-size').fill('5');
 await host.locator('[data-action="xp-create-live"]').click();
 await host.waitForFunction(()=>xpData?.role==='host'&&xpData?.session.phase==='lobby');
 const code=await host.evaluate(()=>xpData.session.code);
 const url=await host.locator('.xp-join46 a').getAttribute('href');assert(url.includes(code));
 const people=[];
 for(let i=0;i<3;i++){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);assert.equal(await page.locator('#xp-code').inputValue(),code);
  await page.locator('[data-action="xp-join-live"]').click();
  await page.waitForFunction(()=>xpData?.role==='participant');
  people.push({ctx,page,seat:await page.evaluate(()=>xpData.member.seat_no)});
 }
 assert.equal(new Set(people.map(x=>x.seat)).size,3);
 await host.waitForFunction(()=>xpData?.roster.length===3);
 const p=people[0];await p.page.reload();await p.page.waitForFunction(()=>xpData?.role==='participant');
 assert.equal(await p.page.evaluate(()=>xpData.member.seat_no),p.seat);
 await p.ctx.setOffline(true);
 await p.page.waitForFunction(()=>xpNet44.includes('interrupted'),{},{timeout:12000});
 await p.ctx.setOffline(false);
 await p.page.waitForFunction(()=>xpNet44==='Connected',{},{timeout:12000});
 assert.equal(await p.page.evaluate(()=>xpData.member.seat_no),p.seat);
 await host.locator('[data-action="xp-advance"]').click();
 await host.waitForFunction(()=>xpData?.session.phase==='campus');
 for(const x of people)await x.page.waitForFunction(()=>xpData?.session.phase==='campus');
 await host.waitForFunction(()=>document.querySelector('#xp-late-a32'));
 host.once('dialog',d=>d.accept());
 await host.getByRole('button',{name:'Create private seat link'}).click();
 const invite=host.getByRole('textbox',{name:'Private participant link'});
 await invite.waitFor();const lateUrl=await invite.inputValue();
 const lateCtx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const late=await lateCtx.newPage();await late.goto(lateUrl);await late.waitForFunction(()=>xpData?.role==='participant');
 assert.equal(await late.evaluate(()=>xpData.member.seat_no),4);
 assert.equal(new URL(late.url()).hash,'','private token removed from browser address');
 await host.waitForFunction(()=>xpData?.roster.length===4);
 assert.equal(db.cw4_members.filter(m=>m.session_id===db.cw4_sessions.find(s=>s.code===code).id).length,4);
 results.push({connectedBrowserContexts:5,transport:'actual HTTP to edge handler, mock database',rejoin:'pass',offlineReconnect:'pass',privateLateAdmission:'pass'});
 await lateCtx.close();for(const x of people)await x.ctx.close();await hostContext.close();
 console.log(JSON.stringify({results,errors,overflow,hostScenes,decodedImages},null,2));
 await fs.writeFile('release-browser-results.json',JSON.stringify({results,errors,overflow,hostScenes,decodedImages},null,2));
 assert.equal(errors.length,0,'browser page errors');
 assert.equal(overflow.length,0,'horizontal document overflow');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
