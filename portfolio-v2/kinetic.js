(()=>{
'use strict';
const $=id=>document.getElementById(id),experience=$('experience'),stageCopy=$('stage-copy'),stack=$('render-stack'),marble=$('marble'),tag=$('component-tag'),imgs=[...document.querySelectorAll('.stage-img')],chapters=[...document.querySelectorAll('.chapter')],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
let target=0,current=0,lastStage=-1,path=null,frame=0,labels=['','Motor & drivetrain','IR / sonar / IMU','ATmega328P','MPU6050 feedback','Directional scanning',''],available=new Set([0]);
window.kineticAssets=fetch('./assets/kinetic/rover-path.json').then(r=>{if(!r.ok)throw Error('Rover model metadata unavailable');return r.json()});
window.kineticAssets.then(p=>{path=p.points;marble.classList.add('ready');schedule();}).catch(console.warn);
imgs.slice(1).forEach((im,i)=>{im.onload=()=>{available.add(i+1);schedule();};im.src=im.dataset.src;});
function pickProgress(){let rect=experience.getBoundingClientRect(),range=experience.offsetHeight-innerHeight;target=clamp(-rect.top/Math.max(range*.90,1),0,1);if(reduced)current=target;}
function update(){
 frame=0;current=reduced?target:lerp(current,target,.22);if(Math.abs(current-target)<.0002)current=target;
 stack.style.setProperty('--view-scale',(1.14+.15*Math.sin(Math.PI*current)).toFixed(3));
 const step=current*6,lo=Math.floor(step),hi=Math.min(6,lo+1),t=step-lo,stage=clamp(Math.round(step),0,6);
 // Crossfade only between loaded Blender views, keeping an image visible on slower connections.
 let a=available.has(lo)?lo:Math.max(...[...available].filter(i=>i<=lo)),b=available.has(hi)?hi:a;
 if(!Number.isFinite(a))a=0;
 imgs.forEach((im,i)=>{im.style.opacity=i===a?1:i===b?t:0;});
 if(path){const pt=current*(path.length-1),i=Math.floor(pt),n=Math.min(path.length-1,i+1),u=pt-i,p=path[i],q=path[n];const x=lerp(p[0],q[0],u),y=lerp(p[1],q[1],u),diam=lerp(p[2],q[2],u);marble.style.left=100*x+'%';marble.style.top=100*y+'%';marble.style.width=100*diam*stack.clientHeight/stack.clientWidth+'%';}
 if(stage!==lastStage){
  lastStage=stage;chapters.forEach((el,i)=>{el.classList.toggle('active',i===stage);el.setAttribute('aria-hidden',i!==stage?'true':'false');});$('scroll-caption').innerHTML=stage===6?'Continue for the full project <span aria-hidden="true">↓</span>':'Scroll to follow the marble <span aria-hidden="true">↓</span>';
  tag.textContent=labels[stage];tag.classList.toggle('visible',!!labels[stage]&&document.body.classList.contains('webgl'));
 }
 $('progress-fill').style.width=(current*100)+'%';
 window.kineticScene?.setProgress(current);
 if(Math.abs(current-target)>.0001)schedule();
}
function schedule(){if(!frame)frame=requestAnimationFrame(update);}
window.kineticUI={get progress(){return current},ready(){document.body.classList.add('webgl');lastStage=-1;schedule();},fail(){document.body.classList.remove('webgl');lastStage=-1;schedule();}};
addEventListener('scroll',()=>{pickProgress();schedule()},{passive:true});addEventListener('resize',()=>{pickProgress();schedule()});pickProgress();schedule();
})();
