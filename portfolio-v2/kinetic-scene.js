import {THREE,GLTFLoader,RoomEnvironment} from './vendor-runtime.js?v=inspection1';
const canvas=document.getElementById('kinetic-canvas'),visual=document.getElementById('visual');
const v=(x,y,z)=>new THREE.Vector3(x,y,z),fromBlender=p=>v(p[0],p[2],-p[1]),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t),rad=THREE.MathUtils.degToRad;
let renderer,scene,camera,root,path,p=0,drawRequested=false,yawOffset=0,pitchOffset=0,drag=null,basePose,ready=false;
function light(color,intensity,x,y,z){const l=new THREE.PointLight(color,intensity,35,2);l.position.set(x,y,z);scene.add(l);}
function render(){drawRequested=false;if(renderer&&ready)renderer.render(scene,camera);}
function invalidate(){if(!drawRequested){drawRequested=true;requestAnimationFrame(render);}}
function pose(progress){
 let a=path[0],b=path[1];for(let i=0;i<path.length-1;i++){a=path[i];b=path[i+1];if(progress<=b.p+1e-8)break;}
 const t=smooth(clamp((progress-a.p)/(b.p-a.p),0,1));
 return {target:fromBlender(a.target.map((n,i)=>mix(n,b.target[i],t))),yaw:mix(a.yaw,b.yaw,t),elev:mix(a.elev,b.elev,t),distance:mix(a.distance,b.distance,t)};
}
function apply(){
 if(!ready)return;basePose=pose(p);
 const a=rad(basePose.yaw+yawOffset),e=rad(clamp(basePose.elev+pitchOffset,6,82)),d=basePose.distance;
 camera.position.copy(basePose.target).add(v(Math.sin(a)*Math.cos(e)*d,Math.sin(e)*d,Math.cos(a)*Math.cos(e)*d));
 camera.lookAt(basePose.target);camera.updateMatrixWorld();invalidate();
}
function setProgress(progress){
 if(!ready)return;
 if(Math.abs(progress-p)>.001&&!drag){yawOffset=0;pitchOffset=0;}
 p=clamp(progress,0,1);apply();
}
function size(){if(!renderer||!camera)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.fov=Math.min(78,Math.max(47,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(rad(29.4))/camera.aspect))));camera.updateProjectionMatrix();renderer.setSize(w,h,false);apply();}
async function load(){
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color('#17181c');scene.fog=new THREE.Fog('#17181c',12,38);
  const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(room,.045).texture;scene.environmentIntensity=.6;room.dispose();pmrem.dispose();
  camera=new THREE.PerspectiveCamera(47,1,.025,65);
  scene.add(new THREE.HemisphereLight(0xe8ecff,0x4d3b45,1.6));
  light(0x99b7ff,56,4,5,-3);light(0xff3148,38,-4,3,-1);light(0xcfe0ff,48,0,5,5);light(0xffffff,25,0,6,-4);
  const key=new THREE.SpotLight(0xf2f3ff,100,22,Math.PI/5,.7,2);key.position.set(1,7,3);key.target.position.set(0,.15,0);key.castShadow=true;key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00015;key.shadow.normalBias=.01;scene.add(key,key.target);
  path=await fetch('./inspection-path.json?v=1').then(r=>{if(!r.ok)throw Error('Camera path unavailable');return r.json()});
  const manifest=await fetch('./assets/kinetic/inspection-manifest.json').then(r=>{if(!r.ok)throw Error('Assembly unavailable');return r.json()});
  const chunks=await Promise.all(manifest.parts.map(f=>fetch('./assets/kinetic/'+f).then(r=>{if(!r.ok)throw Error('Assembly data unavailable');return r.arrayBuffer()})));
  const data=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(data,'./assets/kinetic/',resolve,reject));root=gltf.scene;scene.add(root);root.updateMatrixWorld(true);
  // Geometry is fixed throughout the inspection. Instancing is just a performance optimization.
  const batches=new Map();root.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.name!=='Floor';o.receiveShadow=true;if(Array.isArray(o.material)||o.material.transparent)return;const id=o.geometry.uuid+o.material.uuid;if(!batches.has(id))batches.set(id,[]);batches.get(id).push(o);});
  for(const items of batches.values()){if(items.length<2)continue;const first=items[0],inst=new THREE.InstancedMesh(first.geometry,first.material,items.length);inst.castShadow=true;inst.receiveShadow=true;items.forEach((o,i)=>{inst.setMatrixAt(i,o.matrixWorld);o.visible=false});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();scene.add(inst);}
  ready=true;window.kineticScene={setProgress, get view(){return {progress:p,position:camera.position.toArray(),target:basePose?.target.toArray(),yaw:yawOffset,elevation:pitchOffset}}};
  size();window.addEventListener('resize',size);setProgress(window.kineticUI?.progress||0);render();window.kineticUI?.ready();
 }catch(e){console.warn('Live GPU inspection unavailable; using rendered camera sequence.',e);renderer?.dispose();window.kineticUI?.fail();}
}
visual.addEventListener('pointerdown',e=>{if(!ready||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};visual.setPointerCapture(e.pointerId);visual.classList.add('orbiting');});
visual.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;yawOffset-=(e.clientX-drag.x)*.33;pitchOffset=clamp(pitchOffset+(e.clientY-drag.y)*.27,-55,55);drag.x=e.clientX;drag.y=e.clientY;apply();});
function stop(e){if(drag?.id===e.pointerId){drag=null;visual.classList.remove('orbiting');}}
visual.addEventListener('pointerup',stop);visual.addEventListener('pointercancel',stop);visual.addEventListener('lostpointercapture',stop);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;window.kineticScene=null;window.kineticUI?.fail()});
load();
