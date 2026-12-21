(()=>{
'use strict';
const $=id=>document.getElementById(id),experience=$('experience'),stack=$('render-stack'),video=$('inspection-video'),imgs=[...document.querySelectorAll('.stage-img')],chapters=[...document.querySelectorAll('.chapter')],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));let target=0,current=0,lastStage=-1,frame=0,available=new Set([0]),videoReady=false,seeking=false;
imgs.slice(1).forEach((im,i)=>{im.onload=()=>{available.add(i+1);schedule();};im.src=im.dataset.src;});
async function loadVideo(){
 try{const m=await fetch('./assets/kinetic/inspection-video.json').then(r=>{if(!r.ok)throw Error('Film unavailable');return r.json()});
 const parts=await Promise.all(m.parts.map(f=>fetch('./assets/kinetic/'+f).then(r=>{if(!r.ok)throw Error('Film part unavailable');return r.arrayBuffer()})));
 video.src=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));
 video.addEventListener('loadeddata',()=>{videoReady=true;stack.classList.add('video-ready');schedule()},{once:true});
 video.addEventListener('seeked',()=>{seeking=false;schedule()});
 }catch(e){console.warn(e);}
}
function pickProgress(){const rect=experience.getBoundingClientRect(),range=experience.offsetHeight-innerHeight;target=clamp(-rect.top/Math.max(range*.92,1),0,1);if(reduced)current=target;}
function seek(){if(!videoReady||seeking||document.body.classList.contains('webgl'))return;const time=current*Math.max(0,video.duration-.045);if(Math.abs(time-video.currentTime)>.025){seeking=true;video.currentTime=time;}}
function update(){
 frame=0;current=reduced?target:current+(target-current)*.19;if(Math.abs(current-target)<.0002)current=target;
 const stage=clamp(Math.round(current*6),0,6);
 // Still backup is a view of the exact same assembled model, never an exploded asset.
 const closest=[...available].sort((a,b)=>Math.abs(a-stage)-Math.abs(b-stage))[0];imgs.forEach((im,i)=>im.style.opacity=i===closest?1:0);
 seek();
 if(stage!==lastStage){lastStage=stage;chapters.forEach((el,i)=>{el.classList.toggle('active',i===stage);el.setAttribute('aria-hidden',i!==stage?'true':'false');});$('scroll-caption').innerHTML=stage===6?'Continue for the full project <span aria-hidden="true">↓</span>':'Scroll to inspect'+(document.body.classList.contains('webgl')?' · Drag model to orbit':'')+' <span aria-hidden="true">↓</span>';}
 $('progress-fill').style.width=(current*100)+'%'; window.kineticScene?.setProgress(current);
 if(Math.abs(current-target)>.0001)schedule();
}
function schedule(){if(!frame)frame=requestAnimationFrame(update);}
window.kineticUI={get progress(){return current},ready(){document.body.classList.add('webgl');lastStage=-1;schedule();},fail(){document.body.classList.remove('webgl');lastStage=-1;schedule();}};
addEventListener('scroll',()=>{pickProgress();schedule()},{passive:true});addEventListener('resize',()=>{pickProgress();schedule()});pickProgress();schedule();loadVideo();
})();
