(()=>{
'use strict';
const $=id=>document.getElementById(id),app=$('app'),film=$('guided-film'),poster=$('guided-poster'),video=$('guided-video'),content=$('guided-content'),card=$('guided-card'),progress=$('tour-progress'),hint=$('hint-text');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const stages=[
 {id:'about',title:'Hassan Iqbal',label:'About me',film:'intro',strap:'Mechatronics Engineering · Toronto Metropolitan University',body:'I enjoy building physical systems that connect mechanical design, embedded electronics and intelligent control. From research and autonomous robotics to fabrication and automotive work, I’m drawn to the process of turning an idea into something that works.',details:[['Interests','Robotics · Controls · Hardware development'],['Research','Undergraduate research, ELIXIR Lab']],links:[['View my background','../#about']]},
 {id:'rover',title:'Autonomous rover',label:'Autonomous rover',film:'lift',strap:'Microprocessor Systems · MTE 502',body:'An assembled four-wheel platform with embedded motor control, ultrasonic and infrared sensing, IMU feedback and autonomous maze navigation.',details:[['Platform','ATmega328P · AVR assembly + C++'],['Control','Differential steering · Gyro-based heading feedback']],links:[['Inspect the rover','./rover-experience.html'],['Technical case study','../rover.html']]},
 {id:'daylight',title:'Daylight harvesting',label:'Daylight harvesting',strap:'Research · Lighting controls',body:'An experimental sensor-driven lighting setup for controlled ambient-light measurements and automated 0–10 V dimming.',details:[['Electronics','VEML7700 · Microcontroller · DAC'],['Work','Data acquisition, calibration and energy validation']],links:[['View research','../daylight-harvesting.html']]},
 {id:'pcb',title:'RP2040 board',label:'RP2040 board',strap:'Embedded electronics',body:'A custom motion and environmental sensing board, connecting schematic design, PCB layout and embedded sensor integration.',details:[['Platform','RP2040'],['Focus','Circuit design, sensor interfaces and validation']],links:[['View project','../pcb.html']]},
 {id:'hand',title:'Robotic hand',label:'Robotic hand',strap:'Robotics research',body:'Exploring reconfigurable grasp configurations, mechanical design, actuation and control for robotic manipulation.',details:[['Focus','Grasp configurations · Linkages and actuation'],['Status','Research and development']],links:[['View project','../robotic-hand.html']]},
 {id:'vision',title:'Vision-guided system',label:'Vision-guided system',strap:'Computer vision and control',body:'A camera-based pan-and-tilt platform integrating computer vision with embedded motion control.',details:[['Platform','Raspberry Pi · Arduino'],['Focus','Real-time tracking and mechanism control']],links:[['View project','../turret.html']]},
 {id:'occupancy',title:'Occupancy sensing',label:'Occupancy sensing',strap:'Research · Sensor validation',body:'Validation of motion-sensing and lighting-control behavior, with PIR and microwave detection and comparative energy measurements.',details:[['Focus','Detection testing, reliability and energy use']],links:[]},
 {id:'printers',title:'Fabrication',label:'Fabrication',strap:'Design and prototyping',body:'My two Bambu Lab P1S printers support iterative CAD design, physical prototypes and mechanical problem-solving.',details:[['Tools','SOLIDWORKS · FDM printing'],['Interests','Mechanical hardware · Repair · Design for manufacture']],links:[]},
 {id:'workshop',title:'Workshop',label:'Workshop',strap:'Outside the classroom',body:'I enjoy working on cars, 3D printing and hands-on repairs. These interests keep me curious about mechanisms, materials and the details that determine whether a design works in practice.',details:[['Interests','Automotive mechanics · CAD · Fabrication']],links:[]},
 {id:'achievements',title:'Achievements & certifications',label:'Achievements',strap:'Professional development',body:'A combination of technical credentials, research experience and hands-on engineering.',details:[['SOLIDWORKS','Certified SOLIDWORKS Associate (CSWA)'],['Research','Undergraduate researcher · ELIXIR Lab'],['Technical development','CAD, fabrication, experimental testing']],links:[['View background','../#about']]},
 {id:'leadership',title:'Leadership',label:'Leadership',strap:'Toronto Metropolitan University',body:'I’m committed to making engineering more accessible through student representation, academic support and mentorship.',details:[['MCU','VP Finance · Former VP Academic'],['FEAS','Engineering Outreach Ambassador'],['CEN 100','First-year peer mentorship']],links:[['View leadership experience','../leadership.html']]},
 {id:'connect',title:'Let’s connect.',label:'Connect',strap:'Mechatronics · Robotics · Hardware',body:'I’m interested in engineering opportunities where I can contribute to physical system design, embedded hardware, automation and controls.',details:[],links:[['GitHub','https://github.com/hib50'],['Contact and current portfolio','../#contact'],['All projects','../projects.html']]}
];
const filmFiles={intro:{manifest:'intro-manifest.json',poster:'intro-poster.jpg'},lift:{manifest:'lift-manifest.json',poster:'lift-poster.jpg'}};
const cache={};let index=-1,active=false,last=-1,seq=0,wheelAt=0,wheelTotal=0,quietTimer=0,showTimer=0;
const asset=f=>'./assets/guided/'+f;
function text(tag,value,cls){const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=value;return e}
async function load(name){
 if(cache[name])return cache[name];
 cache[name]=(async()=>{const info=filmFiles[name],m=await fetch(asset(info.manifest)+'?v=guided1').then(r=>{if(!r.ok)throw Error('Film manifest unavailable');return r.json()});const parts=await Promise.all(m.parts.map(f=>fetch(asset(f)).then(r=>{if(!r.ok)throw Error('Film part unavailable');return r.arrayBuffer()})));return URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));})().catch(e=>{delete cache[name];console.warn(e);return null;});
 return cache[name];
}
function stopFilm(){++seq;clearTimeout(showTimer);video.onended=video.onplaying=video.onerror=null;video.pause();film.className='';poster.removeAttribute('src');video.removeAttribute('src');video.load();}
function drawCard(stage){
 const frag=document.createDocumentFragment();
 frag.append(text('p',stage.strap,'guide-strap'),text(index===0?'h1':'h2',stage.title),text('p',stage.body,'guide-body'));
 if(stage.details.length){const dl=document.createElement('dl');for(const [a,b] of stage.details){dl.append(text('dt',a),text('dd',b));}frag.append(dl);}
 if(stage.links.length){const links=document.createElement('div');links.className='guide-links';for(const [title,href] of stage.links){const a=document.createElement('a');a.href=href;a.textContent=title+' ↗';if(href.startsWith('https://')){a.target='_blank';a.rel='noopener';}links.append(a);}frag.append(links);}
 card.replaceChildren(frag);
 content.dataset.stage=stage.id;
}
function showCard(){content.classList.add('visible');content.inert=false;}
function focus(stage){
 const spot=window.labUI?.spots.find(s=>s.id===stage.id);
 if(spot)window.labPanorama?.focus({...spot,zoom:stage.id==='achievements'?1.52:stage.id==='connect'?1.19:stage.id==='printers'?1.24:1.32,duration:reduced?1:1250});
}
async function play(stage){
 const token=++seq,name=stage.film,info=filmFiles[name];film.className='active preparing '+name;
 poster.src=asset(info.poster);
 // If a GPU-less browser is in use, this is the same real Blender camera animation.
 const url=await Promise.race([load(name),new Promise(r=>setTimeout(()=>r(null),3500))]);if(token!==seq)return;
 function finish(){if(token!==seq)return;film.classList.remove('playing','preparing');film.classList.add('finished');showCard();}
 if(reduced||!url){finish();return;}
 film.classList.remove('preparing');
 video.src=url;video.currentTime=0;
 video.onended=finish;video.onerror=finish;
 video.onplaying=()=>{if(token!==seq)return;film.classList.add('playing');};
 try{await video.play();if(token!==seq){video.pause();return;}showTimer=setTimeout(finish,Math.ceil((video.duration||4)*1000)+1200);}catch(e){finish();}
}
function go(n){
 if(!window.labUI?.entered||window.labUI?.entering)return;
 if(n<0){free();return;}
 n=Math.max(0,Math.min(stages.length-1,n));if(active&&n===index)return;
 stopFilm();window.labUI.closePanel();window.labUI.resetEdge();
 active=true;index=n;last=n;
 const stage=stages[index];app.classList.add('guided-active');app.dataset.guide=stage.id;
 progress.classList.add('active');progress.querySelector('i').style.width=((n+1)/stages.length*100)+'%';
 progress.querySelector('span').textContent=stage.label;
 content.classList.remove('visible');content.inert=true;drawCard(stage);
 focus(stage);
 hint.textContent=index===stages.length-1?'Scroll up to revisit · Drag to explore':'Scroll to continue · Drag to explore · Esc to return';
 document.getElementById('live-status').textContent=stage.label+' — '+(index+1)+' of '+stages.length;
 if(stage.film){play(stage);}else{const token=seq;showTimer=setTimeout(()=>{if(token===seq)showCard()},reduced?0:650);}
}
function free(){
 if(!active)return;active=false;stopFilm();content.classList.remove('visible');content.inert=true;progress.classList.remove('active');app.classList.remove('guided-active');delete app.dataset.guide;hint.textContent='Scroll for the tour · Drag to look around';window.labPanorama?.unfocus();
}
function step(dir){if(!window.labUI?.entered)return;const now=performance.now();if(now-wheelAt<720)return;wheelAt=now;go(active?index+dir:dir>0?0:Math.max(0,last));}
function wheel(delta,mode=0){
 if(!delta)return;delta*=mode===1?16:mode===2?innerHeight:1;
 if(Math.sign(delta)!==Math.sign(wheelTotal))wheelTotal=0;wheelTotal+=delta;
 clearTimeout(quietTimer);quietTimer=setTimeout(()=>wheelTotal=0,190);
 if(Math.abs(wheelTotal)>=45){const dir=Math.sign(wheelTotal);wheelTotal=0;step(dir);}
}
function openSpot(id){const n=stages.findIndex(s=>s.id===id);if(n<0)return false;go(n);return true;}
window.guidedTour={get active(){return active},get index(){return index},go,step,wheel,free,openSpot,end(){go(stages.length-1)},onEnter(){
 hint.textContent='Scroll for the tour · Drag to look around';
 // Warm the first two movies without delaying entry.
 load('intro');setTimeout(()=>load('lift'),400);
 }};
})();
