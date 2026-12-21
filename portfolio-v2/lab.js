(() => {
'use strict';
const $ = id => document.getElementById(id);
const app = $('app'), viewport = $('viewport'), rail = $('station-rail');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stations = [
  {title:'The lab', label:'Overview', subtitle:'Mechatronics engineering portfolio.', heading:'Hassan Iqbal', description:'Mechatronics engineering at Toronto Metropolitan University. Explore my work in embedded systems, robotics, fabrication and research.', links:[['Current portfolio','../']]},
  {title:'Electronics',label:'Electronics',subtitle:'PCB design and embedded systems.',heading:'Embedded systems',description:'An RP2040-based motion and environmental sensing board, PCB design, and hands-on electronics testing.',links:[['RP2040 board','../pcb.html']]},
  {title:'Fabrication',label:'Fabrication',subtitle:'3D printing and mechanical design.',heading:'3D printing and CAD',description:'A workshop for designing components, iterating mechanical assemblies and producing physical prototypes on my desktop printers.',links:[]},
  {title:'Autonomous rover',label:'Rover',subtitle:'PID control, mapping and navigation.',heading:'MTE 502 project',description:'An autonomous maze-solving rover integrating sensor feedback, PID control and mapping. The full kinetic walkthrough is planned for a later update.',links:[['View existing project','../rover.html']]},
  {title:'Daylight harvesting',label:'Research',subtitle:'Adaptive lighting and embedded measurement.',heading:'Research work',description:'A sensor-driven lighting system investigated through controlled experiments, embedded data acquisition and automated dimming.',links:[['Daylight harvesting','../daylight-harvesting.html']]},
  {title:'Robotics',label:'Robotics',subtitle:'Robotic hand research and computer vision.',heading:'Robotic mechanisms',description:'Robotic hand research and a computer-vision-based turret—projects that connect mechanical design, sensing and control.',links:[['Robotic hand','../robotic-hand.html'],['Vision-guided turret','../turret.html']]},
  {title:'Personal workshop',label:'Hobbies',subtitle:'Automotive mechanics and hands-on building.',heading:'Outside coursework',description:'Automotive work, 3D printing and hands-on fabrication are some of my interests beyond my engineering projects.',links:[]},
  {title:'Leadership',label:'Leadership',subtitle:'Student organizations, outreach and mentoring.',heading:'Leadership and mentorship',description:'Student leadership with MCU, engineering outreach and first-year mentorship.',links:[['Leadership','../leadership.html']]}
];
window.labStations = stations;
let station=0, transitioning=false, entered=false, lastWheel=0, lookMode=false, drag=null, lookRequest=0;
const entry = document.querySelector('.entry-ui'), tour = document.querySelector('.tour-ui');
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
const duration = value => reduceMotion ? 0 : value;
const loadingStart = Date.now();
let loadingDone = false;
window.labReady = function(success) {
  if(!success&&viewport.classList.contains('webgl-ready'))return;
  if(success){viewport.classList.add('webgl-ready','can-look');window.labPanorama?.deactivate();$('tour-hint').textContent='Drag to look around · Select a station';}
  else {$('tour-hint').textContent='Select a station or open 360° view';}
  if(loadingDone) return;
  loadingDone = true;
  setTimeout(() => $('loading').classList.add('done'), Math.max(0,duration(1250)-(Date.now()-loadingStart)));
};
setTimeout(() => window.labReady(false), 6500);
function renderStation(index, move=true) {
  if(lookMode)closeLook();
  station = Math.max(0,Math.min(stations.length-1,index)); const item=stations[station];
  $('station-number').textContent=String(station+1).padStart(2,'0');
  $('station-total').textContent=String(stations.length).padStart(2,'0');
  $('station-title').textContent=item.title;
  $('station-subtitle').textContent=item.subtitle;
  $('panel-title').textContent=item.heading;
  $('panel-description').textContent=item.description;
  $('panel-links').replaceChildren(...item.links.map(([label,href]) => {const a=document.createElement('a');a.className='panel-link';a.href=href;a.textContent=label;const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent='↗';a.append(icon);return a;}));
  Array.from(rail.children).forEach((el,i) => {el.setAttribute('aria-current',i===station?'true':'false');});
  $('prev-station').disabled=station===0;$('next-station').disabled=station===stations.length-1;
  rail.children[station]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduceMotion?'instant':'smooth'});
  $('live-status').textContent=item.title;
  if(move&&entered) window.labScene?.goTo(station);
  const photo=$('station-photo');
  photo.style.opacity='0';
  if(station>0&&entered){const asset='./assets/night/station-'+(station===6?7:station===7?6:station)+'.jpg', request=station,img=new Image();
    img.onload=()=>{if(station===request&&entered){photo.style.backgroundImage='url("'+asset+'")';photo.style.opacity='1';}};
    img.src=asset;
  }
}
stations.forEach((item,i) => {const button=document.createElement('button');button.className='station-button';button.type='button';button.textContent=item.label;button.addEventListener('click',()=>renderStation(i));rail.appendChild(button);});
renderStation(0,false);
const openDoorImage=new Image();openDoorImage.src='./assets/night/entrance-open.jpg';
async function enter(skip=false) {
  if(transitioning||entered)return;
  transitioning=true; $('access-card').disabled=true; $('skip-entry').disabled=true;
  if(!skip){app.classList.add('scanning');$('scan-status').innerHTML='<i></i> Scanning card…';await wait(duration(550));}
  $('scan-status').classList.add('success');$('scan-status').innerHTML='<i></i> Access granted';
  $('live-status').textContent='Access granted';
  if(window.labScene) {await window.labScene.enter(skip||reduceMotion);}
  else if(!skip&&!reduceMotion){app.classList.add('opening');await wait(1350);}
  entered=true;app.dataset.mode='tour';app.classList.remove('scanning','opening');
  entry.inert=true;tour.inert=false;renderStation(0,true);transitioning=false;
  $('next-station').focus({preventScroll:true});
}
function restart(){
  if(transitioning)return;closeLook();entered=false;app.dataset.mode='entrance';tour.inert=true;entry.inert=false;
  app.classList.remove('scanning','opening');$('scan-status').classList.remove('success');$('scan-status').innerHTML='<i></i> Awaiting card';$('access-card').disabled=false;$('skip-entry').disabled=false;
  window.labScene?.reset();renderStation(0,false);$('access-card').focus({preventScroll:true});
}
window.labUI = {get entered(){return entered},get station(){return station},get lookMode(){return lookMode}};
$('access-card').addEventListener('click',()=>enter(false));$('skip-entry').addEventListener('click',()=>enter(true));
$('prev-station').addEventListener('click',()=>renderStation(station-1));$('next-station').addEventListener('click',()=>renderStation(station+1));$('restart-tour').addEventListener('click',restart);
function closeLook(){
  lookRequest++;lookMode=false;app.dataset.look='false';$('look-mode').setAttribute('aria-pressed','false');
  $('look-mode').innerHTML='<span class="look-icon" aria-hidden="true">◎</span> Look around';
  window.labPanorama?.deactivate();
  $('look-hint').textContent='';
}
async function openLook(){
  if(!entered||transitioning||lookMode)return;
  // True WebGL cameras can be rotated at every station. The rendered fallback
  // has a true 360-degree panorama at the lab overview.
  if(!window.labScene&&station!==0)renderStation(0);
  lookMode=true;const request=++lookRequest;app.dataset.look='true';
  $('look-mode').setAttribute('aria-pressed','true');
  $('look-mode').innerHTML='<span class="look-icon" aria-hidden="true">◎</span> Exit look';
  $('look-hint').textContent='Drag to look around · Arrow keys to rotate';
  if(!window.labScene){
    $('look-hint').textContent='Loading 360° view…';
    try{await window.labPanorama.activate();
      if(request!==lookRequest||!lookMode){window.labPanorama.deactivate();return;}
      $('look-hint').textContent='Drag to look around · Arrow keys to rotate';
    }catch(e){closeLook();$('live-status').textContent='360-degree view unavailable. Use the station buttons.';}
  }
}
$('look-mode').addEventListener('click',()=>lookMode?closeLook():openLook());
function look(dx,dy){if(window.labScene)window.labScene.look(dx,dy);else window.labPanorama?.look(dx,dy);}
const uiTarget=e=>e.target.closest('.header,.entry-content,.entry-footer,.tour-heading,.station-panel,.tour-footer,.loading,button,a');
viewport.addEventListener('pointerdown',e=>{
  if(transitioning||uiTarget(e)||e.button!==0||(!window.labScene&&!entered))return;
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};
  viewport.setPointerCapture(e.pointerId);viewport.classList.add('dragging');
});
viewport.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  if(Math.abs(dx)+Math.abs(dy)>2){drag.moved=true;if(!window.labScene&&!lookMode)openLook();look(dx,dy);}
});
function stopDrag(e){if(!drag||drag.id!==e.pointerId)return;drag=null;viewport.classList.remove('dragging');window.labPanorama?.finish();}
viewport.addEventListener('pointerup',stopDrag);viewport.addEventListener('pointercancel',stopDrag);
viewport.addEventListener('wheel',e=>{
  if(!entered||transitioning||e.target.closest('.station-panel,.tour-footer')||Math.abs(e.deltaY)<18||lookMode)return;
  e.preventDefault();const now=Date.now();if(now-lastWheel<1100)return;lastWheel=now;renderStation(station+Math.sign(e.deltaY));
},{passive:false});
window.addEventListener('keydown',e=>{
  if(transitioning)return;
  if(e.key==='Escape'&&lookMode){closeLook();return;}
  if(!entered||e.target.closest('a,button')&&!lookMode)return;
  if(lookMode){
    const k=e.key.toLowerCase(),dir={arrowleft:[45,0],a:[45,0],arrowright:[-45,0],d:[-45,0],arrowup:[0,35],w:[0,35],arrowdown:[0,-35],s:[0,-35]}[k];
    if(dir){e.preventDefault();look(...dir);window.labPanorama?.finish();}return;
  }
  if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();renderStation(station+1);}
  if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();renderStation(station-1);}
});
})();
