import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const canvas=document.getElementById('scene');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const entrance={p:v(0,1.72,5.12),t:v(0,1.75,0)};
const route=[
  {p:v(0,1.92,-1.2),t:v(0,1.55,-6.4)},
  {p:v(-1.80,1.74,-1.85),t:v(-4.13,1.35,-3.55)},
  {p:v(-2.25,1.64,-4.62),t:v(-4.37,1.53,-6.62)},
  {p:v(1.39,1.50,-3.94),t:v(-.03,1.04,-4.91)},
  {p:v(1.94,1.83,-1.65),t:v(4.12,1.43,-3.4)},
  {p:v(.15,1.89,-6.95),t:v(0,1.42,-8.82)},
  {p:v(-1.70,1.9,-7.25),t:v(-4.25,1.56,-9.1)},
  {p:v(.75,1.9,-7.35),t:v(4.25,1.68,-9.5)}
];
let renderer,composer,scene,camera,model,left,right,led,originalLed,frame,tween=null,doorTween=null;
let look=entrance.t.clone(), dirty=true;
function point(color,intensity,x,y,z,range=10){const obj=new THREE.PointLight(color,intensity,range,2);obj.position.set(x,y,z);scene.add(obj);return obj;}
function setPose(pose){camera.position.copy(pose.p);look.copy(pose.t);camera.lookAt(look);dirty=true;}
function animatePose(pose,time=1300){
  if(tween?.resolve)tween.resolve();
  if(reduced||time===0){setPose(pose);tween=null;return Promise.resolve();}
  return new Promise(resolve=>{tween={fromP:camera.position.clone(),fromT:look.clone(),toP:pose.p.clone(),toT:pose.t.clone(),start:performance.now(),duration:time,resolve};});
}
function animateDoors(open,time=1050){
  if(doorTween?.resolve)doorTween.resolve();
  if(!left||!right)return Promise.resolve();
  const x=open?3.02:1;
  if(reduced||time===0){left.position.x=-x;right.position.x=x;doorTween=null;return Promise.resolve();}
  return new Promise(resolve=>{doorTween={from:left.position.x,to:-x,start:performance.now(),duration:time,resolve};});
}
function setLed(ok){if(!led)return;dirty=true;if(ok){led.material=originalLed.clone();led.material.color.set('#287f50');led.material.emissive.set('#41ef95');led.material.emissiveIntensity=2.1;}else led.material=originalLed;}
function update(now){
  frame=requestAnimationFrame(update);
  if(tween){
    dirty=true;const k=Math.min(1,(now-tween.start)/tween.duration),e=k*k*(3-2*k);
    camera.position.lerpVectors(tween.fromP,tween.toP,e);look.lerpVectors(tween.fromT,tween.toT,e);camera.lookAt(look);
    if(k>=1){const done=tween.resolve;tween=null;done();}
  }
  if(doorTween){dirty=true;const k=Math.min(1,(now-doorTween.start)/doorTween.duration),e=k*k*(3-2*k);left.position.x=THREE.MathUtils.lerp(doorTween.from,doorTween.to,e);right.position.x=-left.position.x;if(k>=1){const done=doorTween.resolve;doorTween=null;done();}}
  if(dirty){if(composer)composer.render();else renderer.render(scene,camera);dirty=false;window.labUI?.updateHotspots();}
}
function resize(){if(!renderer)return;const w=canvas.clientWidth,h=canvas.clientHeight;camera.aspect=w/h;camera.fov=w/h<.8?80:62;camera.updateProjectionMatrix();renderer.setSize(w,h,false);if(composer)composer.setSize(w,h);dirty=true;}
async function load(){
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color('#10171d');
  const room=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(room,.05).texture;scene.environmentIntensity=.31;room.dispose();pmrem.dispose();
  camera=new THREE.PerspectiveCamera(62,1,.065,80);
  scene.add(new THREE.HemisphereLight(0xadcaff,0x242335,.44));
  scene.add(new THREE.AmbientLight(0xc4c8ec,.12));
  // Dim architectural cove lighting with cool blue-violet wall wash,
  // and neutral local workbench lighting (not global fluorescent brightness).
  point(0xff2648,48,-3.3,2.65,2.9,6);point(0xff2648,48,3.3,2.65,2.9,6);
  point(0x90baff,35,0,2.93,1.0,6);
  for(const x of [-2.15,2.15])point(0xff263c,28,x,1.48,.53,3);
  point(0x9b56ff,10,3.5,1.2,.52,4);point(0xffcba3,15,0,3.24,2.9,7);
  for(const y of [1.75,4.2,6.7,9.1])for(const x of [-4.25,4.25])point(0xd5dcff,25,x,3.2,-y,6.5);
  for(const y of [2.05,5.05,8.05])point(0x95b3ff,28,0,3.21,-y,5.6);
  for(const x of [-5.66,5.66])for(const y of [3.1,7.15]){point(0x6c3aff,15,x,3.1,-y,4.1);point(0xff2447,24,x,1.05,-y,3.8);}
  point(0xe1e8ff,19,-4.2,1.95,-3.15,3.2);point(0xdcecff,12,4.2,1.65,-3.35,3.1);point(0xa7c9ff,18,0,2.65,-8.5,4.4);
  point(0xb8cef9,14,-4.86,1.58,-6.62,1.27);point(0xb8cef9,14,-3.97,1.58,-6.62,1.27);
  // Two inexpensive shadow-casting task lights give the room grounded geometry.
  function shadowKey(x,y,z,tx,ty,tz,color,intensity){
    const light=new THREE.SpotLight(color,intensity,12,Math.PI/3,.6,2);light.position.set(x,y,z);light.target.position.set(tx,ty,tz);scene.add(light,light.target);
    light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.00045;light.shadow.normalBias=.02;
  }
  shadowKey(0,3.38,3.0,0,1.3,0,0xcbd9ff,21);
  shadowKey(0,3.38,-4.1,0,.8,-5.4,0xd0e9ff,32);
  const manifest=await window.labAssets();const responses=await Promise.all(manifest.modelParts.map(f=>fetch('./assets/portal/'+f)));
  if(responses.some(r=>!r.ok))throw new Error('3D asset unavailable');
  const buffers=await Promise.all(responses.map(r=>r.arrayBuffer()));
  const total=buffers.reduce((a,b)=>a+b.byteLength,0),compressed=new Uint8Array(total);let offset=0;
  for(const b of buffers){compressed.set(new Uint8Array(b),offset);offset+=b.byteLength;}
  let data=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  model=await new Promise((resolve,reject)=>new GLTFLoader().parse(data,'./assets/portal/',resolve,reject));
  scene.add(model.scene);
  left=model.scene.getObjectByName('DoorLeft');right=model.scene.getObjectByName('DoorRight');led=model.scene.getObjectByName('ScannerLED');if(led?.material)originalLed=led.material;
  // Batch repeated Blender components without changing their geometry or materials.
  model.scene.updateMatrixWorld(true);const batches=new Map();
  model.scene.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=!o.material?.transparent;o.receiveShadow=true;
    let p=o;while(p){if(p===left||p===right||p===led)return;p=p.parent;}
    if(Array.isArray(o.material)||o.material.transparent)return;
    const key=o.geometry.uuid+o.material.uuid;
    if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);
  });
  for(const items of batches.values()){if(items.length<2)continue;const base=items[0];
    const instance=new THREE.InstancedMesh(base.geometry,base.material,items.length);instance.castShadow=true;instance.receiveShadow=true;
    items.forEach((item,i)=>{instance.setMatrixAt(i,item.matrixWorld);item.visible=false;});
    instance.instanceMatrix.needsUpdate=true;instance.computeBoundingSphere();scene.add(instance);
  }
  // Optical bloom on the emissive strips. Composition is rendered only when needed.
  try {
    composer=new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene,camera));
    const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.42,.46,1.16);
    composer.addPass(bloom);composer.addPass(new OutputPass());
  }catch(e){composer=null;}
  setPose({p:v(0,1.72,5.43),t:entrance.t});resize();window.addEventListener('resize',resize);update(performance.now());
  window.labScene={
    async enter(skip){setLed(true);if(skip){await animateDoors(true,0);await animatePose(route[0],0);return;}await animateDoors(true,1050);await animatePose(route[0],1750);},
    project(p){const pt=v(...p);camera.updateMatrixWorld();const local=pt.clone().applyMatrix4(camera.matrixWorldInverse);if(local.z>-.08)return null;pt.project(camera);return{x:(pt.x*.5+.5)*canvas.clientWidth,y:(.5-pt.y*.5)*canvas.clientHeight,depth:-local.z};},
    scannerScreen(){return this.project([2.68,1.45,.497]);},
    focus(spot){const pose=route[spot.route]||route[0];animatePose({p:pose.p,t:v(...spot.p)},1350);},
    unfocus(){},

    look(dx,dy){
      if(tween?.resolve)tween.resolve();tween=null;
      const direction=look.clone().sub(camera.position).normalize();
      const yaw=Math.atan2(direction.x,-direction.z)-dx*.0035;
      const pitch=THREE.MathUtils.clamp(Math.asin(direction.y)+dy*.0035,-1.21,1.21);
      const c=Math.cos(pitch);
      look.copy(camera.position).add(v(Math.sin(yaw)*c,Math.sin(pitch),-Math.cos(yaw)*c).multiplyScalar(5));
      camera.lookAt(look);dirty=true;
    },
    reset(){if(tween?.resolve)tween.resolve();tween=null;animateDoors(false,0);setLed(false);setPose(entrance);}
  };
  if(window.labUI?.entering&&!window.labUI?.entered){while(window.labUI.entering)await new Promise(r=>setTimeout(r,80));}if(window.labUI?.entered){await window.labScene.enter(true);}
  window.labReady?.(true);
  if(!window.labUI?.entered)animatePose(entrance,1600);
 }catch(err){console.warn('3D mode unavailable; displaying Blender renders.',err);if(frame)cancelAnimationFrame(frame);composer?.dispose();renderer?.dispose();window.labReady?.(false);}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);window.labScene=null;document.getElementById('viewport').classList.remove('webgl-ready');window.labReady?.(false);});
load();
