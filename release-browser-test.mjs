import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import { chromium } from 'playwright';
const snapshots=JSON.parse(await fs.readFile('rehearsal-snapshots.json','utf8'));
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css'};
const server=http.createServer(async(req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!['index.html','config.js','design-moments.js','design-ui.js','asset-bundle.js','app.js','design-register.js','facilitator-49.js','styles.css'].includes(file)){res.writeHead(404);return res.end();}
 try{res.writeHead(200,{'Content-Type':mime[file.slice(file.lastIndexOf('.'))]});res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(8799,'127.0.0.1',r));
const base='http://127.0.0.1:8799/';
let browser;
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
  assert(await popup.locator('.xp-projection').innerText());
  assert(!(await popup.locator('body').innerText()).includes('Private link'));
  await popup.close();
  results.push({width,height,phaseRoleRenders:count,clock:'pass',projector:'pass'});
  await ctx.close();
 }
 console.log(JSON.stringify({results,errors,overflow},null,2));
 await fs.writeFile('release-browser-results.json',JSON.stringify({results,errors,overflow},null,2));
 assert.equal(errors.length,0,'browser page errors');
 assert.equal(overflow.length,0,'horizontal document overflow');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
