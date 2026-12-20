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
let station=0, transitioning=false, entered=false, lastWheel=0, touchX=null, touchY=null;
const entry = document.querySelector('.entry-ui'), tour = document.querySelector('.tour-ui');
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
const duration = value => reduceMotion ? 0 : value;
const loadingStart = Date.now();
let loadingDone = false;
window.labReady = function(success) {
  if(success) viewport.classList.add('webgl-ready');
  if(loadingDone) return;
  loadingDone = true;
  setTimeout(() => $('loading').classList.add('done'), Math.max(0,duration(1250)-(Date.now()-loadingStart)));
};
setTimeout(() => window.labReady(false), 6500);
function renderStation(index, move=true) {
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
  if(station>0&&entered){const asset='./assets/station-'+(station===6?7:station===7?6:station)+'.jpg', request=station,img=new Image();
    img.onload=()=>{if(station===request&&entered){photo.style.backgroundImage='url("'+asset+'")';photo.style.opacity='1';}};
    img.src=asset;
  }
}
stations.forEach((item,i) => {const button=document.createElement('button');button.className='station-button';button.type='button';button.textContent=item.label;button.addEventListener('click',()=>renderStation(i));rail.appendChild(button);});
renderStation(0,false);
async function enter(skip=false) {
  if(transitioning||entered)return;
  transitioning=true; $('access-card').disabled=true; $('skip-entry').disabled=true;
  if(!skip){app.classList.add('scanning');$('scan-status').innerHTML='<i></i> Scanning card…';await wait(duration(550));}
  $('scan-status').classList.add('success');$('scan-status').innerHTML='<i></i> Access granted';
  $('live-status').textContent='Access granted';
  if(window.labScene) {await window.labScene.enter(skip||reduceMotion);}
  else {await wait(duration(skip?0:500));}
  entered=true;app.dataset.mode='tour';app.classList.remove('scanning');
  entry.inert=true;tour.inert=false;renderStation(0,true);transitioning=false;
  $('next-station').focus({preventScroll:true});
}
function restart(){
  if(transitioning)return;entered=false;app.dataset.mode='entrance';tour.inert=true;entry.inert=false;
  app.classList.remove('scanning');$('scan-status').classList.remove('success');$('scan-status').innerHTML='<i></i> Awaiting card';$('access-card').disabled=false;$('skip-entry').disabled=false;
  window.labScene?.reset();renderStation(0,false);$('access-card').focus({preventScroll:true});
}
window.labUI = {get entered(){return entered},get station(){return station}};
$('access-card').addEventListener('click',()=>enter(false));$('skip-entry').addEventListener('click',()=>enter(true));
$('prev-station').addEventListener('click',()=>renderStation(station-1));$('next-station').addEventListener('click',()=>renderStation(station+1));$('restart-tour').addEventListener('click',restart);
viewport.addEventListener('wheel',e=>{if(!entered||transitioning||e.target.closest('.station-panel,.tour-footer')||Math.abs(e.deltaY)<18)return;e.preventDefault();const now=Date.now();if(now-lastWheel<1100)return;lastWheel=now;renderStation(station+Math.sign(e.deltaY));},{passive:false});
window.addEventListener('keydown',e=>{if(!entered||transitioning||e.target.closest('a,button'))return;if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();renderStation(station+1);}if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();renderStation(station-1);}});
viewport.addEventListener('touchstart',e=>{if(!entered||e.target.closest('.station-panel,.tour-footer,.header'))return;touchX=e.touches[0].clientX;touchY=e.touches[0].clientY;},{passive:true});
viewport.addEventListener('touchend',e=>{if(touchX===null||!entered)return;const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))renderStation(station-Math.sign(dx));touchX=touchY=null;},{passive:true});
})();
