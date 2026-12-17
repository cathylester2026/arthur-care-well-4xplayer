
const offlineHome49=xpHome;
function offlineRenderHome49(){
 offlineHome49();
 for(const action of ['xp-host','xp-join']){
  const control=app.querySelector('[data-action="'+action+'"]');
  if(control){control.disabled=true;control.title='Connected play requires the separate LAN or hosted rehearsal.';control.querySelector('span').textContent='Available in the connected rehearsal build.';}
 }
 const lead=app.querySelector('.hero p');
 if(lead)lead.insertAdjacentHTML('afterend','<p class="small"><strong>Offline practice edition.</strong> Build your own portfolio or learn the mechanics. No live participant session or external connection.</p>');
}
xpHome=offlineRenderHome49;intro=offlineRenderHome49;render();
