import {THREE,GLTFLoader,RoomEnvironment} from './vendor-runtime.js?v=inspection1';
import {dressLab} from './lab-dressing.js?v=afterhours8';
import {buildHexapod,refineRover} from './hardware-models.js?v=engineering9';
import {buildLighting} from './lighting-models.js?v=tour12';
import {buildTurret} from './turret-model.js?v=engineering10';
const B=a=>new THREE.Vector3(a[0],a[2],-a[1]),C=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=t=>t*t*(3-2*t);
export async function createGalleryView(canvas,changed){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const pixelRatio=()=>Math.min(Math.max(devicePixelRatio||1,1.35),1.85,Math.sqrt(5900000/Math.max(1,canvas.clientWidth*canvas.clientHeight)));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
 // One static shadow pass; lower material/light complexity leaves the budget
 // for a crisp, high-resolution view and responsive camera.
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x070c15);
 const pmrem=new THREE.PMREMGenerator(renderer),env=new RoomEnvironment();scene.environment=pmrem.fromScene(env,.04).texture;scene.environmentIntensity=.19;env.dispose();pmrem.dispose();
 const camera=new THREE.PerspectiveCamera(50,16/9,.055,65);
 scene.add(new THREE.HemisphereLight(0xadc8f6,0x2c1719,.70));
 function point(x,y,z,color,intensity,distance){const l=new THREE.PointLight(color,intensity,distance,2);l.position.copy(B([x,y,z]));scene.add(l);}
 point(-3.7,6.1,3.26,0xa0c5ff,34,9);
 point(3.7,6.3,3.24,0xffd3ab,30,9);
 point(0,9.0,3.5,0x82acff,18,7);
 point(-1.5,2.7,2.75,0x94baff,12,5);
 const shadow=new THREE.DirectionalLight(0xdbe9ff,1.07);shadow.position.copy(B([-.45,3.0,3.37]));shadow.target.position.copy(B([0,7.3,1.55]));shadow.castShadow=true;shadow.shadow.mapSize.set(1536,1536);Object.assign(shadow.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.1,far:20});shadow.shadow.bias=-.00045;shadow.shadow.normalBias=.027;scene.add(shadow,shadow.target);
 const manifest=await fetch('./assets/live/model.json').then(r=>{if(!r.ok)throw Error('Lab model unavailable');return r.json()});
 const files=await Promise.all(manifest.parts.map(p=>fetch('./assets/live/'+p).then(r=>{if(!r.ok)throw Error('Lab model part missing');return r.arrayBuffer()})));
 const data=await new Response(new Blob(files).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const gltf=await new Promise((res,rej)=>new GLTFLoader().parse(data,'',res,rej));
 // Replace the generic leg exhibit with a dimensional reconstruction, and
 // relocate occupancy lighting to the former standalone hand station.
 const remove=[];gltf.scene.traverse(o=>{
  if(!o.isMesh)return;const n=o.name.replace(/_/g,' '),p=o.position;
  if(/^(Hexapod lower plate|Hexapod top frame|Hexapod battery housing|Green leg link|Black servo housing|Circular servo horn|Rubber foot|Frame aluminium screw|Depth camera housing|RGB-D lens|Camera glass|Lidar sensor housing|Lidar trim)/i.test(n))remove.push(o);
  else if(p.x<-3.9&&p.x>-5.4&&p.y>1.65&&p.y<1.91&&p.z<-6.9&&p.z>-8.05&&!/display top|pedestal|red inlay/.test(n))remove.push(o);
  else if(/^(Gesture turret base|Pan servo housing|Tilt yoke|Camera cradle|Camera lens)/.test(n)&&p.z<-8.8)remove.push(o);
  else if(p.x>-.92&&p.x<-.25&&p.y>1.99&&p.y<2.18&&p.z<-8.8&&p.z>-9.35&&/^(PCB substrate|MCU package|SMD pads|Gold header|USB connector|Chip resistor|PCB trace)/.test(n))remove.push(o);
  else if(/^(Hand support|Hand wrist|Hand palm|Articulated linkage|Joint housing|Finger tip|Thumb link|Thumb joint)/.test(n))remove.push(o);
  else if(/^(Fixture housing|Luminaire|PIR sensor module|Motion sensor dome|Optical panel housing|LED panel diffuser|Black optical tunnel enclosure|Sensor breakout|Sensor front chip)/.test(n))remove.push(o);
  else if(/^(Occupancy sensing raised pedestal|Occupancy sensing satin display top|Occupancy sensing front red inlay)/.test(n))remove.push(o);
 });
 for(const o of remove)o.removeFromParent();
 for(const [kind,x,y,z] of [['daylight',2.3,1.24,-7.1],['occupancy',4.61,1.13,-7.46]]){const rig=buildLighting(THREE,kind);rig.position.set(x,y,z);gltf.scene.add(rig);}
 // Add the actual six leg configuration at the existing display height.
 const hex=buildHexapod(THREE);hex.root.rotation.y=.12;hex.root.updateMatrixWorld(true);
 const hb=new THREE.Box3().setFromObject(hex.root),hs=hb.getSize(new THREE.Vector3()),hc=hb.getCenter(new THREE.Vector3());
 // Keep a clear border on the tabletop and place every foot on the finish.
 const sf=Math.min(1.95/hs.x,1.57/hs.z,1.04/hs.y);hex.root.scale.setScalar(sf);
 hex.root.position.set(-4.62-hc.x*sf,1.11-hb.min.y*sf,-7.46-hc.z*sf);gltf.scene.add(hex.root);
 const turret=buildTurret(THREE);turret.root.rotation.y=.22;turret.root.updateMatrixWorld(true);
 const tb=new THREE.Box3().setFromObject(turret.root),ts=tb.getSize(new THREE.Vector3()),tc=tb.getCenter(new THREE.Vector3());
 const tf=Math.min(1.30/ts.x,1.06/ts.z,.95/ts.y);turret.root.scale.setScalar(tf);
 turret.root.position.set(-.98-tc.x*tf,1.93-tb.min.y*tf,-9.35-tc.z*tf);gltf.scene.add(turret.root);
 refineRover(THREE,gltf.scene);
 const dressing=dressLab(THREE,gltf.scene,scene);
 gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=!o.material?.transparent&&!o.material?.isMeshBasicMaterial;o.receiveShadow=!o.material?.transparent&&!o.material?.isMeshBasicMaterial;}});
 // Batch immovable architectural meshes by material and attribute layout. This
 // preserves the Blender geometry exactly, while reducing hundreds of draw calls.
 gltf.scene.updateMatrixWorld(true);
 const batches=new Map(), staticMeshes=[];
 gltf.scene.traverse(o=>{
  if(!o.isMesh||!o.geometry||Array.isArray(o.material)||o.material?.transparent||o.isSkinnedMesh)return;
  let parent=o;while(parent){if(/^Door(Left|Right)Live$/.test(parent.name))return;parent=parent.parent;}
  const g=o.geometry;if(!g.attributes.position||!g.attributes.normal)return;
  const names=Object.keys(g.attributes).sort();if(names.some(n=>g.attributes[n].isInterleavedBufferAttribute))return;
  const key=o.material.uuid+'|'+names.map(n=>n+':'+g.attributes[n].itemSize+':'+g.attributes[n].array.constructor.name+':'+g.attributes[n].normalized).join('|');
  if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);
 });
 for(const group of batches.values()){
  if(group.length<2)continue;
  const geometries=group.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld));
  const names=Object.keys(geometries[0].attributes),merged=new THREE.BufferGeometry();let size=0,ic=0;
  for(const g of geometries){size+=g.attributes.position.count;ic+=g.index?.count||g.attributes.position.count;}
  for(const n of names){const a=geometries[0].attributes[n],dest=new a.array.constructor(size*a.itemSize);let off=0;for(const g of geometries){const ar=g.attributes[n].array;dest.set(ar,off);off+=ar.length;}merged.setAttribute(n,new THREE.BufferAttribute(dest,a.itemSize,a.normalized));}
  const indices=new Uint32Array(ic);let v=0,k=0;for(const g of geometries){const count=g.index?.count||g.attributes.position.count;for(let i=0;i<count;i++)indices[k++]=v+(g.index?g.index.getX(i):i);v+=g.attributes.position.count;g.dispose();}
  merged.setIndex(new THREE.BufferAttribute(indices,1));merged.computeBoundingSphere();
  const mesh=new THREE.Mesh(merged,group[0].material);mesh.name='Static material batch';mesh.castShadow=!mesh.material.isMeshBasicMaterial;mesh.receiveShadow=!mesh.material.isMeshBasicMaterial;scene.add(mesh);for(const o of group)staticMeshes.push(o);
 }
 // Keep the two door groups individually animatable, and don't batch transparency.
 for(const o of staticMeshes)o.removeFromParent();
 // Finish the rear corridor as a closed physical space for full 360-degree exploration.
 const hallmat=dressing.walls,hallTrim=dressing.trim;
 function hallBox(p,d,mat){const mesh=new THREE.Mesh(new THREE.BoxGeometry(d[0],d[2],d[1]),mat);mesh.position.copy(B(p));mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;}
 hallBox([0,-5.66,1.9],[12.6,.18,3.8],hallmat);
 const rearStrip=new THREE.MeshBasicMaterial({color:0x4777ff,toneMapped:false}),rearRed=new THREE.MeshBasicMaterial({color:0xff284c,toneMapped:false});
 hallBox([0,-5.54,3.44],[12.3,.035,.035],rearStrip);hallBox([0,-5.54,.22],[12.3,.035,.025],rearRed);
 for(const x of [-4,-2,0,2,4])hallBox([x,-5.54,1.9],[.025,.02,3.45],hallTrim);
 scene.add(gltf.scene);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const doors=['DoorLeftLive','DoorRightLive'].map(n=>gltf.scene.getObjectByName(n)).filter(Boolean),doorOrigins=doors.map(d=>d.position.clone());
 let active=false,raf=0,current=null,motion=null,inside=false,doorFactor=0;
 let w=0,h=0,ratio=0,normalRatio=1,qualityMoving=0,lastTime=0,lastMarkers=0,restTimer=0;
 let yaw=0,pitch=0,targetYaw=0,targetPitch=0,hoverX=0,hoverY=0,parallaxX=0,parallaxY=0,edgeX=0,edgeY=0,dragMode=false,dirty=true;
 const entrancePose={position:[0,-4.53,1.78],target:[0,2.8,1.72],lens:17.2};
 function invalid(){dirty=true;if(!raf&&active)raf=requestAnimationFrame(tick);}
 function resize(force=false){const nw=canvas.clientWidth,nh=canvas.clientHeight;if(!nw||!nh)return;normalRatio=pixelRatio();const nr=qualityMoving?Math.min(normalRatio,Math.max(1,Math.sqrt(2600000/(nw*nh)))):normalRatio;
  if(force||nw!==w||nh!==h||Math.abs(nr-ratio)>.02){w=nw;h=nh;ratio=nr;renderer.setPixelRatio(nr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
  invalid();
 }
 function pose(p){return {p:B(p.position),t:B(p.target),lens:p.lens};}
 function angle(v){const d=v.t.clone().sub(v.p).normalize();return {yaw:Math.atan2(d.x,-d.z),pitch:Math.asin(C(d.y,-1,1))};}
 function direction(y,p){return new THREE.Vector3(Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p));}
 function matchAngle(y,ref){return ref+Math.atan2(Math.sin(y-ref),Math.cos(y-ref));}
 function door(t){doorFactor=t;doors.forEach((d,i)=>{d.position.copy(doorOrigins[i]);d.position.x+=Math.sign(doorOrigins[i].x)*2.04*t;});}
 function setPose(v){current=v;const a=angle(v);yaw=targetYaw=matchAngle(a.yaw,yaw);pitch=targetPitch=a.pitch;parallaxX=parallaxY=hoverX=hoverY=edgeX=edgeY=0;dirty=true;}
 function stop(){if(motion){const m=motion;motion=null;m.resolve(false);}clearTimeout(restTimer);cancelAnimationFrame(raf);raf=0;lastTime=0;}
 function requestRest(){clearTimeout(restTimer);restTimer=setTimeout(()=>{if(!motion&&!dragMode&&qualityMoving){qualityMoving=0;resize();}},180);}
 function render(now,force=false){
  if(!active||!current)return;
  camera.position.copy(current.p);camera.lookAt(current.p.clone().add(direction(yaw+parallaxX,pitch+parallaxY)));
  if(Math.abs(camera.getFocalLength()-current.lens)>.001)camera.setFocalLength(current.lens);
  camera.updateMatrixWorld();renderer.render(scene,camera);dirty=false;
  // Project markers at most once per alternate frame, and always on the final frame.
  if(force||now-lastMarkers>=30){changed();lastMarkers=now;}
 }
 function tick(now){
  raf=0;if(!active||!current)return;
  const dt=lastTime?C((now-lastTime)/1000,.001,.075):1/60;lastTime=now;
  let moving=false;
  if(motion){
   const m=motion,t=C((now-m.start)/m.duration,0,1),s=ease(t);
   if(m.points.length===2){const a=m.points[0],b=m.points[1];current={p:a.p.clone().lerp(b.p,s),t:a.t.clone().lerp(b.t,s),lens:a.lens+(b.lens-a.lens)*s};}
   else {const k=s*(m.points.length-1),i=Math.min(m.points.length-2,Math.floor(k)),f=k-i,a=m.points[i],b=m.points[i+1];current={p:m.path.getPoint(s),t:m.targets.getPoint(s),lens:a.lens+(b.lens-a.lens)*f};}
   const a=angle(current);yaw=targetYaw=matchAngle(a.yaw,yaw);pitch=targetPitch=a.pitch;m.onFrame?.(t);dirty=true;
   if(t>=1){setPose(m.points.at(-1));motion=null;m.resolve(true);requestRest();}else moving=true;
  }else{
   if(!dragMode&&(Math.abs(edgeX)+Math.abs(edgeY)>.01)){targetYaw+=edgeX*dt*.68;targetPitch=C(targetPitch+edgeY*dt*.38,-1.22,1.22);}
   const k=1-Math.exp(-dt*16),hp=1-Math.exp(-dt*8);
   const dy=targetYaw-yaw,dp=targetPitch-pitch,dx=hoverX-parallaxX,dh=hoverY-parallaxY;
   if(Math.abs(dy)+Math.abs(dp)+Math.abs(dx)+Math.abs(dh)>.00055){yaw+=dy*k;pitch+=dp*k;parallaxX+=dx*hp;parallaxY+=dh*hp;dirty=true;moving=true;}
   else{if(dirty||Math.abs(dy)+Math.abs(dp)+Math.abs(dx)+Math.abs(dh)>.00001){yaw=targetYaw;pitch=targetPitch;parallaxX=hoverX;parallaxY=hoverY;dirty=true;}}
   if(moving){current={...current,t:current.p.clone().add(direction(yaw,pitch))};}
  }
  // Only adapt on a sustained slow camera run. At ordinary full-HD sizes the
  // buffer stays native; after motion, restore the high-DPI stationary image.
  if(moving&&dt>.040&&normalRatio>1.08&&!qualityMoving){qualityMoving=1;resize();}
  if(dirty)render(now,!moving);
  if(moving||dirty){if(!raf)raf=requestAnimationFrame(tick);}else{lastTime=0;requestRest();}
 }
 function trip(points,duration,onFrame){
  stop();active=true;dragMode=false;hoverX=hoverY=edgeX=edgeY=parallaxX=parallaxY=0;resize();
  if(!duration||points.length===1){onFrame?.(1);setPose(points.at(-1));render(performance.now(),true);return Promise.resolve(true);}
  setPose(points[0]);const path=points.length>2?new THREE.CatmullRomCurve3(points.map(p=>p.p),false,'centripetal'):null;
  const targets=points.length>2?new THREE.CatmullRomCurve3(points.map(p=>p.t),false,'centripetal'):null;
  return new Promise(resolve=>{motion={points,start:performance.now(),duration,onFrame,path,targets,resolve};invalid();});
 }
 function entrance(){inside=false;door(0);return trip([pose(entrancePose)],0);}
 async function enter(layout,instant){const end=pose(layout.arrival);
  if(instant){door(1);inside=true;return trip([end],0);}
  const a=pose(entrancePose);await trip([a,a],900,t=>door(ease(t)));
  // The actual camera passes through the glass doorway, with a subtle reveal of
  // the introduction workstation before settling on the engineering lab.
  await trip([a,pose({position:[0,-.75,1.76],target:[-.18,5.1,1.52],lens:15.3}),pose({position:[.03,.24,1.80],target:[-.34,6.4,1.52],lens:14.8}),end],2900);
  inside=true;return true;
 }
 function overview(layout,instant=false){return trip([current||pose(layout.arrival),pose(layout.gallery)],instant?0:1450);}
 function approach(d,duration=1300){
  const end=pose(d.camera),start=current||end,x=d.target[0],y=d.target[1],z=d.target[2];
  const mid=pose({position:[x*.55,Math.min(y-2.15,6.45),Math.min(3.22,z+.89)],target:d.target,lens:20});
  return trip([start,mid,end],duration);
 }
 function focus(id,layout,duration=1250){const d=layout.spots?.[id];if(d)return trip([current||pose(layout.arrival),pose(d)],duration);}
 function look(dx,dy){if(!active||!current||motion)return;dragMode=true;hoverX=hoverY=edgeX=edgeY=0;targetYaw-=C(dx,-180,180)*.0037;targetPitch=C(targetPitch+C(dy,-100,100)*.0029,-1.23,1.23);invalid();}
 function hoverLook(x,y,allowEdge=true){if(!active||!current||motion||dragMode)return;hoverX=C(x,-1,1)*.050;hoverY=C(-y,-1,1)*.035;edgeX=allowEdge?Math.sign(x)*Math.max(0,(Math.abs(x)-.89)/.11):0;edgeY=allowEdge?-Math.sign(y)*Math.max(0,(Math.abs(y)-.92)/.08):0;invalid();}
 function finish(){dragMode=false;edgeX=edgeY=0;invalid();requestRest();}
 const projected=new THREE.Vector3(),viewPos=new THREE.Vector3();
 function projectWorld(p){if(!active||!current)return null;projected.set(...p);const depth=-viewPos.copy(projected).applyMatrix4(camera.matrixWorldInverse).z;if(depth<.055)return null;projected.project(camera);if(projected.z>1||projected.z<-1)return null;return{x:(projected.x*.5+.5)*w,y:(-projected.y*.5+.5)*h,depth};}
 function project(p){let q=projectWorld([p[0],p[2],-p[1]]);return q?[q.x,q.y]:null;}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;inside=false;stop();canvas.classList.remove('active');document.getElementById('app').classList.remove('lab-live');changed();});
 return{entrance,enter,overview,approach,focus,project,projectWorld,resize,look,hoverLook,finish,get inside(){return inside;},get active(){return active;},get moving(){return !!motion;},pause(){active=false;stop();},stats(){return{drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,width:canvas.width,height:canvas.height}}};
}
