const by=id=>document.getElementById(id),all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const game=by('game'),canvas=by('world'),cx=canvas.getContext('2d',{alpha:false});
const paths={
 box:'<path d="M12 2 2.75 7 12 12 21.25 7Z M2.75 12 12 17 21.25 12 M2.75 17 12 22 21.25 17"/>',
 flag:'<path d="M5 21V4c5-5 9 4 15-1v11c-5 5-10-4-15 1"/><path d="M5 8c5-5 9 4 15-1M10 3v10m5-8v10"/>',
 car:'<path d="m3 12 2.4-6a2 2 0 0 1 1.9-1.4h9.4A2 2 0 0 1 18.6 6L21 12v6H3zM4 10h16M6 14h2m8 0h2M4 18v2h2v-2m12 0v2h2v-2M2 9h2m16 0h2"/>',
 keyboard:'<rect x="1.7" y="5" width="20.6" height="14" rx="2"/><path d="M5.3 9h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1M5.3 12h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1M8 15.2h8"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 exitfull:'<path d="M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3"/>',
 camera:'<path d="M3 7h4l2-3h6l2 3h4c1 0 1 1 1 2v9c0 1-1 2-2 2H4c-1 0-2-1-2-2V9c0-1 0-2 1-2Z"/><circle cx="12" cy="13" r="4"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 orbit:'<path d="M7 7.5C4.5 8.4 2 9.7 2 12c0 4.1 7 6 10 6s10-1.9 10-6c0-2.3-2.5-3.6-5-4.5M9 15l3 3-3 3"/><path d="M12 4v8"/>',
 spin:'<path d="M3 12c0-3 4-5.5 9-5.5S21 9 21 12s-4 5.5-9 5.5c-2 0-4-.4-5.6-1.2M3 8v4h4"/>',
 pause:'<path d="M8.5 5v14m7-14v14" stroke-width="3.5" stroke-linecap="butt"/>',play:'<path fill="currentColor" stroke="none" d="M6 3 21 12 6 21Z"/>',
 restart:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/>',
 home:'<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3z"/>',
 left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m10 5 7 7-7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',
 bolt:'<path d="m14 2-11 12h8l-1 8 11-13h-8l1-7Z" fill="currentColor"/>',
 rewind:'<path d="m12 12 9-7v14zm-10 0 9-7v14Z"/>',brake:'<circle cx="12" cy="12" r="6.8"/><path d="M4 5a10.65 10.65 0 0 0 0 14M20 5a10.65 10.65 0 0 1 0 14M12 9v3m0 3h.01"/>'
};
const icon=key=>'<svg focusable="false" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg>';
all('[data-ic]').forEach(b=>b.innerHTML=icon(b.dataset.ic));
function click(id,fn){by(id).addEventListener('click',fn)}
function show(id,v){const n=by(id);if(n.hidden===!!v)n.hidden=!v}
function textIn(id,msg){let el=by(id);msg=String(msg);if(el.textContent!==msg)el.textContent=msg}
function widthOf(id,fill){by(id).style.width=(clamp(fill)*100).toFixed(2)+'%'}
const storePrefix=opponents?'dustshift.duel.v1.':'dustshift.v1.';
function save(key,v){
 try{localStorage.setItem(storePrefix+key,JSON.stringify(v));return true}catch{writeOK=false;return false}
}
function load(key,fallback){
 try{let val=JSON.parse(localStorage.getItem(storePrefix+key));return val??fallback}catch{return fallback}
}
let writeOK=true;
let settings=load('settings',{}),trackIndex=clamp(settings.track|0,0,2),paintIndex=clamp(settings.paint|0,0,2);
let showGhost=settings.ghost!==false,touch=settings.touch??matchMedia('(pointer:coarse)').matches;
motion=settings.motion??!matchMedia('(prefers-reduced-motion: reduce)').matches;
let records=routes.map((t,i)=>{
 let b=load('record.'+i,null);
 return b&&b.route===i&&Number.isFinite(b.time)&&b.time>0&&Array.isArray(b.list)&&b.list.length>1&&b.list.every(f=>Array.isArray(f)&&f.length===11&&f.every(Number.isFinite))?b:null
});
function saveSettings(){save('settings',{paint:paintIndex,track:trackIndex,ghost:showGhost,touch,motion})}
function settingsUI(){
 document.body.classList.toggle('touchOn',touch);
 by('touchSetting').checked=touch;by('motionSetting').checked=!motion;by('ghostSetting').checked=showGhost;
 show('touch',touch);
 textIn('saveInfo',writeOK?'Best times and replays are saved in this browser.':'Browser storage is unavailable. Records last until you close this tab.');
}
function settingsChange(){showGhost=by('ghostSetting').checked;motion=!by('motionSetting').checked;touch=by('touchSetting').checked;saveSettings();settingsUI();dirty=true}
['ghostSetting','motionSetting','touchSetting'].forEach(id=>by(id).addEventListener('change',settingsChange));
let scene='boot',returnTo='home',beforePause='race',replayFrom='home',dirty=true,worldTime=0,last=0,buf=0,count=0,guideFocus=null;
let run=null,replay=null,spinAngle=6,autoSpin=false,zoom=1,drag=null,move=0,mouse=0,shown=0;
let pending=false,screenWidth=0,screenHeight=0,toastTimer,busySpin=0,loadCount=0,debt=0,roadDetail=0;
const pressed=new Set(),fingers=new Map(),cached={};
const getTrack=()=>routeAt(trackIndex);
function imageLoad(key){
 if(A[key])return Promise.resolve(A[key]);
 if(cached[key])return cached[key];
 return cached[key]=new Promise((resolve,reject)=>{
  const im=new Image();
  im.onload=async()=>{try{await im.decode()}catch{} A[key]=im;resolve(im)};
  im.onerror=()=>{delete cached[key];reject(new Error('Asset '+key))};
  im.src='data:image/webp;base64,'+pack[key];
 })
}
function cars(n){return Array.from({length:17},(_,i)=>n+'_car'+(i-8)*3)}
function spins(n){return Array.from({length:48},(_,i)=>n+'_spin'+i)}
function batch(keys){return Promise.all(keys.map(imageLoad))}
function freeSpin(n){
 for(let key of spins(n)){
  delete A[key];delete cached[key]
 }
}
function notice(message,span=1850){textIn('notices',message);clearTimeout(toastTimer);toastTimer=setTimeout(()=>textIn('notices',''),span)}
function resize(){
 const w=game.clientWidth||innerWidth,h=game.clientHeight||innerHeight;
 const maxPixels=detail===2?465000:detail===1?831000:2260000;
 const ratio=min(window.devicePixelRatio||1,2,2170/w,1520/h,sqrt(maxPixels/(w*h)));
 screenWidth=w;screenHeight=h;
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 useScreen(cx,canvas.width,canvas.height);
 dirty=true
}
function clearKeys(){
 pressed.clear();fingers.clear();all('#touch button').forEach(b=>b.classList.remove('pressed'))
}
function setMode(next){
 scene=next;game.dataset.mode=next;
 if(next==='home'||next==='garage'||next==='inspection'){
   if(detail){detail=0;resize()}
 }else if(next==='replay'||next==='count'||next==='race'){
   loadCount=debt=0;
   if(detail!==roadDetail){detail=roadDetail;resize()}
 }
 dirty=true;last=performance.now();buf=0;
 const driving=next==='race'||next==='count',pop=['pause','guide','finish'].includes(next),paused=next==='pause'||next==='guide'&&returnTo==='pause';
 show('boot',next==='boot');show('home',next==='home'||next==='guide'&&returnTo==='home');
 show('util',next==='home'||next==='garage');
 show('inspection',next==='inspection');show('garage',next==='garage'||next==='guide'&&returnTo==='garage');
 show('drive',driving||paused);show('theater',next==='replay');show('veil',pop);
 show('pauseMenu',next==='pause');show('guide',next==='guide');show('finish',next==='finish');
 if(!driving)clearKeys();
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 ['home','drive','garage','util'].forEach(k=>by(k).inert=pop);
 if(pop){
   const dialog=by(next==='pause'?'pauseMenu':next);dialog.scrollTop=0;
   by(next==='pause'?'continue':next==='finish'?'again':'controlsClose').focus({preventScroll:true})
 }
 if(next==='count')clearKeys();
 if(next==='home')refreshMenu();
 textIn('notices','')
}
async function switchTo(target,keys=[]){
 if(pending)return;
 pending=true;
 const timer=setTimeout(()=>notice('Loading…',4000),285);
 try{
   await batch(keys);
   const useMotion=motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   const wipe=by('wipe');wipe.classList.remove('run');
   if(useMotion){void wipe.offsetWidth;wipe.classList.add('run');await new Promise(r=>setTimeout(r,222))}
   clearTimeout(timer);target();
 }catch(err){console.error(err);notice('Could not load this view. Reopen the complete game file.')}
 finally{clearTimeout(timer);pending=false}
}
function refreshMenu(){
 all('.course').forEach((b,i)=>{
   b.setAttribute('aria-pressed',i===trackIndex);
   const r=records[i],node=b.querySelector('.badge');
   if(r){
     const rank=place(routes[i],r.time);
     node.innerHTML=(awards[rank]||'Best')+'<b>'+format(r.time)+'</b>';
     node.style.color=['#ffd589','#c1d9e9','#f9aa84'][rank]||'#e2eaf3';
   }else node.textContent='';
 });
 dirty=true
}
function selectTrack(n){
 if(pending||scene!=='home')return;
 trackIndex=rem(n,3);saveSettings();refreshMenu()
}
function makeCourses(){
 const nav=by('courses');
 for(let i=0;i<3;i++){
   const t=routeAt(i),btn=document.createElement('button');
   btn.className='course';btn.type='button';
   btn.innerHTML='<span class="preview"><canvas width="314" height="170" aria-hidden="true"></canvas></span><span class="courseInfo"><strong>'+t.name+'</strong><span class="small">'+(t.length/1000).toFixed(1)+' km · '+t.level+'</span></span><span class="badge"></span>';
   nav.append(btn);btn.onclick=()=>selectTrack(i);
   const thumb=btn.querySelector('canvas'),gg=thumb.getContext('2d');
   useScreen(gg,314,170);
   sky(t,141,219,129,-.04,0);
   rect(0,141,314,29,t.dirt);
   poly(t.road,0,170,150,140,168,140,292,170);
   line(22,169,151,140,2,t.hue);line(253,169,167,140,2,t.hue)
 }
 useScreen(cx,canvas.width,canvas.height);
 refreshMenu()
}
function setupPaint(){
 names.forEach((name,i)=>{
  const btn=document.createElement('button');btn.className='swatch';btn.title=name;btn.setAttribute('aria-label',name);
  btn.style.setProperty('--c',['#f8f4e6','#213444','#ffb831'][i]);btn.style.setProperty('--s',['#fe6022','#0ee5f0','#21212a'][i]);
  btn.onclick=()=>changePaint(i);
  by('swatches').append(btn)
 })
}
function paintUI(){
 by('garage').classList.toggle('zooming',zoom>1.04);
 all('.swatch').forEach((n,i)=>n.setAttribute('aria-pressed',i===paintIndex));textIn('paintname',names[paintIndex]);
 by('zoomOut').disabled=zoom<=.801;by('zoomIn').disabled=zoom>=1.279;
 by('spin').setAttribute('aria-pressed',autoSpin);
 by('turntable').setAttribute('aria-valuenow',rem(Math.round(spinAngle),48)*7.5);
 dirty=true;
}
async function changePaint(i){
 i=rem(i,3);if(paintIndex===i||pending||scene!=='garage')return;
 let n=++busySpin;
 const prev=paintIndex;
 try{
  await batch([...spins(i),i+'_hero']);
  if(n!==busySpin||scene!=='garage'){if(i!==paintIndex)freeSpin(i);return}
  paintIndex=i;paintUI();saveSettings();freeSpin(prev);batch(cars(i)).catch(()=>{})
 }catch{notice('Paint could not be loaded.')}
}
function openGarage(){
 const i=paintIndex;
 switchTo(()=>{spinAngle=6;autoSpin=false;zoom=1;setMode('garage');paintUI()},spins(i));
}
function menu(){
 busySpin++;autoSpin=false;drag=null;
 switchTo(()=>{setMode('home');run=null;replay=null;resize()},[paintIndex+'_hero'])
}
function rotate(v){spinAngle=rem(v,48);autoSpin=false;paintUI()}
function resizeCar(v){zoom=clamp(zoom+v,.8,1.28);paintUI()}
function capture(){
 const prev=[g,W,H],out=document.createElement('canvas');
 out.width=2560;out.height=1440;
 try{
  useScreen(out.getContext('2d'),out.width,out.height);
  studio(getTrack(),paintIndex,worldTime,spinAngle,0,min(zoom,1.15),true);
  out.toBlob(blob=>{
   if(!blob){notice('Could not create the photo.');return}
   const ref=URL.createObjectURL(blob),a=document.createElement('a');a.href=ref;a.download='Dustshift-'+getTrack().name.replaceAll(' ','')+'-'+names[paintIndex]+'.png';a.click();
   setTimeout(()=>URL.revokeObjectURL(ref),8000);
   notice('Photo ready · 2560 × 1440')
  },'image/png')
 }finally{useScreen(...prev)}
}
const ring=by('turntable');
ring.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,angle:spinAngle};ring.setPointerCapture(e.pointerId);rotate(spinAngle)};
ring.onpointermove=e=>{if(drag&&e.pointerId===drag.id)rotate(drag.angle+(e.clientX-drag.x)*58/screenWidth)};
ring.onlostpointercapture=()=>drag=null;
ring.onwheel=e=>{e.preventDefault();if(e.deltaY)resizeCar(-Math.sign(e.deltaY)*.08)};
function openHelp(){
 if(pending)return;
 returnTo=scene;settingsUI();setMode('guide');show('demo',returnTo==='home')
}
function closeHelp(){setMode(returnTo)}
function pause(){
 if(scene!=='race'&&scene!=='count')return;
 beforePause=scene;textIn('pauseTrack',run.track.name+'  /  '+format(run.time));setMode('pause')
}
function resume(){setMode(beforePause);buf=0}
function start(){
 const idx=trackIndex,t=getTrack(),prev=opponents?opponents[idx]:records[idx];
 const keys=[...cars(paintIndex),...(prev?cars(prev.color):[])];
 switchTo(()=>{
  run=new Run(t,paintIndex,prev);count=2.58;setMode('count');
  textIn('routeName',t.name);textIn('bestName',opponents?'Rival':prev?'Best':'Gold');textIn('bestTime',format(prev?.time||t.zones[0]));
  by('launchTip').innerHTML='<kbd>A</kbd> <kbd>D</kbd> Steer &nbsp; <kbd>Space</kbd> Boost &nbsp; <kbd>R</kbd> Rewind';
  hud();dirty=true
 },keys)
}
function results(){
 const t=run.track,old=records[t.id],win=!old||old.time>run.time,rank=place(t,run.time);
 if(win){
  records[t.id]=run.tape;
  if(!save('record.'+t.id,run.tape))setTimeout(()=>notice('Session best only. Browser storage is unavailable.',3700),100);
 }
 textIn('finTitle',win?(old?'New best':'Trial complete'):'Finish');
 textIn('official',format(run.time));textIn('rank',rank<0?'Unranked':awards[rank]);
 by('rank').style.color=['#ffd589','#c1d9e9','#ffbb98'][rank]||'#c7cedc';
 if(opponents){
   const lead=opponents[t.id].time-run.time;
   textIn('summary',t.name+' · '+(abs(lead)<.0005?'Tied with rival':abs(lead).toFixed(3)+' s '+(lead>0?'ahead of':'behind')+' rival'));
 }else textIn('summary',t.name+' · '+(rank===0?'Gold secured.':format(t.zones[rank<0?2:rank-1])+' for '+awards[rank<0?2:rank-1]));
 textIn('maxSpeed',Math.round(run.p.top*3.6)+' km/h');textIn('catches',run.p.pads+' / '+t.charges.length);
 textIn('prevBest',old?format(old.time):'—');
 textIn('nextLabel','Next · '+routes[(t.id+1)%3].name);
 setMode('finish')
}
function watch(tape,demo=false){
 const from=demo?'home':'finish';
 switchTo(()=>{
 replayFrom=from;
 replay={tape,sec:0,angle:0,rate:1,play:true};
 by('scrub').max=tape.time;by('scrub').value=0;textIn('replayTitle',(demo?(opponents?'Rival':'Demo'):'Replay')+' / '+routes[tape.route].name);
 setMode('replay');syncMovie()
 },cars(tape.color))
}
function demonstrate(){
 if(opponents)return watch(opponents[trackIndex],true);
 const t=getTrack(),demo=new Run(t,paintIndex);
 while(!demo.done)demo.tick(driver(t,demo.p));
 watch(demo.tape,true)
}
function syncMovie(){
 let r=replay;
 by('playPause').innerHTML=icon(r.play?'pause':'play');textIn('rate',r.rate+'×');
 textIn('cameraLabel',['Chase','Close','Wide','Road'][r.angle]);
 dirty=true
}
function toggleMovie(){
 if(replay.sec>=replay.tape.time)replay.sec=0;
 replay.play=!replay.play;syncMovie()
}
function angleNext(){replay.angle=(replay.angle+1)%4;syncMovie()}
function rateNext(){let steps=[.5,1,1.5,2];replay.rate=steps[(steps.indexOf(replay.rate)+1)%steps.length];syncMovie()}
function replayBack(){const f=replayFrom;setMode(f);replay=null}
by('scrub').oninput=()=>{if(replay){replay.sec=Number(by('scrub').value);dirty=true}};
function renderMovie(dt){
 const r=replay;
 if(r.play){
   r.sec=min(r.tape.time,r.sec+dt*r.rate);
   if(r.sec>=r.tape.time){r.play=false;syncMovie()}
 }
 const t=routeAt(r.tape.route),p=sample(r.tape,r.sec);
 const views=[{},{follow:.72,rise:.973,lens:1.05},{follow:1.38,rise:1.29,lens:.9},{follow:.63,rise:.64,nocar:true}];
 highway(t,p,r.tape.color,r.sec,views[r.angle]);
 textIn('replayTime',format(r.sec).slice(0,5)+' / '+format(r.tape.time).slice(0,5));
 by('scrub').value=r.sec
}
function hud(){
 const p=run.p,t=run.track;
 textIn('clock',format(run.time));textIn('speed',Math.floor(p.v*3.6));textIn('distance',max(0,(t.length-p.s)/1000).toFixed(2)+' km');
 textIn('percent',Math.round(p.power*100)+'%');textIn('rewindTime',(run.rewind/RATE).toFixed(1)+' s');
 widthOf('progress',p.s/t.length);widthOf('charge',p.power);widthOf('reserve',run.rewind/REWIND);
 let rev=run.reversing;
 let call=rev?'Rewind':count>0?Math.ceil(count):run.time<.68?'GO':'';
 textIn('call',call);by('call').classList.toggle('reverse',rev);
 let gate=run.splits.at(-1),delta=gate?.delta||0;
 let split='',color='#e4fcff';
 if(!rev&&gate&&run.time-gate.time<2.25){
   split='Sector '+run.splits.length+'  ·  '+(delta>0?'+':'−')+abs(delta).toFixed(2)+' s';
   color=delta<=0?'#77fff9':'#ffb591'
 }else if(!rev&&p.flash>.081){
   split='Boost pad  '+p.pads+' / '+t.charges.length;color='#89ffff'
 }else if(!rev&&p.edge>.38){
   split='Off line';color='#ffb380'
 }else if(run.rewind===0&&down('KeyR')){
   split='Rewind empty'
 }
 textIn('split',split);by('split').style.color=color;
 show('launchTip',run.time<4&&!touch);
}
function renderRun(){
 const p=run.p,opts={reverse:run.reversing};
 if(showGhost&&run.best&&run.time>0&&run.time<run.best.time){
    opts.ghost=sample(run.best,run.time);opts.ghostColor=run.best.color;opts.ghostLabel=opponents?'RIVAL':'BEST';
 }
 if(count>0&&motion){opts.lens=1+.28*ease(count/2.58);opts.follow=1-.18*ease(count/2.58);opts.rise=1-.206*ease(count/2.58)}
 highway(run.track,p,run.color,run.time,opts)
}

