import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
const canvas=document.getElementById('kinetic-canvas'),tag=document.getElementById('component-tag'),v=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t),fromBlender=p=>v(p[0],p[2],-p[1]);
const names=['Chassis','Deck','DriveLeft','DriveRight','Power','Controller','IR','Sonar','IMU','Harness'];const labelGroups=['','DriveRight','Sonar','Controller','IMU','Sonar',''];
let renderer,composer,scene,camera,root,modelData,parts={},ball,levers=[],focusedLight,p=0,drawRequested=false;
function light(color,intensity,x,y,z){const l=new THREE.PointLight(color,intensity,30,2);l.position.set(x,y,z);scene.add(l);return l}
function render(){drawRequested=false;if(!renderer)return;if(composer)composer.render();else renderer.render(scene,camera);}
function invalidate(){if(!drawRequested){drawRequested=true;requestAnimationFrame(render);}}
function size(){if(!renderer)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.fov=Math.max(45,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(29))/camera.aspect)));camera.fov=Math.min(83,camera.fov);camera.updateProjectionMatrix();renderer.setSize(w,h,false);composer?.setSize(w,h);setProgress(p);}
function setProgress(progress){
 if(!root||!modelData)return;p=clamp(progress,0,1);
 const x=p*6,lo=Math.floor(x),hi=Math.min(6,lo+1),t=smooth(x-lo),stage=Math.round(x),a=modelData.poses[lo],b=modelData.poses[hi];
 for(const name of names){
  const part=parts[name];if(!part)continue;const pa=a[name]||[0,0,0],pb=b[name]||[0,0,0];part.position.copy(fromBlender(pa.map((f,i)=>mix(f,pb[i],t))));part.rotation.set(0,0,0);
 }
 // The ultrasonic assembly scans about its servo axis rather than the world origin.
 if(stage===5&&parts.Sonar){const s=parts.Sonar,phase=clamp((x-4.5)/1.0,0,1),theta=Math.sin(phase*Math.PI*2)*.48,pivot=v(0,.917,.60);s.rotation.y=theta;s.position.add(pivot.clone().sub(pivot.clone().applyAxisAngle(v(0,1,0),theta)));}
 const angle=-Math.PI+.17+(Math.PI-.34)*p;if(ball){ball.position.set(2.52*Math.cos(angle),1.13-.88*p+.105,-1.96*Math.sin(angle));ball.rotation.set(p*23,0,p*7);}
 levers.forEach((l,i)=>{if(l)l.rotation.y=-.85*smooth(clamp((p-[.08,.25,.42,.59,.76,.93][i]+.025)/.06,0,1));});
 const orbit=.51+Math.sin(p*Math.PI*1.6)*.19;const distance=8.4-(Math.sin(Math.PI*p)*.52);camera.position.set(Math.sin(orbit)*distance,5.1+Math.sin(Math.PI*p)*.5,Math.cos(orbit)*distance);camera.lookAt(0,.54+Math.sin(Math.PI*p)*.21,0);camera.updateMatrixWorld();
 const focus=parts[labelGroups[stage]];
 if(focus){root.updateMatrixWorld(true);const center=new THREE.Box3().setFromObject(focus).getCenter(v(0,0,0));focusedLight.position.copy(center.clone().add(v(.05,.65,.35)));focusedLight.intensity=.7;const q=center.clone().add(v(0,.38,0)).project(camera);tag.style.left=((q.x*.5+.5)*100)+'%';tag.style.top=((.5-q.y*.5)*100)+'%';}
 else focusedLight.intensity=0;
 invalidate();
}
async function load(){
 try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.background=new THREE.Color('#17181c');scene.fog=new THREE.Fog('#17181c',16,55);
 const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(room,.045).texture;scene.environmentIntensity=.65;room.dispose();pmrem.dispose();
 camera=new THREE.PerspectiveCamera(47,1,.07,90);
 scene.add(new THREE.HemisphereLight(0xe8ecff,0x4d3b45,1.2));
 light(0x99b7ff,70,4,5,-3);light(0xff3148,52,-4,3,-1);light(0xcfe0ff,56,0,5,5);light(0xffffff,25,0,6,-4);
 const key=new THREE.SpotLight(0xf2f3ff,120,25,Math.PI/5,.7,2);key.position.set(1,7,3);key.target.position.set(0,.15,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00015;key.shadow.normalBias=.015;scene.add(key,key.target);
 focusedLight=light(0xff4b65,0,0,2,0);
 modelData=await window.kineticAssets;
 const modelManifest=await fetch('./assets/kinetic/manifest.json').then(r=>{if(!r.ok)throw Error('Model unavailable');return r.json()});
 const bufs=await Promise.all(modelManifest.parts.map(f=>fetch('./assets/kinetic/'+f).then(r=>{if(!r.ok)throw Error('Model asset unavailable');return r.arrayBuffer()})));
 const data=await new Response(new Blob(bufs).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(data,'./assets/kinetic/',resolve,reject));root=gltf.scene;scene.add(root);
 for(const name of names)parts[name]=root.getObjectByName(name);
 ball=root.getObjectByName('Marble');if(ball){ball.visible=true;ball.traverse(o=>{o.visible=true});}
 else{ball=new THREE.Mesh(new THREE.SphereGeometry(.125,40,24),new THREE.MeshStandardMaterial({color:0xd0d3da,metalness:1,roughness:.12}));root.add(ball);}
 levers=Array.from({length:6},(_,i)=>root.getObjectByName('Lever'+i));root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 // Batch static duplicate meshes to retain detail and minimize draw calls.
 root.updateMatrixWorld(true);const groups=new Map();root.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||o.material.transparent)return;
  let q=o;while(q){if(Object.values(parts).includes(q)||levers.includes(q)||q===ball)return;q=q.parent;}
  const k=o.geometry.uuid+o.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);
 });
 for(const list of groups.values()){if(list.length<2)continue;const first=list[0],inst=new THREE.InstancedMesh(first.geometry,first.material,list.length);inst.castShadow=true;inst.receiveShadow=true;list.forEach((o,i)=>{inst.setMatrixAt(i,o.matrixWorld);o.visible=false;});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();scene.add(inst);}
 try{composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(1,1),.14,.35,1.4));composer.addPass(new OutputPass());}catch{}
 window.kineticScene={setProgress};size();window.addEventListener('resize',size);setProgress(window.kineticUI?.progress||0);render();window.kineticUI?.ready();
 }catch(e){console.warn('WebGL unavailable; showing original Blender render sequence.',e);renderer?.dispose();window.kineticUI?.fail();}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();window.kineticScene=null;window.kineticUI?.fail()});
load();
