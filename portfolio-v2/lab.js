(() => {
'use strict';
const $=id=>document.getElementById(id),app=$('app'),viewport=$('viewport'),hotspots=$('hotspots'),card=$('access-card');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, wait=ms=>new Promise(r=>setTimeout(r,reduced?0:ms));
const spots=[
{id:'about',title:'About me',p:[-1.29,1.395,-3.27],size:[1.20,.66,.12]},
{id:'hexapod',title:'JetHexa robotics research',p:[-4.62,1.60,-7.46],size:[2.1,.75,1.6]},
{id:'pcb',title:'RP2040 sensor board',p:[-2.25,1.63,-7.10],size:[1.15,.50,1]},
{id:'rover',title:'Autonomous rover',p:[0,1.78,-7.32],size:[1.55,1.0,1.45]},
{id:'daylight',title:'Daylight harvesting',p:[2.30,1.63,-7.10],size:[1.34,.72,.65]},
{id:'vision',title:'Gesture controlled turret',p:[-.98,2.41,-9.35],size:[.83,.80,.80]},
{id:'occupancy',title:'Occupancy lighting',p:[4.61,1.63,-7.46],size:[1.1,.80,.70]},
{id:'awards',title:'Achievements and certifications',p:[5.84,2.15,-5.78],size:[.12,1.15,3.7]},
{id:'leadership',title:'Leadership',p:[-5.84,2.15,-5.78],size:[.12,1.15,3.7]},
{id:'connect',title:'Connect',p:[-5.84,2.15,-8.3],size:[.12,.81,1.3]}
];
window.labSpots=spots;
let entered=false,entering=false,loaded=false,drag=null,lastDrag=0,selected=null,hovered=null,hintTimer;
let edgePointer=null,edgeRAF=0,edgeLast=0,edgeMoving=false;
const cursor=$('cursor'),entry=document.querySelector('.entry-ui');
const renderer=()=>window.liveLab?.inside?{project:p=>window.liveLab.projectWorld(p),look:(...a)=>window.liveLab.look(...a),finish:()=>window.liveLab.finish()}:window.labPanorama;
const asset=name=>'./assets/portal/'+(name.endsWith('.jpg')?'hd-':'')+name+(name==='manifest.json'?'?v=inspection1':'');
let manifestPromise;
window.labAssets=()=>manifestPromise??=(fetch('./assets/showcase/room-manifest.json?v=showcase2').then(r=>{if(!r.ok)throw Error('Asset manifest unavailable');return r.json()}).catch(e=>{manifestPromise=null;throw e}));
for(const name of ['entrance-mid.jpg','entrance-open.jpg']){const image=new Image();image.src=asset(name);}
for(const spot of spots){
 const el=document.createElement('button');el.className='spot';el.type='button';el.hidden=true;el.setAttribute('aria-label',spot.title);el.dataset.id=spot.id;el.innerHTML='<span aria-hidden="true"></span>';el.firstElementChild.textContent=spot.title;spot.el=el;hotspots.append(el);
 el.addEventListener('pointerenter',()=>{if(!drag){hovered=spot;cursor.classList.add('hover');}});
 el.addEventListener('pointerleave',()=>{if(hovered===spot){hovered=null;cursor.classList.remove('hover');}});
 el.addEventListener('click',e=>{if(Date.now()-lastDrag<280)return;e.stopPropagation();select(spot);cursor.classList.remove('hover','click');void cursor.offsetWidth;cursor.classList.add('click');setTimeout(()=>cursor.classList.remove('click'),350);});
}
function updateHotspots(){
 if(!entered)return;
 const r=renderer(),live=window.liveLab?.inside,phase=app.dataset.phase,w=viewport.clientWidth,h=viewport.clientHeight;if(!r?.project)return;
 for(const spot of spots){
  if(phase==='story'||phase==='case'||(phase==='gallery'&&!['awards','leadership','connect'].includes(spot.id))){if(!spot.el.hidden)spot.el.hidden=true;continue;}
  const c=r.project(spot.p);if(!c){if(!spot.el.hidden)spot.el.hidden=true;continue;}
  let bw,bh;
  if(live){const top=r.project([spot.p[0],spot.p[1]+spot.size[1]/2,spot.p[2]]),scale=top?Math.abs(top.y-c.y)*2/spot.size[1]:h/(c.depth*1.4);
   bw=Math.min(w*.40,Math.max(36,scale*Math.max(spot.size[0],spot.size[2]*.83)));bh=Math.min(h*.35,Math.max(34,scale*spot.size[1]));
  }else{const points=[];for(const a of [-.5,.5])for(const b of [-.5,.5])for(const d of [-.5,.5]){const q=r.project(spot.p.map((v,i)=>v+spot.size[i]*[a,b,d][i]));if(q)points.push(q);}
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);bw=Math.min(w*.4,Math.max(39,(Math.max(...xs,c.x)-Math.min(...xs,c.x))*.9));bh=Math.min(h*.35,Math.max(37,(Math.max(...ys,c.y)-Math.min(...ys,c.y))*.92));
  }
  const visible=c.x+bw/2>4&&c.x-bw/2<w-4&&c.y+bh/2>4&&c.y-bh/2<h-4;
  if(spot.el.hidden===visible)spot.el.hidden=!visible;if(!visible)continue;
  const width=Math.round(bw),height=Math.round(bh),x=Math.round(c.x-bw/2),y=Math.round(c.y-bh/2);
  const prev=spot.screen||{};
  if(width!==prev.w)spot.el.style.width=width+'px';if(height!==prev.h)spot.el.style.height=height+'px';
  if(x!==prev.x||y!==prev.y)spot.el.style.transform='translate3d('+x+'px,'+y+'px,0)';
  const z=Math.max(1,Math.min(100,100-Math.round(c.depth*6)));if(z!==prev.z)spot.el.style.zIndex=String(z);
  spot.screen={x,y,w:width,h:height,z};
 }
}
function select(spot){window.studio?.openSpot(spot.id);}
function closePanel(){}
function hideHint(){clearTimeout(hintTimer);app.classList.remove('show-hint');}
function showHint(){app.classList.add('show-hint');}
function finishLoading(){if(loaded)return;loaded=true;setTimeout(()=>$('loading').classList.add('done'),200);}
const walk=$('walk-video');
let walkReady=false, walkLoad=null;
function prepareWalk(){
 if(walkReady)return Promise.resolve(true);if(walkLoad)return walkLoad;
 walkLoad=(async()=>{try{
   const m=await fetch('./assets/portal/walk-manifest.json?v=1').then(r=>{if(!r.ok)throw Error('Entrance film unavailable');return r.json()});
   const data=await Promise.all(m.parts.map(f=>fetch('./assets/portal/'+f).then(r=>{if(!r.ok)throw Error('Entrance film part unavailable');return r.arrayBuffer()})));
   return await new Promise((resolve,reject)=>{walk.addEventListener('loadeddata',()=>{walkReady=true;resolve(true)},{once:true});walk.addEventListener('error',reject,{once:true});walk.src=URL.createObjectURL(new Blob(data,{type:'video/mp4'}));walk.load();setTimeout(()=>{if(!walkReady)reject(Error('Entrance film timed out'))},12000)});
 }catch(e){console.warn(e);walkLoad=null;return false}})();return walkLoad;
}
window.addEventListener('DOMContentLoaded',()=>{Promise.race([window.studio?.prepareLive?.()||Promise.resolve(null),wait(7000)]).finally(finishLoading);});setTimeout(finishLoading,8000);
function playScan(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const audio=new C();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(660,audio.currentTime);o.frequency.exponentialRampToValueAtTime(920,audio.currentTime+.11);g.gain.setValueAtTime(0,audio.currentTime);g.gain.linearRampToValueAtTime(.035,audio.currentTime+.025);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);o.connect(g);g.connect(audio.destination);o.start(audio.currentTime);o.stop(audio.currentTime+.18);setTimeout(()=>audio.close(),700);}catch{}}
async function enter(){
 if(entering||entered)return;entering=true;card.disabled=true;const r=card.getBoundingClientRect(),scale=Math.max(innerWidth/1008,innerHeight/630),reader=window.liveLab?.projectWorld([2.78,1.27,.57])||{x:Math.min(innerWidth-20,Math.max(20,innerWidth/2+(856-504)*scale)),y:innerHeight/2+(355-315)*scale};
 app.style.setProperty('--scan-x',(reader.x-r.left-r.width/2)+'px');app.style.setProperty('--scan-y',(reader.y-r.top-r.height/2)+'px');app.style.setProperty('--reader-x',reader.x+'px');app.style.setProperty('--reader-y',reader.y+'px');
 app.classList.add('scanning');$('scan-status').innerHTML='<i></i> Scanning card…';playScan();await wait(720);
 app.classList.add('granted');$('scan-status').innerHTML='<i></i> Access granted';$('scan-status').classList.add('success');await wait(220);
 app.classList.add('opening');
 let live=false;try{const view=await Promise.race([window.studio.prepareLive(),wait(8000).then(()=>null)]);if(view){app.classList.add('walking');live=await window.studio.enterLive();}}catch(e){console.warn('Live entrance unavailable',e);}
 if(!live&&!reduced){
   await wait(250);app.classList.add('opened');await wait(400);app.classList.add('walking');await wait(600);
 }
 if(!live){app.classList.remove('lab-live');$('gallery-canvas').classList.remove('active');try{await window.labPanorama.activate();}catch(e){
   console.warn(e);try{await window.labPanorama.activate();}catch(e){
     app.classList.remove('scanning','opening','opened','walking','granted','cinematic');
     card.disabled=false;entering=false;$('scan-status').textContent='Room could not load. Scan to retry.';return;
   }
 }
 }
 app.classList.remove('cinematic');
 entered=true;app.dataset.mode='tour';entry.inert=true;hotspots.inert=false;app.classList.remove('scanning','opening','opened','walking','granted');entering=false;
 updateHotspots();showHint();window.studio?.onEnter();$('live-status').textContent='Inside the lab. Scroll down for the guided tour, drag to look around, or click an exhibit.';
}
card.addEventListener('click',enter);
if(new URLSearchParams(location.search).get('inside')==='1'){window.addEventListener('DOMContentLoaded',async()=>{entering=true;card.disabled=true;try{const live=await window.studio.enterLive(true);if(!live)await window.labPanorama.activate();app.dataset.mode='tour';entry.inert=true;hotspots.inert=false;entered=true;entering=false;updateHotspots();showHint();window.studio?.onEnter();}catch{entered=false;entering=false;card.disabled=false;$('scan-status').textContent='Scan to load the room';}});}
window.labUI={get entered(){return entered},get entering(){return entering},get recentDrag(){return Date.now()-lastDrag<280},updateHotspots,closePanel,select,spots,resetEdge(){edgePointer=null;window.liveLab?.hoverLook(0,0,false);}};
function look(dx,dy){renderer()?.look?.(dx,dy);}
viewport.addEventListener('pointerdown',e=>{
 if(!entered||entering||e.button!==0||e.target.closest('.header,a')||(e.target.closest('#case-study')&&e.pointerType!=='touch')||e.target.closest('#case-study canvas')||(e.pointerType!=='touch'&&e.target.closest('button')&&!e.target.closest('.spot,.gallery-marker')))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,moved:false,scrollCopy:e.pointerType==='touch'?document.querySelector('#app[data-phase=case] #case-copy, #app[data-phase=story] #story-inner'):null,inCase:!!e.target.closest('#case-study'),overflow:0};
});
viewport.addEventListener('pointermove',e=>{
 if(cursor.classList.contains('hover')){cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px';}
 if(!drag||drag.id!==e.pointerId){
  const live=window.liveLab?.inside;
  if(entered&&!entering&&window.studio?.freeMode&&e.pointerType==='mouse'&&!e.target.closest('.spot,.header,button,a,#case-study')){
    if(live){window.liveLab.hoverLook(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1,true);edgePointer=null;}
    else{edgePointer={x:e.clientX,y:e.clientY};if(!edgeRAF)edgeRAF=requestAnimationFrame(edgeLook);}
  }else{edgePointer=null;if(live)window.liveLab.hoverLook(0,0,false);}
  return;
 }
 edgePointer=null;
 if(!drag.moved&&Math.hypot(e.clientX-drag.ox,e.clientY-drag.oy)<5)return;
 if(!drag.moved){drag.moved=true;const vertical=e.pointerType==='touch'&&Math.abs(e.clientY-drag.oy)>=Math.abs(e.clientX-drag.ox);
  if(vertical){drag.tourSwipe=true;}else if(drag.inCase||!window.studio?.freeMode){drag=null;return;}
  viewport.setPointerCapture(e.pointerId);viewport.classList.add('dragging');cursor.classList.remove('hover');
 }
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 if(drag.tourSwipe){const before=drag.scrollCopy?.scrollTop;const remainder=window.TourInput.readPanel(drag.scrollCopy,-dy);if(before!==drag.scrollCopy?.scrollTop)drag.readText=true;drag.overflow=remainder&&Math.sign(remainder)!==Math.sign(drag.overflow)?remainder:drag.overflow+remainder;}
 else look(dx,dy);
});
function stopDrag(e){if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;viewport.classList.remove('dragging');if(d.moved){lastDrag=Date.now();if(d.tourSwipe){if(e.type==='pointerup'&&!d.readText&&d.overflow>36)window.studio?.step(1);}else renderer()?.finish?.();}}

function edgeLook(now){edgeRAF=0;if(!edgePointer||!entered||entering||drag||!window.studio?.freeMode||reduced){if(edgeMoving){renderer()?.finish?.();edgeMoving=false;}edgeLast=0;return;}
 const dt=edgeLast?Math.min(40,now-edgeLast):16;edgeLast=now;const edge=Math.min(140,innerWidth*.12),vert=Math.min(90,innerHeight*.11);
 const ex=edgePointer.x<edge?(edge-edgePointer.x)/edge:edgePointer.x>innerWidth-edge?-(edgePointer.x-innerWidth+edge)/edge:0;
 const ey=edgePointer.y<vert?(vert-edgePointer.y)/vert:edgePointer.y>innerHeight-vert?-(edgePointer.y-innerHeight+vert)/vert:0;
 if(ex||ey){edgeMoving=true;look(ex*dt*.44,ey*dt*.30);edgeRAF=requestAnimationFrame(edgeLook);}else{if(edgeMoving)renderer()?.finish?.();edgeMoving=false;edgeLast=0;}
}
viewport.addEventListener('pointerup',stopDrag);viewport.addEventListener('pointercancel',stopDrag);viewport.addEventListener('lostpointercapture',stopDrag);viewport.addEventListener('pointerleave',()=>{edgePointer=null;window.liveLab?.hoverLook(0,0,false);cursor.classList.remove('hover');});
viewport.addEventListener('wheel',e=>{
 if(!entered||entering||e.ctrlKey)return;
 e.preventDefault();
 const dy=window.TourInput.normalizedDelta(e.deltaY,e.deltaMode,viewport.clientHeight);
 const dx=window.TourInput.normalizedDelta(e.deltaX,e.deltaMode,viewport.clientHeight);
 if(e.shiftKey||!dy)return;
 // Scroll visible text first, then send any remaining movement to the tour.
 // Native nested scrolling used to swallow the event at the bottom of a panel.
 const target=e.target instanceof Element?e.target.closest('.scroll-copy'):null;
 const visible=target||document.querySelector('#app[data-phase=case] #case-copy, #app[data-phase=story] #story-inner');
 const remaining=window.TourInput.readPanel(visible,dy);
 if(remaining)window.studio?.wheel(remaining);else window.studio?.blockWheel();
},{passive:false});
window.addEventListener('keydown',e=>{
 if(!entered||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){window.studio?.back();return;}
 if(e.target.closest('a,button,input,textarea')&&(e.key===' '||e.key==='Enter'))return;
 if(['PageDown','PageUp',' ','Home','End'].includes(e.key)||(window.studio?.inCase||app.dataset.phase==='story')&&['ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault();if(e.repeat)return;
  if(e.key==='Home')window.studio?.go(0);else if(e.key==='End')window.studio?.go(window.studio.lastStage);
  else{
   const dir=e.key==='PageUp'||e.key==='ArrowUp'||e.shiftKey?-1:1;
   const panel=document.querySelector('#app[data-phase=case] #case-copy, #app[data-phase=story] #story-inner');
   const amount=(e.key.startsWith('Arrow')?100:Math.max(180,viewport.clientHeight*.75))*dir;
   if(Math.abs(window.TourInput.readPanel(panel,amount))>8)window.studio?.step(dir);
  }return;
 }
 const d={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key];if(d&&window.studio?.freeMode){e.preventDefault();look(...d);renderer()?.finish?.();}
});
window.addEventListener('resize',updateHotspots);
})();
