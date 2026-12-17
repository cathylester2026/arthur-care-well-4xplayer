import fs from 'node:fs/promises';
const css=await fs.readFile('styles.css','utf8');
const assets={};for(const file of await fs.readdir('assets'))if(file.endsWith('.webp'))assets[file]='data:image/webp;base64,'+(await fs.readFile('assets/'+file)).toString('base64');
const config='window.ARTHUR_CONFIG={supabaseUrl:"",supabaseAnonKey:"",gameVersion:"care-well-xp-4.9.3-offline",lobbyUrl:"",lobbyPublishableKey:""};';
const get=path=>fs.readFile(path,'utf8');
const scripts=[config,await get('design-moments.js'),await get('design-ui.js'),'window.ARTHUR_ASSETS='+JSON.stringify(assets)+';',await get('app.js'),await get('design-register.js'),await get('facilitator-49.js'),await get('offline-home.js'),await get('offline-response.js'),await get('facilitator-visual-492.js'),await get('facilitator-493.js'),await get('offline-493.js')];
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arthur · Care Well 4.9.3 Offline Response Collector</title><style>'+css+'</style></head><body><main id="app" aria-live="polite"></main>'+scripts.map(s=>'<script>\n'+s.replaceAll('</script','<\\/script')+'\n</script>').join('\n')+'</body></html>';
await fs.writeFile('ACHC_XPlayer_4.9.3_Offline_Response_Collector.html',html);
console.log('Offline build:',Object.keys(assets).length,'embedded assets',html.length,'bytes');