const down=k=>pressed.has(k)||[...fingers.values()].includes(k);
function controls(){
 return {steer:+(down('ArrowRight')||down('KeyD'))-+(down('ArrowLeft')||down('KeyA')),brake:down('KeyS')||down('ArrowDown'),boost:down('Space'),back:down('KeyR')}
}
for(const b of all('#touch button')){
 b.onpointerdown=e=>{
   e.preventDefault();b.setPointerCapture(e.pointerId);fingers.set(e.pointerId,b.dataset.key);b.classList.add('pressed')
 };
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{
   fingers.delete(e.pointerId);
   if(![...fingers.values()].includes(b.dataset.key))b.classList.remove('pressed')
 };
 b.oncontextmenu=e=>e.preventDefault()
}
async function full(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();else await game.requestFullscreen();
 }catch{notice('Open the game in its own tab for fullscreen.')}
}
if(!document.fullscreenEnabled)show('fullscreen',false);
document.onfullscreenchange=()=>{
 by('fullscreen').innerHTML=icon(document.fullscreenElement?'exitfull':'full');
 by('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen');resize()
};
function driveKeys(e){
 if(e.ctrlKey||e.altKey||e.metaKey||pending||scene==='boot')return;
 const k=e.code,active=document.activeElement;
 if(scene==='inspection'){
    if(k==='Tab'||(['INPUT','SELECT'].includes(active.tagName)&&k!=='Escape')||(active.tagName==='BUTTON'&&(k==='Space'||k==='Enter')))return;
    e.preventDefault();inspectKey(k);return
 }
 if(k==='Tab'&&['guide','pause','finish'].includes(scene)){
   let nodes=all('#veil button:not([disabled]),#veil input').filter(el=>el.getClientRects().length);
   if(e.shiftKey&&active===nodes[0]){e.preventDefault();nodes.at(-1).focus()}
   else if(!e.shiftKey&&active===nodes.at(-1)){e.preventDefault();nodes[0].focus()}
   return
 }
 if((k==='Space'||k==='Enter')&&['BUTTON','INPUT'].includes(active.tagName)&&!['count','race'].includes(scene))return;
 if(k==='KeyF'&&!e.repeat){e.preventDefault();full();return}
 if(scene==='race'||scene==='count'){
   if(k==='Escape'||k==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
   if(['KeyR','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowDown','Space'].includes(k)){e.preventDefault();pressed.add(k)}
   return
 }
 if(e.repeat&&!['ArrowLeft','ArrowRight','Minus','Equal'].includes(k))return;
 let direction=k==='ArrowLeft'||k==='KeyA'?-1:k==='ArrowRight'||k==='KeyD'?1:0;
 if(k==='Escape'){
   if(scene==='garage')menu();if(scene==='guide')closeHelp();else if(scene==='pause')resume();else if(scene==='finish')menu();else if(scene==='replay')replayBack()
 }else if(scene==='home'){
  if(direction){if(active.classList.contains('course'))active.blur();selectTrack(trackIndex+direction)}
  if(k==='Enter'||k==='Space'){e.preventDefault();start()}
  if(k==='KeyG')openGarage();if(k==='KeyC'||k==='Slash')openHelp();
  if(k==='KeyV')demonstrate();
  if(['Digit1','Digit2','Digit3'].includes(k))selectTrack(Number(k.at(-1))-1)
 }else if(scene==='garage'){
  if(direction){e.preventDefault();rotate(spinAngle+direction)}
  if(k==='KeyX')viewModel();
  if(k==='KeyG')menu();if(k==='Minus'||k==='Equal')resizeCar(k==='Minus'?-.08:.08);
  if(k==='Space'){e.preventDefault();autoSpin=!autoSpin;paintUI()}
  if(['Digit1','Digit2','Digit3'].includes(k))changePaint(Number(k.at(-1))-1)
 }else if(scene==='replay'){
   if(k==='Space'){e.preventDefault();toggleMovie()}
   if(direction&&active!==by('scrub')){replay.sec=clamp(replay.sec+direction*3,0,replay.tape.time);dirty=true}
   if(k==='KeyC')angleNext()
 }
}
window.addEventListener('keydown',driveKeys);
window.addEventListener('keyup',e=>pressed.delete(e.code));
function focusLost(){
 clearKeys();
 if(scene==='race'||scene==='count')pause();
 if(scene==='replay'&&replay.play){replay.play=false;syncMovie()}
}
window.addEventListener('blur',focusLost);
document.addEventListener('visibilitychange',()=>{if(document.hidden)focusLost();last=performance.now()});
window.addEventListener('resize',resize);
window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&scene==='home')move=e.clientX/screenWidth*2-1});
for(const [id,fn] of Object.entries({
 start,garageOpen:openGarage,controlsOpen:openHelp,controlsClose:closeHelp,garageBack:menu,fullscreen:full,demo:demonstrate,
 zoomOut:()=>resizeCar(-.12),zoomIn:()=>resizeCar(.12),spin:()=>{autoSpin=!autoSpin;paintUI()},photo:capture,pause,continue:resume,
 retry:start,leave:menu,guidePaused:openHelp,again:start,watch:()=>watch(run.tape),next:()=>{trackIndex=(trackIndex+1)%3;saveSettings();start()},exit:menu,
 replayBack,playPause:toggleMovie,angles:angleNext,rate:rateNext
}))click(id,fn);
function frame(now){
 requestAnimationFrame(frame);
 const dt=clamp((now-last)/1000,0,.22);last=now;if(document.hidden)return;
 if(scene==='inspection'){drawModel(now,dt);return}
 if((scene==='race'||scene==='count'||(scene==='replay'&&replay.play))&&detail<2&&dt>0){
    if(++loadCount>4)debt+=clamp(dt,0,.076);
    if(loadCount>=24){
       if(debt/20>(detail?.044:.032)){roadDetail=++detail;resize()}
       loadCount=debt=0;
    }
 }
 if(scene==='count'||scene==='race'){
   if(count>0){
     count=max(0,count-dt);
     if(count<=0){scene='race';game.dataset.mode=scene}
   }else{
     buf+=dt;const inp=controls();
     while(buf>=1/RATE&&!run.done){run.tick(inp);buf-=1/RATE}
   }
   renderRun();hud();
   if(run.done)results();
   return
 }
 if(scene==='replay'){if(replay.play||dirty)renderMovie(dt);dirty=false;return}
 if(scene==='home'||scene==='garage'){
   if(motion)worldTime+=dt;
   if(scene==='garage'&&autoSpin){let a=Math.round(spinAngle);spinAngle=rem(spinAngle+dt*6.9,48);if(a!==Math.round(spinAngle))paintUI()}
   if(!dirty&&(!motion||now-shown<32))return;
   shown=now;mouse=mix(mouse,move,.092);
 }else if(!dirty)return;
 dirty=false;
 if(scene==='pause'||scene==='finish'||scene==='guide'&&returnTo==='pause'){renderRun();return}
 if(scene==='home'||scene==='guide'&&returnTo==='home')studio(getTrack(),paintIndex,worldTime,-1,motion?mouse:0);
 if(scene==='garage'||scene==='guide'&&returnTo==='garage')studio(getTrack(),paintIndex,worldTime,spinAngle,0,zoom);
}
async function boot(){
 resize();settingsUI();setupPaint();
 const foreground=Object.keys(pack).filter(k=>!k.includes('_spin')&&!k.includes('_car')&&(!k.includes('_hero')||k===paintIndex+'_hero'));
 foreground.push(...cars(paintIndex));
 let done=0;
 try{
   await Promise.all(foreground.map(k=>imageLoad(k).then(()=>widthOf('loaded',++done/foreground.length))));
   await document.fonts.ready;
   makeCourses();saveSettings();setMode('home');
   requestAnimationFrame(frame)
 }catch(e){textIn('bootMsg','Unable to load the game. Reopen the full file in Firefox or Chrome.');console.error(e)}
}

