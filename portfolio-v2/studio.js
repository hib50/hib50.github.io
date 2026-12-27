(()=>{'use strict';
const $=id=>document.getElementById(id),app=$('app'),story=$('story'),inner=$('story-inner'),gallery=$('gallery'),caseEl=$('case-study'),copy=$('case-copy'),visual=$('visual-stage'),frame=$('rover-frame'),canvas=$('rover-canvas'),photo=$('case-photo'),diagram=$('case-diagram'),callouts=$('callouts'),caption=$('visual-caption'),hint=$('hint-text'),returnButton=$('return-gallery'),progress=$('tour-progress');
const content=window.portfolioContent, projects=content.projects, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const asset=n=>'./assets/rebuild/'+n, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const stageNames=['About me','Engineering background','Projects','Achievements & certifications','Leadership','Connect'];
let stage=-1,phase='arrival',introViewed=false,project=null,chapter=0,wheelAt=0,wheelTotal=0,wheelReset=0,storyTimer=0,frameToken=0,modelPromise,model=null,poses=null,anchors=null,roverIndex=0;
const reveal=(el,delay=0)=>{el.classList.add('reveal-line');el.style.setProperty('--delay',reduced?'0ms':delay+'ms');return el;};
function elem(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
function revealAppend(parent,child,delay){parent.append(reveal(child,delay));return child;}
function show(e,on){e.hidden=!on;e.inert=!on;}
function focus(id,zoom=1.2){const spot=window.labUI?.spots.find(s=>s.id===id);if(spot)window.labPanorama?.focus({...spot,zoom,duration:reduced?1:1150});}
function orient(y,p,z=1){window.labPanorama?.orient(y,p,z,reduced?1:1150);}
function phaseSet(p){phase=p;app.dataset.phase=p;window.labUI?.resetEdge();}
function announce(t){$('live-status').textContent=t;}
function setProgress(n){progress.classList.toggle('active',n>=0);progress.querySelector('i').style.width=((n+1)/stageNames.length*100)+'%';progress.querySelector('span').textContent=stageNames[n]||'';}
function clearCase(){if(project){frameToken++;model?.pause?.();project=null;}show(caseEl,false);returnButton.hidden=true;callouts.replaceChildren();}
function renderStory(kind,data){
 show(story,false);story.dataset.kind=kind;inner.replaceChildren();inner.classList.add('scroll-copy');
 const head=elem('div',null,'story-head');
 if(data.sub)revealAppend(head,elem('p',data.sub,'story-sub'),80);
 revealAppend(head,elem('h1',data.title,'story-title'),160);
 if(data.body)revealAppend(head,elem('p',data.body,'story-body'),300);inner.append(head);
 if(data.items){const facts=elem('div',null,'story-facts');data.items.forEach(([a,b],i)=>{let e=elem('div',null,'story-fact');e.append(elem('strong',a),elem('span',b));revealAppend(facts,e,500+i*150);});inner.append(facts);}
 if(data.list){const l=elem('div',null,'story-list');data.list.forEach(([a,b,c],i)=>{const d=elem('article',null,'story-item');d.append(elem('h3',a),elem('strong',b));if(c)d.append(elem('p',c));revealAppend(l,d,360+i*115);});inner.append(l);}
 if(data.contact){const row=elem('div',null,'story-contact');const a=elem('a','GitHub ↗');a.href='https://github.com/hib50';a.target='_blank';a.rel='noopener';const b=elem('button','Explore projects ↗');b.type='button';b.onclick=()=>go(2);row.append(a,b);revealAppend(inner,row,480);}
 show(story,true);inner.scrollTop=0;
}
function go(n){
 if(!window.labUI?.entered)return;n=clamp(n,0,5);clearTimeout(storyTimer);clearCase();stage=n;setProgress(n);show(story,false);show(gallery,false);
 if(n===0||n===1){
   introViewed=true;phaseSet('story');focus('about',1.50);renderStory('profile',content.profile[n]);
   hint.textContent=n===0?'Scroll to continue · Drag to look around':'Scroll to reveal the projects · Drag to look around';
 }else if(n===2){
   if(!introViewed){go(0);return;}
   phaseSet('gallery');orient(0,.09,1);show(gallery,true);returnButton.hidden=true;hint.textContent='Select a project · Scroll to achievements · Drag to explore';updateGalleryMarkers();
 }else if(n===3){
   phaseSet('story');focus('awards',1.45);renderStory('awards',{title:'Achievements & certifications',body:'Professional development and engineering experience.',list:content.awards});hint.textContent='Scroll to leadership · Drag to look around';
 }else if(n===4){
   phaseSet('story');focus('leadership',1.30);renderStory('leadership',{title:'Leadership',body:'Making engineering resources, mentorship and student initiatives more accessible at Toronto Metropolitan University.',list:content.leadership});hint.textContent='Scroll to connect · Drag to look around';
 }else{
   phaseSet('story');focus('connect',1.2);renderStory('contact',{title:'Let’s connect.',sub:'Mechatronics · Robotics · Hardware',body:'I’m interested in opportunities to work on physical systems, automation, mechanical design and embedded product development. Explore my code and engineering work on GitHub.',contact:true});hint.textContent='Scroll up to revisit · Drag to look around';
 }
 announce(stageNames[n]);
}
function free(){
 if(phase==='case')return;
 clearTimeout(storyTimer);show(story,false);show(gallery,false);phaseSet('free');progress.classList.remove('active');window.labPanorama?.unfocus();hint.textContent=introViewed?'Click an exhibit · Scroll to resume':'Scroll to begin · Click the central monitor';
}
function back(){if(project){go(2);return;}if(phase==='gallery'||phase==='story'){free();return;}if(introViewed)go(2);else go(0);}
function openSpot(id){
 if(!window.labUI?.entered)return;
 if(!introViewed&&id!=='about'){go(0);return;}
 if(id==='about'){go(0);return;}
 if(id==='awards'){go(3);return;}
 if(id==='leadership'){go(4);return;}
 if(id==='connect'){go(5);return;}
 if(id==='workshop')id='printers';
 if(projects[id])openCase(id);
}
function renderGallery(){
 const list=$('project-list');let i=0;
 for(const [id,p] of Object.entries(projects)){
   const b=elem('button',p.name);b.type='button';b.dataset.project=id;b.onclick=()=>openCase(id);revealAppend(list,b,200+i*70);i++;
 }
 const markers=elem('div',null,'');markers.id='gallery-markers';gallery.append(markers);
 fetch(asset('gallery-anchors.json')).then(r=>r.ok?r.json():null).then(a=>{
  if(!a)return;anchors=a;
  for(const [id,p] of Object.entries(projects)){
   if(id==='hand')continue;const a=anchors[id];if(!a||a.some(v=>v<0||v>1))continue;
   const b=elem('button',null,'gallery-marker');b.type='button';b.dataset.project=id;b.setAttribute('aria-label','Inspect '+p.name);b.append(elem('span',p.name));b.onclick=()=>openCase(id);markers.append(b);
  }updateGalleryMarkers();
 }).catch(()=>{});
}
function updateGalleryMarkers(){
 if(!anchors||gallery.hidden)return;
 const w=gallery.clientWidth,h=gallery.clientHeight,ratio=1920/1200,s=Math.max(w/1920,h/1200)*1.014;
 const iw=1920*s,ih=1200*s;
 gallery.querySelectorAll('.gallery-marker').forEach(b=>{const [x,y]=anchors[b.dataset.project];b.style.left=((w-iw)/2+x*iw)+'px';b.style.top=((h-ih)/2+y*ih)+'px';});
}
function drawFlow(nodes){
 diagram.replaceChildren();for(let i=0;i<nodes.length;i++){const [title,desc]=nodes[i];const d=elem('div',null,'flow-node');d.style.setProperty('--delay',(100+i*170)+'ms');d.append(elem('strong',title),elem('small',desc));diagram.append(d);}
}
async function prepareRover(){
 if(!poses){try{const r=await fetch(asset('rover-poses.json'));if(r.ok)poses=await r.json();}catch{}}
 if(!modelPromise&&!reduced){
  modelPromise=import('./rover-view.js?v=reconstructed1').then(m=>m.createRoverView(canvas,asset,()=>{if(project==='rover'&&visual.dataset.mode==='rover')placeCallouts();})).then(m=>{model=m;if(project==='rover'&&visual.dataset.mode==='rover'&&poses){visual.classList.add('webgl');model.show(poses[roverIndex],true);}return m;}).catch(e=>{console.info('Using rendered model inspection.',e);return null});
 }
 return poses;
}
function setFallbackPose(i){
 const token=++frameToken;roverIndex=i;const url=asset('rover-'+String(i).padStart(2,'0')+'.webp');
 frame.alt='Rendered rover inspection, '+(i===1?'exploded assembly':'component view');
 if(frame.src.endsWith(url.replace('./',''))){placeCallouts();return;}
 frame.style.opacity='0';const img=new Image();img.onload=()=>{if(token!==frameToken)return;frame.src=url;frame.style.opacity='';placeCallouts();};img.onerror=()=>{if(token===frameToken)frame.style.opacity='';};img.src=url;
}
function placeCallouts(){
 if(project!=='rover'||visual.dataset.mode!=='rover'||!poses?.[roverIndex])return;
 const ch=projects.rover.chapters[chapter];const p=poses[roverIndex],labels=ch.labels||{},w=visual.clientWidth,h=visual.clientHeight;if(!w||!h)return;
 const usingModel=visual.classList.contains('webgl')&&model;
 if(Object.keys(labels).length!==callouts.children.length||callouts.dataset.chapter!==String(chapter)){
  callouts.replaceChildren();callouts.dataset.chapter=String(chapter);
  Object.keys(labels).forEach(k=>{const r=elem('div',null,'callout');r.dataset.key=k;r.append(elem('i',null,'callout-dot'),elem('i',null,'callout-line'),elem('span',labels[k],'callout-text'));callouts.append(r);});
 }
 const sw=1400,sh=1050,sc=Math.min(w/sw,h/sh),iw=sw*sc,ih=sh*sc;
 let i=0;for(const el of callouts.children){
  const k=el.dataset.key;let v;
  if(usingModel&&p.anchors[k])v=model.project(p.anchors[k],k);
  else if(p.screenAnchors[k]){let a=p.screenAnchors[k];v=[(w-iw)/2+a[0]*iw,(h-ih)/2+a[1]*ih];}
  if(!v||!Number.isFinite(v[0])||v[0]<0||v[0]>w||v[1]<0||v[1]>h){el.style.display='none';continue;}el.style.display='';
  const [x,y]=v,t=el.children[2],tw=Math.max(80,t.offsetWidth||110),right=x<w*.53;
  // Labels move with the projected component and avoid the viewport edges.
  let tx=right?Math.min(w-tw-9,x+Math.min(125,w*.19)):Math.max(7,x-Math.min(160,w*.25)-tw*.45);
  let ty=clamp(y+((i%2)?35:-42),17,h-17);
  let endX=right?tx:tx+tw,endY=ty,len=Math.hypot(endX-x,endY-y);
  Object.assign(el.children[0].style,{left:x+'px',top:y+'px'});
  Object.assign(el.children[1].style,{left:x+'px',top:y+'px',width:len+'px',transform:'rotate('+Math.atan2(endY-y,endX-x)+'rad)'});
  Object.assign(t.style,{left:tx+'px',top:ty+'px'});i++;
 }
}
function openCase(id){
 if(!introViewed){go(0);return;}if(!projects[id])return;
 show(story,false);show(gallery,false);project=id;chapter=0;stage=2;phaseSet('case');show(caseEl,true);returnButton.hidden=false;renderChapter();
 if(id==='rover'){prepareRover().then(()=>{if(project==='rover'){const ch=projects.rover.chapters[chapter];if(ch.pose!==undefined){model&&poses?.[ch.pose]&&model.show(poses[ch.pose],true);placeCallouts();}}});}
}
function renderChapter(){
 const p=projects[project],ch=p.chapters[chapter];if(!p||!ch)return;
 copy.replaceChildren();copy.classList.add('scroll-copy');copy.scrollTop=0;
 revealAppend(copy,elem('p',p.category,'case-sub'),80);revealAppend(copy,elem('h2',ch.title),160);revealAppend(copy,elem('p',ch.body,'case-body'),300);
 if(ch.facts){const facts=elem('div',null,'case-facts');ch.facts.forEach(([a,b],i)=>{const d=elem('div',null,'case-fact');d.append(elem('strong',a),elem('span',b));revealAppend(facts,d,460+i*125);});copy.append(facts);}
 const bc=caseEl.querySelector('.case-breadcrumb');bc.textContent='Projects / ';bc.append(elem('span',p.name));caseEl.querySelector('.case-track i').style.width=((chapter+1)/p.chapters.length*100)+'%';
 const ix=$('case-index');ix.replaceChildren(elem('span',String(chapter+1).padStart(2,'0')),document.createTextNode(' / '+String(p.chapters.length).padStart(2,'0')));
 frameToken++;callouts.replaceChildren();photo.removeAttribute('src');diagram.replaceChildren();
 if(ch.pose!==undefined&&project==='rover'){
   visual.dataset.mode='rover';roverIndex=ch.pose;setFallbackPose(ch.pose);visual.classList.toggle('webgl',!!model);if(model&&poses?.[ch.pose])model.show(poses[ch.pose],false);
   caption.textContent=model?'Drag to orbit · Scroll to inspect the next component':'Component visualization · Scroll to advance';
   placeCallouts();
 }else if(ch.photo){
   model?.pause?.();visual.dataset.mode='photo';visual.classList.remove('webgl');photo.src=asset(ch.photo);photo.alt=ch.caption||ch.title;caption.textContent=ch.caption||'';
 }else{
   model?.pause?.();visual.dataset.mode='diagram';visual.classList.remove('webgl');drawFlow(ch.diagram||[]);caption.textContent='';
 }
 hint.textContent=chapter===p.chapters.length-1?'Scroll to return to projects · Esc to exit':'Scroll to inspect · Esc to return to projects';announce(p.name+' — '+ch.title);
}
function step(dir){
 if(!window.labUI?.entered)return;const now=performance.now();if(now-wheelAt<820)return;wheelAt=now;
 if(project){const p=projects[project];let n=chapter+dir;if(n<0||n>=p.chapters.length){go(2);return;}chapter=n;renderChapter();return;}
 if(phase==='arrival'){go(0);return;}
 if(phase==='free'){go(introViewed?clamp(stage<0?0:stage+dir,0,5):0);return;}
 go(stage+dir);
}
function wheel(delta,mode=0){if(!delta)return;delta*=mode===1?16:mode===2?innerHeight:1;if(Math.sign(delta)!==Math.sign(wheelTotal))wheelTotal=0;wheelTotal+=delta;clearTimeout(wheelReset);wheelReset=setTimeout(()=>wheelTotal=0,160);if(Math.abs(wheelTotal)>=48){const d=Math.sign(wheelTotal);wheelTotal=0;step(d);}}
let touch=null;caseEl.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!e.target.closest('button,a'))touch={x:e.clientX,y:e.clientY,id:e.pointerId};});caseEl.addEventListener('pointerup',e=>{if(touch&&touch.id===e.pointerId&&Math.abs(e.clientY-touch.y)>55&&Math.abs(e.clientY-touch.y)>Math.abs(e.clientX-touch.x)*1.4)step(e.clientY<touch.y?1:-1);touch=null;});caseEl.addEventListener('pointercancel',()=>touch=null);
returnButton.onclick=()=>go(2);
window.addEventListener('resize',()=>{updateGalleryMarkers();placeCallouts();model?.resize?.();});
window.studio={get freeMode(){return phase==='free'||phase==='arrival'},get inCase(){return !!project},go,step,wheel,openSpot,free,back,onEnter(){phaseSet('arrival');hint.textContent='Scroll to begin · Drag to look around';const q=new URLSearchParams(location.search);if(q.get('project')&&projects[q.get('project')]){introViewed=true;openCase(q.get('project'));} }};
renderGallery();
 // Warm rendered fallback views progressively without blocking the entrance.
 setTimeout(()=>{for(let i=0;i<6;i++){const im=new Image();im.src=asset('rover-'+String(i).padStart(2,'0')+'.webp');}fetch(asset('rover-poses.json')).then(r=>r.ok?r.json():null).then(p=>{if(p)poses=p;}).catch(()=>{});},1800);
})();
