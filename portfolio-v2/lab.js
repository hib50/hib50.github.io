(() => {
'use strict';
const $=id=>document.getElementById(id),app=$('app'),viewport=$('viewport'),hotspots=$('hotspots'),card=$('access-card'),panel=$('project-panel');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, wait=ms=>new Promise(r=>setTimeout(r,reduced?0:ms));
const spots=[
{id:'about',title:'About me',p:[4.03,1.32,-7.89],size:[.96,.57,.18],desc:'A little about my background and interests.'},
{id:'connect',title:'Connect',p:[4.40,1.02,-7.43],size:[.96,.27,.55],desc:'Connect through my portfolio and GitHub.'},
{id:'pcb',title:'RP2040 board',p:[-3.53,1.23,-3.25],size:[1.2,.6,.9],route:1,desc:'Custom RP2040 motion and environmental sensing board. PCB layout, embedded electronics and sensor integration.',links:[['View project','../pcb.html']],image:'../rp2040-schematic.png'},
{id:'printers',title:'3D printing',p:[-4.43,1.48,-6.62],size:[1.9,1.3,1.15],route:2,desc:'My fabrication setup: CAD design, two Bambu Lab P1S printers, iterative part design and physical prototyping.'},
{id:'rover',title:'Autonomous rover',p:[0,1.08,-4.91],size:[1.28,.82,1.15],route:3,desc:'MTE 502 autonomous maze-solving rover. IMU heading feedback, ultrasonic and infrared sensing, local navigation, calibration and troubleshooting.',links:[['View project','../rover.html']],image:'../project-assets/rover-ir-array.jpg',kinetic:'./rover-experience.html'},
{id:'daylight',title:'Daylight harvesting',p:[4.24,1.53,-3.5],size:[1.36,1.05,.65],route:4,desc:'Controlled experiments on a sensor-driven 0–10 V lighting system, with embedded data acquisition and automated dimming.',links:[['View project','../daylight-harvesting.html']]},
{id:'occupancy',title:'Occupancy sensing',p:[5.35,1.43,-3.53],size:[.62,.78,.63],route:4,desc:'Motion-sensing and lighting-control validation, including PIR and microwave detection and comparative energy measurements.'},
{id:'hand',title:'Robotic hand',p:[0,1.65,-8.69],size:[.9,1.4,.8],route:5,desc:'Research into robotic hand mechanisms and grasp configurations, connecting mechanical design, actuation and control.',links:[['View project','../robotic-hand.html']]},
{id:'vision',title:'Vision-guided turret',p:[-1.45,1.38,-8.54],size:[.83,.88,.8],route:5,desc:'Computer vision, a Raspberry Pi, an Arduino and a pan-tilt mechanism for real-time targeting and motion control.',links:[['View project','../turret.html']]},
{id:'workshop',title:'Workshop',p:[-4.13,1.25,-8.86],size:[2.15,.75,.95],route:6,desc:'Outside the classroom: automotive mechanics, fabrication, 3D printing and hands-on builds.'},
{id:'leadership',title:'Leadership',p:[3.57,2.12,-9.68],size:[.72,.63,.2],route:7,desc:'Mechatronics Course Union VP Finance and former VP Academic, engineering outreach, first-year mentorship and student representation.',links:[['View leadership','../leadership.html']]},
{id:'achievements',title:'Achievements',p:[4.88,2.15,-9.68],size:[1.47,.70,.20],route:7,desc:'SOLIDWORKS CSWA certification, undergraduate research, hands-on technical experience and engineering mentorship.',links:[['Experience and leadership','../leadership.html']]}
];
window.labSpots=spots;
let entered=false,entering=false,loaded=false,drag=null,lastDrag=0,selected=null,hovered=null,hintTimer;
let edgePointer=null,edgeRAF=0,edgeLast=0,edgeMoving=false;
const cursor=$('cursor'),entry=document.querySelector('.entry-ui'),socials=document.querySelector('.socials');
const renderer=()=>window.labPanorama;
const asset=name=>'./assets/portal/'+(name.endsWith('.jpg')?'hd-':'')+name+(name==='manifest.json'?'?v=inspection1':'');
let manifestPromise;
window.labAssets=()=>manifestPromise??=(fetch(asset('manifest.json')).then(r=>{if(!r.ok)throw Error('Asset manifest unavailable');return r.json()}).catch(e=>{manifestPromise=null;throw e}));
for(const name of ['entrance-mid.jpg','entrance-open.jpg','lab-interior.jpg']){const image=new Image();image.src=asset(name);}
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
function select(spot){
 if(window.guidedTour?.openSpot(spot.id))return;
 if(spot.kinetic){if(entering)return;entering=true;hideHint();spot.el.classList.add('selected');edgePointer=null;renderer()?.focus?.(spot);$('live-status').textContent='Opening rover walkthrough';setTimeout(()=>{app.classList.add('project-transition');setTimeout(()=>location.assign(spot.kinetic),reduced?0:360);},reduced?0:850);return;}
 selected=spot;for(const item of spots)item.el.classList.toggle('selected',item===spot);hideHint();
 $('panel-title').textContent=spot.title;$('panel-desc').textContent=spot.desc;
 const image=$('panel-image');image.hidden=true;image.onerror=()=>image.hidden=true;if(spot.image){image.onload=()=>{if(selected===spot)image.hidden=false};image.src=spot.image;}
 $('panel-links').replaceChildren(...(spot.links||[]).map(([title,href])=>{const a=document.createElement('a');a.href=href;a.append(title);const arrow=document.createElement('span');arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');a.append(arrow);return a;}));
 panel.inert=false;panel.classList.add('open');$('live-status').textContent=spot.title;
 renderer()?.focus?.(spot);
}
function closePanel(){if(!selected)return;selected.el.classList.remove('selected');selected=null;panel.inert=true;panel.classList.remove('open');renderer()?.unfocus?.();}
$('close-panel').addEventListener('click',closePanel);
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
       await walk.play();await Promise.race([finished,wait(Math.ceil((walk.duration||5)*1000)+900)]);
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
 entered=true;app.dataset.mode='tour';entry.inert=true;hotspots.inert=false;socials.inert=false;app.classList.remove('scanning','opening','opened','walking','granted');entering=false;
 updateHotspots();showHint();window.guidedTour?.onEnter();$('live-status').textContent='Inside the lab. Scroll for the guided tour, drag to look around, or click an exhibit.';
}
card.addEventListener('click',enter);
if(new URLSearchParams(location.search).get('inside')==='1'){entering=true;card.disabled=true;window.labPanorama.activate().then(()=>{app.dataset.mode='tour';entry.inert=true;hotspots.inert=false;socials.inert=false;entered=true;entering=false;updateHotspots();showHint();window.guidedTour?.onEnter();}).catch(()=>{entered=false;entering=false;card.disabled=false;$('scan-status').textContent='Scan to load the room';});}
window.labUI={get entered(){return entered},get entering(){return entering},updateHotspots,closePanel,select,spots,resetEdge(){edgePointer=null;}};
function look(dx,dy){renderer()?.look?.(dx,dy);}
viewport.addEventListener('pointerdown',e=>{
 if(!entered||entering||e.button!==0||e.target.closest('.header,.socials,#project-panel,#guided-card a,#guided-card button'))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,moved:false}; 
});
viewport.addEventListener('pointermove',e=>{
 cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px';
 if(!drag||drag.id!==e.pointerId){if(entered&&!entering&&!window.guidedTour?.active&&e.pointerType==='mouse'&&!e.target.closest('.spot,.header,.socials,#project-panel')){edgePointer={x:e.clientX,y:e.clientY};if(!edgeRAF)edgeRAF=requestAnimationFrame(edgeLook);}else edgePointer=null;return;}
 edgePointer=null;
 if(!drag.moved&&Math.hypot(e.clientX-drag.ox,e.clientY-drag.oy)<5)return;
 if(!drag.moved){drag.moved=true;
 if(e.pointerType==='touch'&&Math.abs(e.clientY-drag.oy)>Math.abs(e.clientX-drag.ox)*1.4){drag.tourSwipe=true;}
 else window.guidedTour?.free();
viewport.setPointerCapture(e.pointerId);viewport.classList.add('dragging');cursor.classList.remove('hover');}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(!drag.tourSwipe)look(dx,dy);
});
function stopDrag(e){
 if(!drag||drag.id!==e.pointerId)return;
 if(drag.moved){lastDrag=Date.now();if(drag.tourSwipe&&Math.abs(drag.y-drag.oy)>32)window.guidedTour?.step(drag.y<drag.oy?1:-1);else renderer()?.finish?.();}
 else if(!e.target.closest('.spot,#project-panel,.header,.socials,#guided-card'))closePanel();
 drag=null;viewport.classList.remove('dragging');
}
function edgeLook(now){
 edgeRAF=0;if(!edgePointer||!entered||entering||drag||selected||reduced){if(edgeMoving){renderer()?.finish?.();edgeMoving=false;}edgeLast=0;return;}
 const dt=edgeLast?Math.min(40,now-edgeLast):16;edgeLast=now;const edge=Math.min(140,innerWidth*.12),vert=Math.min(90,innerHeight*.11);
 const ex=edgePointer.x<edge?(edge-edgePointer.x)/edge:edgePointer.x>innerWidth-edge?-(edgePointer.x-innerWidth+edge)/edge:0;
 const ey=edgePointer.y<vert?(vert-edgePointer.y)/vert:edgePointer.y>innerHeight-vert?-(edgePointer.y-innerHeight+vert)/vert:0;
 if(ex||ey){edgeMoving=true;look(ex*dt*.44,ey*dt*.30);edgeRAF=requestAnimationFrame(edgeLook);}else{if(edgeMoving)renderer()?.finish?.();edgeMoving=false;edgeLast=0;}
}
viewport.addEventListener('pointerup',stopDrag);viewport.addEventListener('pointercancel',stopDrag);viewport.addEventListener('pointerleave',()=>{edgePointer=null;cursor.classList.remove('hover');});
viewport.addEventListener('wheel',e=>{
 if(!entered||entering||e.target.closest('#project-panel'))return;
 if(e.target.closest('#guided-card')&&e.target.closest('.guide-overflow')?.scrollHeight>e.target.closest('.guide-overflow')?.clientHeight)return;
 e.preventDefault();
 if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.4){window.guidedTour?.free();look(-e.deltaX*.5,-e.deltaY*.35);renderer()?.finish?.();return;}
 window.guidedTour?.wheel(e.deltaY,e.deltaMode);
},{passive:false});
window.addEventListener('keydown',e=>{
 if(!entered)return;
 if(e.key==='Escape'){closePanel();window.guidedTour?.free();return;}
 if(e.target.closest('a,button,input,textarea'))return;
 if(['PageDown','PageUp',' ','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home')window.guidedTour?.go(0);else if(e.key==='End')window.guidedTour?.end();else window.guidedTour?.step(e.key==='PageUp'||e.shiftKey?-1:1);return;}
 const d={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key];if(d&&!e.target.closest('#project-panel')){e.preventDefault();window.guidedTour?.free();look(...d);renderer()?.finish?.();}
});
window.addEventListener('resize',updateHotspots);
})();
