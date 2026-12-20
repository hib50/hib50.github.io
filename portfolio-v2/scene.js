import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas=document.getElementById('scene');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const entrance={p:v(0,1.68,4.65),t:v(0,1.80,0)};
const route=[
  {p:v(0,1.95,-.9),t:v(0,1.58,-6.4)},
  {p:v(-1.80,1.74,-1.85),t:v(-4.13,1.35,-3.55)},
  {p:v(-1.95,1.83,-4.65),t:v(-4.20,1.59,-6.55)},
  {p:v(1.73,1.79,-3.85),t:v(0,1.13,-5.65)},
  {p:v(1.94,1.83,-1.65),t:v(4.12,1.43,-3.4)},
  {p:v(.15,1.89,-6.95),t:v(0,1.42,-8.82)},
  {p:v(-1.70,1.9,-7.25),t:v(-4.25,1.56,-9.1)},
  {p:v(.75,1.9,-7.35),t:v(4.25,1.68,-9.5)}
];
let renderer,scene,camera,model,left,right,led,originalLed,frame,tween=null,doorTween=null;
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
  if(dirty){renderer.render(scene,camera);dirty=false;}
}
function resize(){if(!renderer)return;const w=canvas.clientWidth,h=canvas.clientHeight;camera.aspect=w/h;camera.fov=w/h<.8?80:56;camera.updateProjectionMatrix();renderer.setSize(w,h,false);dirty=true;}
async function load(){
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color('#10171d');
  const room=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(room,.05).texture;scene.environmentIntensity=.35;room.dispose();pmrem.dispose();
  camera=new THREE.PerspectiveCamera(56,1,.065,80);
  scene.add(new THREE.HemisphereLight(0xd9ecff,0x36414c,1.1));
  scene.add(new THREE.AmbientLight(0xb5cedc,.20));
  for(const x of [-3.8,0,3.8])point(0xbad9ff,35,x,3.29,2.4,10);
  point(0x9bd1ff,60,0,2.9,2,8);point(0x38c6f0,12,3.3,1.7,.7,4);
  for(const y of [1.7,4.2,6.7,9.15])for(const x of [-4.4,0,4.4])point(0xcde8ff,34,x,3.25,-y,7);
  for(const x of [-5.65,5.65]){point(0x35bde9,18,x,3.05,-3.1,6);point(0x35bde9,18,x,3.05,-7,6);}
  point(0xbadfff,18,-4.2,1.95,-3.15,3.3);point(0xd3eeff,18,4.2,1.65,-3.35,4);point(0xbbdaff,26,0,2.65,-8.5,5);
  // Two inexpensive shadow-casting task lights give the room grounded geometry.
  function shadowKey(x,y,z,tx,ty,tz,color,intensity){
    const light=new THREE.SpotLight(color,intensity,12,Math.PI/3,.6,2);light.position.set(x,y,z);light.target.position.set(tx,ty,tz);scene.add(light,light.target);
    light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.00045;light.shadow.normalBias=.02;
  }
  shadowKey(0,3.38,3.0,0,1.3,0,0xd2e3ff,38);
  shadowKey(0,3.38,-4.1,0,.8,-5.4,0xd0e9ff,46);
  const response=await fetch('./assets/lab-model.gz');
  if(!response.ok)throw new Error('3D asset unavailable');
  let data=await response.arrayBuffer();
  const signature=new Uint8Array(data,0,2);
  if(signature[0]===31&&signature[1]===139)data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  model=await new Promise((resolve,reject)=>new GLTFLoader().parse(data,'./assets/',resolve,reject));
  scene.add(model.scene);
  left=model.scene.getObjectByName('DoorLeft');right=model.scene.getObjectByName('DoorRight');led=model.scene.getObjectByName('ScannerLED');if(led?.material)originalLed=led.material;
  // Batch repeated Blender components without changing their geometry or materials.
  model.scene.updateMatrixWorld(true);const batches=new Map();
  model.scene.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;o.receiveShadow=true;
    let p=o;while(p){if(p===left||p===right||p===led)return;p=p.parent;}
    if(Array.isArray(o.material))return;
    const key=o.geometry.uuid+o.material.uuid;
    if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);
  });
  for(const items of batches.values()){if(items.length<2)continue;const base=items[0];
    const instance=new THREE.InstancedMesh(base.geometry,base.material,items.length);instance.castShadow=true;instance.receiveShadow=true;
    items.forEach((item,i)=>{instance.setMatrixAt(i,item.matrixWorld);item.visible=false;});
    instance.instanceMatrix.needsUpdate=true;instance.computeBoundingSphere();scene.add(instance);
  }
  setPose({p:v(0,1.68,5.22),t:entrance.t});resize();window.addEventListener('resize',resize);update(performance.now());
  window.labScene={
    async enter(skip){setLed(true);if(skip){await animateDoors(true,0);await animatePose(route[0],0);return;}await animateDoors(true,1050);await animatePose(route[0],1750);},
    goTo(index){animatePose(route[index],index===0?950:1450);},
    reset(){if(tween?.resolve)tween.resolve();tween=null;animateDoors(false,0);setLed(false);setPose(entrance);}
  };
  if(window.labUI?.entered){await window.labScene.enter(true);window.labScene.goTo(window.labUI.station);}
  window.labReady?.(true);
  if(!window.labUI?.entered)animatePose(entrance,1600);
 }catch(err){console.warn('3D mode unavailable; displaying Blender renders.',err);if(frame)cancelAnimationFrame(frame);renderer?.dispose();window.labReady?.(false);}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);window.labScene=null;document.getElementById('viewport').classList.remove('webgl-ready');window.labReady?.(false);});
load();
