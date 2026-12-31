(()=>{'use strict';
const $=id=>document.getElementById(id),app=$('app'),story=$('story'),inner=$('story-inner'),gallery=$('gallery'),caseEl=$('case-study'),copy=$('case-copy'),visual=$('visual-stage'),frame=$('rover-frame'),canvas=$('rover-canvas'),photo=$('case-photo'),diagram=$('case-diagram'),callouts=$('callouts'),caption=$('visual-caption'),hint=$('hint-text'),returnButton=$('return-gallery'),progress=$('tour-progress');
const content=window.portfolioContent, projects=content.projects, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const asset=n=>'./assets/rebuild/'+n, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const stageNames=['About me','Outside the classroom','Projects','Achievements and certifications','VP Finance','VP Academics and advocacy','Mentoring and outreach','Community leadership','Experience','Connect'];
let chapterCleanup=null,hexView=null,hexPromise=null,turretView=null,turretPromise=null;
let galleryView=null, galleryPromise=null, galleryLayout=null, selectionToken=0, selectionActive=false, galleryReady=false;
let stage=-1,phase='arrival',introViewed=false,project=null,chapter=0,storyTimer=0,frameToken=0,modelPromise,model=null,poses=null,anchors=null,roverIndex=0;
const reveal=(el,delay=0)=>{el.classList.add('reveal-line');el.style.setProperty('--delay',reduced?'0ms':delay+'ms');return el;};
function elem(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
function revealAppend(parent,child,delay){parent.append(reveal(child,delay));return child;}
function show(e,on){e.hidden=!on;e.inert=!on;}
function focus(id,zoom=1.2){if(galleryView?.inside&&galleryLayout){try{return Promise.resolve(galleryView.focus(id,galleryLayout,reduced?0:1150)).catch(()=>{});}catch(e){console.info('Camera transition unavailable',e);}}const spot=window.labUI?.spots.find(s=>s.id===(id==='interests'?'about':id));if(spot)window.labPanorama?.focus({...spot,zoom,duration:reduced?1:1150});}
function orient(y,p,z=1){if(galleryView?.inside)return;window.labPanorama?.orient(y,p,z,reduced?1:1150);}
function phaseSet(p){if(p!=='gallery'&&p!=='approach'){selectionToken++;selectionActive=false;gallery.classList.remove('approaching','selecting');$('cursor')?.classList.remove('hover');}phase=p;app.dataset.phase=p;window.labUI?.resetEdge();window.labUI?.updateHotspots();}
function announce(t){$('live-status').textContent=t;}
function setProgress(n){progress.classList.toggle('active',n>=0);progress.querySelector('i').style.width=((n+1)/stageNames.length*100)+'%';progress.querySelector('span').textContent=stageNames[n]||'';}
function clearCase(){chapterCleanup?.();chapterCleanup=null;if(project){frameToken++;model?.pause?.();hexView?.pause();turretView?.pause();project=null;}show(caseEl,false);returnButton.hidden=true;callouts.replaceChildren();}
function renderStory(kind,data){
 show(story,false);story.dataset.kind=kind;story.dataset.scene=['bio','interests','projects','awards','finance','academics','outreach','community','experience','contact'][stage]||'bio';story.dataset.variant=data.variant||'';inner.replaceChildren();inner.classList.add('scroll-copy');
 const head=elem('div',null,'story-head');
 if(data.sub)revealAppend(head,elem('p',data.sub,'story-sub'),80);
 revealAppend(head,elem('h1',data.title,'story-title'),160);
 if(data.body){const body=elem('p',null,'story-body');if(stage===0){const sentences=data.body.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)||[data.body];sentences.forEach((sentence,i)=>revealAppend(body,elem('span',sentence,'bio-sentence'),250+i*140));}else body.textContent=data.body;revealAppend(head,body,stage===0?0:300);}inner.append(head);
 if(data.items){const facts=elem('div',null,'story-facts');data.items.forEach(([a,b],i)=>{let e=elem('div',null,'story-fact');e.append(elem('strong',a),elem('span',b));revealAppend(facts,e,500+i*150);});inner.append(facts);}
 if(data.list){const l=elem('div',null,'story-list');data.list.forEach(([a,b,c],i)=>{const d=elem('article',null,'story-item');d.append(elem('h3',a),elem('strong',b));if(c)d.append(elem('p',c));revealAppend(l,d,360+i*115);});inner.append(l);}
 if(data.links){const row=elem('div',null,'story-sources');data.links.forEach(([label,url])=>{const a=elem('a',label+' ↗');a.href=url;a.target='_blank';a.rel='noopener';row.append(a);});revealAppend(inner,row,650);}
 if(data.contact){const row=elem('div',null,'story-contact');const a=elem('a','GitHub ↗');a.href='https://github.com/hib50';a.target='_blank';a.rel='noopener';const b=elem('button','Explore projects ↗');b.type='button';b.onclick=()=>go(2);const li=elem('a','LinkedIn ↗');li.href='https://ca.linkedin.com/in/hassaniib';li.target='_blank';li.rel='noopener';row.append(a,li,b);revealAppend(inner,row,480);}
 show(story,true);inner.scrollTop=0;
}
function go(n){
 if(!window.labUI?.entered)return;n=clamp(n,0,stageNames.length-1);if(n===stage&&!project&&(phase==='story'||phase==='gallery'))return;clearTimeout(storyTimer);clearCase();stage=n;setProgress(n);show(story,false);show(gallery,false);
 if(n===0||n===1){
   introViewed=true;phaseSet('story');focus(n===0?'about':'interests',1.50);renderStory('profile',content.profile[n]);
   hint.textContent=n===0?'Scroll down to interests':'Scroll down to projects';
 }else if(n===2){
   if(!introViewed){go(0);return;}
   phaseSet('gallery');orient(0,.04,1);show(gallery,true);returnButton.hidden=true;hint.textContent='Select any project · Scroll down to achievements';enterGallery();
 }else if(n===3){
   phaseSet('story');focus('awards',1.45);renderStory('awards',{title:'Achievements and certifications',body:'Certifications and experience I have gained while studying engineering.',list:content.awards});hint.textContent='Scroll down to VP Finance';
 }else if(n>=4&&n<=8){
   phaseSet('story');if(n===4||n===8||!galleryView?.inside)focus('leadership',1.3);renderStory('leadership',content.leadershipChapters[n-4]);hint.textContent='Scroll down to '+stageNames[n+1];
 }else{
   phaseSet('story');focus('connect',1.2);renderStory('contact',{title:'Connect',sub:'Mechatronics, robotics and hardware',body:'I am interested in opportunities in robotics, automation, mechanical design and embedded hardware. You can find more of my work on GitHub.',contact:true});hint.textContent='Tour complete · Page Up to revisit · Esc to explore';
 }
 announce(stageNames[n]);
}
function free(){
 if(phase==='case')return;
 clearTimeout(storyTimer);show(story,false);show(gallery,false);phaseSet('free');progress.classList.remove('active');if(!galleryView?.inside)window.labPanorama?.unfocus();hint.textContent=introViewed?'Click an exhibit · Scroll down to resume':'Scroll down to begin · Click the desk monitor';
}
function back(){input.reset();if(project){galleryFromCase=true;go(2);return;}if(phase==='gallery'||phase==='story'){free();return;}if(introViewed)go(2);else go(0);}
function openSpot(id){
 if(!window.labUI?.entered)return;input.reset();
 if(!introViewed&&id!=='about'){introViewed=true;}
 if(id==='about'){go(0);return;}
 if(id==='awards'){go(3);return;}
 if(id==='leadership'){go(4);return;}
 if(id==='connect'){go(stageNames.length-1);return;}
 if(id==='hand')id='hexapod';
 if(projects[id]){if(phase==='gallery')selectExhibit(id);else {go(2);selectExhibit(id);}}
}
const exhibitOrder=['hexapod','pcb','rover','daylight','occupancy','vision'];
const shortNames={hexapod:'JetHexa',pcb:'RP2040 board',vision:'Gesture controlled turret',rover:'Autonomous rover',daylight:'Daylight harvesting',occupancy:'Occupancy lighting'};
const galleryScene=$('gallery-stage'),galleryFallback=$('gallery-fallback'),galleryCanvas=$('gallery-canvas'),markers=$('gallery-markers'),selection=$('gallery-selection');
let galleryFromCase=false,layoutPromise=null;
function renderGallery(){
 const list=$('project-list');
 const mark=(id,on)=>{gallery.querySelectorAll('[data-project="'+id+'"]').forEach(e=>e.classList.toggle('exhibit-hover',on));$('cursor').classList.toggle('hover',on);};
 const bindHover=b=>{let id=b.dataset.project;b.addEventListener('pointerenter',()=>mark(id,true));b.addEventListener('pointerleave',()=>mark(id,false));b.addEventListener('focus',()=>mark(id,true));b.addEventListener('blur',()=>mark(id,false));};
 exhibitOrder.forEach((id)=>{const p=projects[id],b=elem('button',shortNames[id]);b.type='button';b.dataset.project=id;b.onclick=()=>selectExhibit(id);bindHover(b);list.append(b);});
 layoutPromise=fetch('./assets/live/layout.json?v=tour12').then(r=>{if(!r.ok)throw Error('Gallery data unavailable');return r.json();}).then(a=>{
  galleryLayout=a;markers.replaceChildren();
  // Preload the high-quality tiled WebP, preserving the initial direct image if a part fails.
  if(a.galleryImageParts)Promise.all(a.galleryImageParts.map(p=>fetch('./assets/showcase/'+p).then(r=>{if(!r.ok)throw Error('Image part unavailable');return r.arrayBuffer();}))).then(parts=>{
    const u=URL.createObjectURL(new Blob(parts,{type:'image/webp'})),im=new Image();im.onload=()=>{galleryFallback.src=u;};im.onerror=()=>URL.revokeObjectURL(u);im.src=u;
  }).catch(()=>{});
  for(const [id,p] of Object.entries(a.exhibits)){if(!projects[id])continue;
   const b=elem('button',null,'gallery-marker');b.type='button';b.dataset.project=id;b.setAttribute('aria-label','Inspect '+projects[id].name);b.append(elem('i',null,'gallery-pin'),elem('span',shortNames[id]));b.onclick=()=>{if(!window.labUI?.recentDrag)selectExhibit(id);};bindHover(b);markers.append(b);
  }updateGalleryMarkers();return a;
 }).catch(e=>{console.warn(e);return null;});
}
function updateGalleryMarkers(){
 if(!galleryLayout||gallery.hidden||gallery.classList.contains('selecting')||gallery.classList.contains('approaching'))return;
 const w=galleryScene.clientWidth,h=galleryScene.clientHeight,iw=2240,ih=1260,scale=(w/h>=iw/ih?w/iw:Math.min(w/iw,h/ih));
 gallery.querySelectorAll('.gallery-marker').forEach(b=>{
  const data=galleryLayout.exhibits[b.dataset.project];
  const q=galleryView?.inside&&galleryCanvas.classList.contains('active')?galleryView.project(data.target):[(w-iw*scale)/2+data.uv[0]*iw*scale,(h-ih*scale)/2+data.uv[1]*ih*scale];
  if(!q||q[0]<10||q[0]>w-10||q[1]<10||q[1]>h-10){b.style.visibility='hidden';return;}b.style.visibility='';const x=Math.round(q[0]),y=Math.round(q[1]);if(b._x!==x||b._y!==y){b.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';b._x=x;b._y=y;}
 });
}
function preloadGallery(){
 if(galleryPromise)return galleryPromise;
 galleryPromise=Promise.all([layoutPromise,import('./gallery-view.js?v=tour12').then(m=>m.createGalleryView(galleryCanvas,()=>{updateGalleryMarkers();window.labUI?.updateHotspots();}))]).then(([layout,v])=>{if(!layout)throw Error('Layout unavailable');if(window.labUI?.entered&&!app.classList.contains('lab-live'))return null;galleryView=v;window.liveLab=v;galleryCanvas.classList.add('active');app.classList.add('lab-live');v.entrance();return v;}).catch(e=>{console.info('Gallery render fallback active.',e);return null;});return galleryPromise;
}
function enterGallery(){
 const token=++selectionToken;selectionActive=false;galleryReady=false;gallery.classList.remove('arrived','selecting','fallback-focus');galleryFallback.style.transform='';galleryFallback.style.transformOrigin='50% 50%';selection.textContent='';returnButton.hidden=true;
 const returning=galleryFromCase;galleryFromCase=false;
 // The fallback advances past the monitor via two camera-composed render views.
 // WebGL travels an actual curved path around the desk and toward the exhibits.
 if(!returning&&!reduced){gallery.classList.add('approaching');}
 else gallery.classList.remove('approaching');
 updateGalleryMarkers();
 const finish=()=>{if(token!==selectionToken||phase!=='gallery')return;galleryReady=true;gallery.classList.remove('approaching');gallery.classList.add('arrived');updateGalleryMarkers();};
 if(galleryView?.inside&&galleryLayout){
  galleryCanvas.classList.add('active');
  // A lost graphics context or a failed animation must not block the tour.
  const watchdog=setTimeout(finish,reduced?100:1900);
  try{Promise.resolve(galleryView.overview(galleryLayout,reduced)).catch(e=>console.info('Gallery camera unavailable',e)).finally(()=>{clearTimeout(watchdog);finish();});}catch(e){clearTimeout(watchdog);finish();}
 }else{
  setTimeout(finish,reduced||returning?10:1250);
  preloadGallery();
  // If initialization finishes mid-tour, switch at the next visit instead of
  // snapping from the offline composition to a different camera projection.
 }
}
async function selectExhibit(id){
 if(!projects[id]||selectionActive)return;input.reset();
 if(phase!=='gallery'){openCase(id);return;}
 const token=++selectionToken;$('cursor').classList.remove('hover');gallery.querySelectorAll('.exhibit-hover').forEach(e=>e.classList.remove('exhibit-hover'));selectionActive=true;galleryReady=false;gallery.classList.remove('approaching','arrived');gallery.classList.add('selecting');selection.textContent=shortNames[id];hint.textContent='Approaching exhibit…';
 const d=galleryLayout?.exhibits[id];let duration=reduced?0:1150;
 if(galleryView?.inside&&galleryCanvas.classList.contains('active')&&d){
  try{await Promise.race([galleryView.approach(d,duration),new Promise(r=>setTimeout(r,duration+550))]);}catch(e){console.info('Using direct project transition',e);}
 }else{
  const [x,y]=d?.uv||[.5,.5],w=galleryScene.clientWidth,h=galleryScene.clientHeight,s=(w/h>=2240/1260?w/2240:Math.min(w/2240,h/1260)),px=(w-2240*s)/2+x*2240*s,py=(h-1260*s)/2+y*1260*s;
  galleryFallback.style.transformOrigin=px+'px '+py+'px';galleryFallback.style.transform='translate('+(w*.5-px)+'px,'+(h*.49-py)+'px) scale(2.65)';gallery.classList.add('fallback-focus');
  await new Promise(r=>setTimeout(r,duration));
 }
 if(!reduced)await new Promise(r=>setTimeout(r,350));
 if(token!==selectionToken||phase!=='gallery')return;
 galleryFromCase=true;openCase(id);
}
function drawFlow(nodes){
 diagram.replaceChildren();const track=elem('div',null,'flow-track');diagram.append(track);
 nodes.forEach(([title,desc],i)=>{const d=elem('div',null,'flow-node');d.style.setProperty('--delay',(180+i*650)+'ms');d.style.setProperty('--node',i);const titleEl=elem('strong',title),detail=elem('small',desc);d.append(titleEl,detail);track.append(d);
 if(!reduced){titleEl.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:340,delay:260+i*650,fill:'both',easing:'steps('+Math.max(8,Math.min(32,title.length))+')'});}
 });
}
async function prepareRover(){
 if(!poses){try{const r=await fetch(asset('rover-poses.json'));if(r.ok)poses=await r.json();}catch{}}
 if(!modelPromise&&!reduced){
  modelPromise=import('./rover-view.js?v=afterhours8').then(m=>m.createRoverView(canvas,asset,()=>{if(project==='rover'&&visual.dataset.mode==='rover')placeCallouts();})).then(m=>{model=m;if(project==='rover'&&visual.dataset.mode==='rover'&&poses){visual.classList.add('webgl');model.show(poses[roverIndex],true);}return m;}).catch(e=>{console.info('Using rendered model inspection.',e);return null});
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
 const occupied=[];let i=0;for(const el of callouts.children){
  const k=el.dataset.key;let v;
  if(usingModel&&p.anchors[k])v=model.project(p.anchors[k],k);
  else if(p.screenAnchors[k]){let a=p.screenAnchors[k];v=[(w-iw)/2+a[0]*iw,(h-ih)/2+a[1]*ih];}
  if(!v||!Number.isFinite(v[0])||v[0]<0||v[0]>w||v[1]<0||v[1]>h){el.style.display='none';continue;}el.style.display='';
  const [x,y]=v,t=el.children[2],tw=Math.max(80,t.offsetWidth||110),right=x<w*.53;
  // Labels move with the projected component and avoid the viewport edges.
  let tx=right?Math.min(w-tw-9,x+Math.min(125,w*.19)):Math.max(7,x-Math.min(160,w*.25)-tw*.45);
  let ty=clamp(y+((i%2)?35:-42),17,h-17);
  for(let tries=0;tries<6&&occupied.some(o=>tx<o.x+o.w+8&&tx+tw+8>o.x&&Math.abs(ty-o.y)<27);tries++)ty=clamp(ty+(tries%2===0?32:-64),17,h-17);
  occupied.push({x:tx,w:tw,y:ty});let endX=right?tx:tx+tw,endY=ty,len=Math.hypot(endX-x,endY-y);
  Object.assign(el.children[0].style,{left:x+'px',top:y+'px'});
  Object.assign(el.children[1].style,{left:x+'px',top:y+'px',width:len+'px',transform:'rotate('+Math.atan2(endY-y,endX-x)+'rad)'});
  Object.assign(t.style,{left:tx+'px',top:ty+'px'});i++;
 }
}
function openCase(id){
 if(!introViewed){go(0);return;}if(!projects[id])return;
 input.block();show(story,false);show(gallery,false);project=id;chapter=0;stage=2;phaseSet('case');galleryView?.pause();show(caseEl,true);returnButton.hidden=false;renderChapter();
 if(id==='rover'){prepareRover().then(()=>{if(project==='rover'){const ch=projects.rover.chapters[chapter];if(ch.pose!==undefined){model&&poses?.[ch.pose]&&model.show(poses[ch.pose],true);placeCallouts();}}});}
}
function renderChapter(){
 const p=projects[project],ch=p.chapters[chapter];if(!p||!ch)return;
 chapterCleanup?.();chapterCleanup=null;
 const d=window.chapterVisuals?.design(project,chapter)||{kind:'flow',layout:'inspect',accent:'#83b9ff',key:project+'-'+chapter};
 caseEl.dataset.layout=d.layout;caseEl.dataset.visual=d.kind;caseEl.dataset.chapter=d.key;caseEl.style.setProperty('--chapter-accent',d.accent);
 copy.replaceChildren();copy.classList.add('scroll-copy');copy.scrollTop=0;
 const eyebrow=elem('p',p.category,'case-sub');revealAppend(copy,eyebrow,80);
 const title=elem('h2',null,'chapter-title');title.setAttribute('aria-label',ch.title);
 ch.title.split(' ').forEach((word,i)=>{const w=elem('span',word,'title-word');w.setAttribute('aria-hidden','true');w.style.setProperty('--word-delay',(90+i*47)+'ms');title.append(w,document.createTextNode(' '));});copy.append(title);
 const body=elem('p',null,'case-body');const sentences=ch.body.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)||[ch.body];
 let sentenceIndex=0;for(const sentence of sentences){const span=elem('span',sentence,'chapter-sentence');span.style.setProperty('--sentence-delay',(330+sentenceIndex++*115)+'ms');body.append(span);}copy.append(body);
 if(ch.facts){const facts=elem('div',null,'case-facts');ch.facts.forEach(([a,b],i)=>{const item=elem('div',null,'case-fact');item.style.setProperty('--fact-delay',(510+i*140)+'ms');item.append(elem('strong',a),elem('span',b));facts.append(item);});copy.append(facts);}
 const bc=caseEl.querySelector('.case-breadcrumb');bc.textContent='Projects / ';bc.append(elem('span',p.name));caseEl.querySelector('.case-track i').style.width=((chapter+1)/p.chapters.length*100)+'%';
 const ix=$('case-index');ix.replaceChildren(elem('span',String(chapter+1).padStart(2,'0')),document.createTextNode(' / '+String(p.chapters.length).padStart(2,'0')));
 frameToken++;callouts.replaceChildren();photo.removeAttribute('src');photo.alt='';diagram.replaceChildren();hexView?.pause();turretView?.pause();
 visual.classList.remove('chapter-enter');void visual.offsetWidth;visual.classList.add('chapter-enter');
 if(ch.pose!==undefined&&project==='rover'){
   visual.dataset.mode='rover';roverIndex=ch.pose;setFallbackPose(ch.pose);visual.classList.toggle('webgl',!!model);if(model&&poses?.[ch.pose])model.show(poses[ch.pose],false);
   caption.textContent=model?'Drag to orbit · Scroll down to inspect the next component':'Component visualization · Scroll down to advance';
   placeCallouts();
 }else if(ch.model==='turret'){
   model?.pause?.();visual.dataset.mode='photo';visual.classList.remove('webgl');photo.src=asset('turret-model.jpg');photo.alt='Visual reconstruction of the foam toy demonstrator';caption.textContent='Visual reconstruction based on the referenced foam dart build.';
   if(!turretPromise)turretPromise=import('./turret-view.js?v=engineering10').then(m=>m.createTurretView($('turret-canvas'))).then(v=>{turretView=v;return v;}).catch(e=>{console.info('Using rendered turret illustration',e);return null;});
   turretPromise.then(v=>{if(v&&project==='vision'&&projects[project].chapters[chapter]===ch){visual.dataset.mode='turret';v.show(ch.turretPose||'neutral',reduced);caption.textContent='Visual reconstruction. Drag to orbit.';}});
 }else if(ch.model==='hex'){
   model?.pause?.();visual.dataset.mode='hex';visual.classList.remove('webgl');caption.textContent='Interactive reconstruction based on the Hiwonder robot description. Drag to orbit.';
   if(!hexPromise&&!reduced){hexPromise=import('./hex-view.js?v=engineering9').then(m=>m.createHexView($('hex-canvas'))).then(v=>{hexView=v;return v;}).catch(e=>{console.info('JetHexa model unavailable',e);return null;});}
   if(reduced&&!hexPromise)hexPromise=import('./hex-view.js?v=engineering9').then(m=>m.createHexView($('hex-canvas'))).then(v=>{hexView=v;return v;}).catch(()=>null);
   hexPromise?.then(v=>{if(v&&project==='hexapod'&&projects[project].chapters[chapter]===ch){v.show(ch.hexPose||'neutral',reduced);if(ch.hexPose==='lift')caption.textContent='Illustrative front leg lift. Drag to inspect.';}else if(!v&&project==='hexapod'&&projects[project].chapters[chapter]===ch){visual.dataset.mode='diagram';chapterCleanup=window.chapterVisuals.graphic(diagram,'pointcloud',ch,project,reduced);caption.textContent='';}});
 }else if(ch.photo){
   model?.pause?.();visual.dataset.mode='photo';visual.classList.remove('webgl');photo.src=asset(ch.photo);photo.alt=ch.caption||ch.title;caption.textContent=ch.caption||'';
 }else if(d.kind==='reading'){
   model?.pause?.();visual.dataset.mode='reading';visual.classList.remove('webgl');caption.textContent='';
 }else{
   model?.pause?.();visual.dataset.mode='diagram';visual.classList.remove('webgl');if(window.chapterVisuals){chapterCleanup=window.chapterVisuals.graphic(diagram,ch.visual||d.kind,ch,project,reduced);}else{drawFlow(ch.diagram||[]);}caption.textContent='';
 }
 hint.textContent=chapter===p.chapters.length-1?'Scroll down to return to projects':'Scroll down for the next part · Esc to return to projects';announce(p.name+' — '+ch.title);
}
function advance(dir){
 if(!window.labUI?.entered)return false;
 if(selectionActive)return false;
 if(project){const p=projects[project];let n=chapter+dir;if(n<0||n>=p.chapters.length){galleryFromCase=true;go(2);return true;}chapter=n;renderChapter();return true;}
 if(phase==='arrival'){go(0);return true;}
 if(phase==='free'){go(introViewed?clamp(stage<0?0:stage+dir,0,stageNames.length-1):0);return true;}
 const next=clamp(stage+dir,0,stageNames.length-1);
 if(next===stage)return false;
 go(next);return true;
}
const input=window.TourInput.createTourInput(advance);
function step(dir){return input.step(dir);}
function wheel(delta,mode=0){return input.wheel(window.TourInput.normalizedDelta(delta,mode,innerHeight));}
returnButton.onclick=()=>{input.reset();galleryFromCase=true;go(2);};
window.addEventListener('resize',()=>{if(galleryView?.active)galleryView.resize();updateGalleryMarkers();placeCallouts();model?.resize?.();hexView?.resize();turretView?.resize();});
window.studio={get freeMode(){return phase==='free'||phase==='arrival'||(phase==='gallery'&&!selectionActive&&galleryReady)}, get galleryMode(){return phase==='gallery'},prepareLive:preloadGallery,async enterLive(instant=false){const v=await preloadGallery();if(!v)return false;await v.enter(galleryLayout,instant||reduced);return true;},get inCase(){return !!project},get chapterIndex(){return chapter},get stageIndex(){return stage},get lastStage(){return stageNames.length-1},go,step,wheel,blockWheel(){input.block()},openSpot,free,back,onEnter(){phaseSet('arrival');hint.textContent='Scroll down to begin · Drag to look around';const q=new URLSearchParams(location.search);if(q.get('project')&&projects[q.get('project')]){introViewed=true;openCase(q.get('project'));} }};
renderGallery();
 preloadGallery();
 // Warm rendered fallback views progressively without blocking the entrance.
 setTimeout(()=>{for(let i=0;i<6;i++){const im=new Image();im.src=asset('rover-'+String(i).padStart(2,'0')+'.webp');}fetch(asset('rover-poses.json')).then(r=>r.ok?r.json():null).then(p=>{if(p)poses=p;}).catch(()=>{});},1800);
})();
