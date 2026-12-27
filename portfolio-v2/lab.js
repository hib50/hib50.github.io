(() => {
'use strict';
const $=id=>document.getElementById(id),app=$('app'),viewport=$('viewport'),hotspots=$('hotspots'),card=$('access-card');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, wait=ms=>new Promise(r=>setTimeout(r,reduced?0:ms));
const spots=[
{id:'about',title:'About me',p:[0,1.30,-2.99],size:[2.5,.92,.12]},
{id:'rover',title:'Autonomous rover',p:[0,2.10,-6.16],size:[1.55,1.0,1.45]},
{id:'pcb',title:'RP2040 sensor board',p:[-1.63,1.75,-6.15],size:[.82,.50,1]},
{id:'daylight',title:'Daylight harvesting',p:[1.63,1.94,-6.38],size:[.85,.65,.65]},
{id:'occupancy',title:'Occupancy sensing',p:[5.35,1.43,-4.65],size:[.72,.80,.70]},
{id:'hand',title:'Robotic hand',p:[0,1.88,-8.69],size:[.85,1.25,.80]},
{id:'vision',title:'Gesture-controlled platform',p:[-1.45,1.42,-8.54],size:[.83,.80,.80]},
{id:'printers',title:'Fabrication',p:[-4.43,1.48,-6.62],size:[1.9,1.3,1.15]},
{id:'workshop',title:'Workshop',p:[-4.13,1.25,-8.86],size:[2.15,.75,.95]},
{id:'leadership',title:'Leadership',p:[4.03,1.30,-7.89],size:[1.0,.65,.20]},
{id:'awards',title:'Achievements & certifications',p:[4.88,2.15,-9.68],size:[1.47,.70,.20]},
{id:'connect',title:'Connect',p:[4.42,1.05,-7.44],size:[1,.30,.55]}
];
window.labSpots=spots;
let entered=false,entering=false,loaded=false,drag=null,lastDrag=0,selected=null,hovered=null,hintTimer;
let edgePointer=null,edgeRAF=0,edgeLast=0,edgeMoving=false;
const cursor=$('cursor'),entry=document.querySelector('.entry-ui');
const renderer=()=>window.labPanorama;
const asset=name=>'./assets/portal/'+(name.endsWith('.jpg')?'hd-':'')+name+(name==='manifest.json'?'?v=inspection1':'');
let manifestPromise;
window.labAssets=()=>manifestPromise??=(fetch('./assets/rebuild/room-manifest.json?v=reconstructed1').then(r=>{if(!r.ok)throw Error('Asset manifest unavailable');return r.json()}).catch(e=>{manifestPromise=null;throw e}));
for(const name of ['entrance-mid.jpg','entrance-open.jpg']){const image=new Image();image.src=asset(name);}
for(const spot of spots){
 const el=document.createElement('button');el.className='spot';el.type='button';el.hidden=true;el.setAttribute('aria-label',spot.title);el.dataset.id=spot.id;el.innerHTML='<span aria-hidden="true"></span>';el.firstElementChild.textContent=spot.title;spot.el=el;hotspots.append(el);
 el.addEventListener('pointerenter',()=>{if(!drag){hovered=spot;cursor.classList.add('hover');}});
 el.addEventListener('pointerleave',()=>{if(hovered===spot){hovered=null;cursor.classList.remove('hover');}});
 el.addEventListener('click',e=>{if(Date.now()-lastDrag<280)return;e.stopPropagation();select(spot);cursor.classList.remove('hover','click');void cursor.offsetWidth;cursor.classList.add('click');setTimeout(()=>cursor.classList.remove('click'),350);});
}
function updateHotspots(){
 if(!entered)return;
 const r=renderer(),w=viewport.clientWidth,h=viewport.clientHeight;if(!r?.project)return;
 for(const spot of spots){
  const c=r.project(spot.p);if(!c){spot.el.hidden=true;continue;}
  const points=[];for(const a of [-.5,.5])for(const b of [-.5,.5])for(const d of [-.5,.5]){
   const q=r.project(spot.p.map((v,i)=>v+spot.size[i]*[a,b,d][i]));if(q)points.push(q);
  }
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const bw=Math.min(w*.4,Math.max(39,(Math.max(...xs,c.x)-Math.min(...xs,c.x))*.90)),bh=Math.min(h*.35,Math.max(37,(Math.max(...ys,c.y)-Math.min(...ys,c.y))*.92));
  const visible=c.x+bw/2>4&&c.x-bw/2<w-4&&c.y+bh/2>4&&c.y-bh/2<h-4;
  spot.el.hidden=!visible;if(!visible)continue;Object.assign(spot.el.style,{left:(c.x-bw/2)+'px',top:(c.y-bh/2)+'px',width:bw+'px',height:bh+'px',zIndex:String(Math.max(1,Math.min(100,100-Math.round(c.depth*6))))});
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
window.labPanorama.prepare().catch(()=>{});prepareWalk();
finishLoading();
function playScan(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const audio=new C();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(660,audio.currentTime);o.frequency.exponentialRampToValueAtTime(920,audio.currentTime+.11);g.gain.setValueAtTime(0,audio.currentTime);g.gain.linearRampToValueAtTime(.035,audio.currentTime+.025);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);o.connect(g);g.connect(audio.destination);o.start(audio.currentTime);o.stop(audio.currentTime+.18);setTimeout(()=>audio.close(),700);}catch{}}
async function enter(){
 if(entering||entered)return;entering=true;card.disabled=true;const r=card.getBoundingClientRect(),scale=Math.max(innerWidth/1008,innerHeight/630),reader={x:Math.min(innerWidth-20,Math.max(20,innerWidth/2+(856-504)*scale)),y:innerHeight/2+(355-315)*scale};
 app.style.setProperty('--scan-x',(reader.x-r.left-r.width/2)+'px');app.style.setProperty('--scan-y',(reader.y-r.top-r.height/2)+'px');app.style.setProperty('--reader-x',reader.x+'px');app.style.setProperty('--reader-y',reader.y+'px');
 app.classList.add('scanning');$('scan-status').innerHTML='<i></i> Scanning card…';playScan();await wait(720);
 app.classList.add('granted');$('scan-status').innerHTML='<i></i> Access granted';$('scan-status').classList.add('success');await wait(220);
 app.classList.add('opening');
 if(!reduced){
   // A rendered camera flies through the opening portal, rather than scaling a still photograph.
   const ready=await Promise.race([prepareWalk(),wait(2800).then(()=>false)]);
   if(ready){
     app.classList.add('cinematic','walking');
     try{
       walk.currentTime=0;const finished=new Promise(resolve=>{walk.addEventListener('ended',resolve,{once:true});walk.addEventListener('error',resolve,{once:true});});
       await walk.play();await Promise.race([finished,wait(Math.min(Math.ceil((walk.duration||5)*1000),3000))]);walk.pause();
     }catch(e){console.warn(e);app.classList.remove('cinematic');app.classList.add('opened');await wait(850);}
   }else{await wait(300);app.classList.add('opened');await wait(550);app.classList.add('walking');await wait(900);}
 }
 try{await window.labPanorama.activate();}catch(e){
   console.warn(e);try{await window.labPanorama.activate();}catch(e){
     app.classList.remove('scanning','opening','opened','walking','granted','cinematic');
     card.disabled=false;entering=false;$('scan-status').textContent='Room could not load. Scan to retry.';return;
   }
 }
 app.classList.remove('cinematic');
 entered=true;app.dataset.mode='tour';entry.inert=true;hotspots.inert=false;app.classList.remove('scanning','opening','opened','walking','granted');entering=false;
 updateHotspots();showHint();window.studio?.onEnter();$('live-status').textContent='Inside the lab. Scroll for the guided tour, drag to look around, or click an exhibit.';
}
card.addEventListener('click',enter);
if(new URLSearchParams(location.search).get('inside')==='1'){entering=true;card.disabled=true;window.labPanorama.activate().then(()=>{app.dataset.mode='tour';entry.inert=true;hotspots.inert=false;entered=true;entering=false;updateHotspots();showHint();window.studio?.onEnter();}).catch(()=>{entered=false;entering=false;card.disabled=false;$('scan-status').textContent='Scan to load the room';});}
window.labUI={get entered(){return entered},get entering(){return entering},updateHotspots,closePanel,select,spots,resetEdge(){edgePointer=null;}};
function look(dx,dy){renderer()?.look?.(dx,dy);}
viewport.addEventListener('pointerdown',e=>{
 if(!entered||entering||e.button!==0||e.target.closest('.header,button,a,#case-study'))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,moved:false,scrollCopy:e.pointerType==='touch'?e.target.closest('.scroll-copy'):null};
});
viewport.addEventListener('pointermove',e=>{
 cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px';
 if(!drag||drag.id!==e.pointerId){if(entered&&!entering&&window.studio?.freeMode&&e.pointerType==='mouse'&&!e.target.closest('.spot,.header,button,a,#case-study')){edgePointer={x:e.clientX,y:e.clientY};if(!edgeRAF)edgeRAF=requestAnimationFrame(edgeLook);}else edgePointer=null;return;}
 edgePointer=null;
 if(!drag.moved&&Math.hypot(e.clientX-drag.ox,e.clientY-drag.oy)<5)return;
 if(!drag.moved){drag.moved=true;if(drag.scrollCopy&&drag.scrollCopy.scrollHeight>drag.scrollCopy.clientHeight+5&&Math.abs(e.clientY-drag.oy)>Math.abs(e.clientX-drag.ox)*1.4){drag.copyScroll=true;}else if(e.pointerType==='touch'&&Math.abs(e.clientY-drag.oy)>Math.abs(e.clientX-drag.ox)*1.4){drag.tourSwipe=true;}else window.studio?.free();viewport.setPointerCapture(e.pointerId);viewport.classList.add('dragging');cursor.classList.remove('hover');}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(drag.copyScroll)drag.scrollCopy.scrollTop-=dy;else if(!drag.tourSwipe)look(dx,dy);
});
function stopDrag(e){if(!drag||drag.id!==e.pointerId)return;if(drag.moved){lastDrag=Date.now();if(drag.copyScroll){}else if(drag.tourSwipe&&Math.abs(drag.y-drag.oy)>32)window.studio?.step(drag.y<drag.oy?1:-1);else renderer()?.finish?.();}drag=null;viewport.classList.remove('dragging');}
function edgeLook(now){edgeRAF=0;if(!edgePointer||!entered||entering||drag||!window.studio?.freeMode||reduced){if(edgeMoving){renderer()?.finish?.();edgeMoving=false;}edgeLast=0;return;}
 const dt=edgeLast?Math.min(40,now-edgeLast):16;edgeLast=now;const edge=Math.min(140,innerWidth*.12),vert=Math.min(90,innerHeight*.11);
 const ex=edgePointer.x<edge?(edge-edgePointer.x)/edge:edgePointer.x>innerWidth-edge?-(edgePointer.x-innerWidth+edge)/edge:0;
 const ey=edgePointer.y<vert?(vert-edgePointer.y)/vert:edgePointer.y>innerHeight-vert?-(edgePointer.y-innerHeight+vert)/vert:0;
 if(ex||ey){edgeMoving=true;look(ex*dt*.44,ey*dt*.30);edgeRAF=requestAnimationFrame(edgeLook);}else{if(edgeMoving)renderer()?.finish?.();edgeMoving=false;edgeLast=0;}
}
viewport.addEventListener('pointerup',stopDrag);viewport.addEventListener('pointercancel',stopDrag);viewport.addEventListener('pointerleave',()=>{edgePointer=null;cursor.classList.remove('hover');});
viewport.addEventListener('wheel',e=>{if(!entered||entering)return;if(e.target.closest('.scroll-copy')&&e.target.closest('.scroll-copy').scrollHeight>e.target.closest('.scroll-copy').clientHeight){const c=e.target.closest('.scroll-copy');if((e.deltaY>0&&c.scrollTop+c.clientHeight<c.scrollHeight-3)||(e.deltaY<0&&c.scrollTop>3))return;}
 e.preventDefault();if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.4){if(!window.studio?.inCase){window.studio?.free();look(-e.deltaX*.5,-e.deltaY*.35);renderer()?.finish?.();}return;}
 window.studio?.wheel(e.deltaY,e.deltaMode);
},{passive:false});
window.addEventListener('keydown',e=>{if(!entered)return;if(e.key==='Escape'){window.studio?.back();return;}if(e.target.closest('a,button,input,textarea')&&(e.key===' '||e.key==='Enter'))return;
 if(['PageDown','PageUp',' ','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home')window.studio?.go(0);else if(e.key==='End')window.studio?.go(6);else window.studio?.step(e.key==='PageUp'||e.shiftKey?-1:1);return;}
 const d={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key];if(d&&!window.studio?.inCase){e.preventDefault();window.studio?.free();look(...d);renderer()?.finish?.();}
});
window.addEventListener('resize',updateHotspots);
})();
