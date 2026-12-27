import {THREE,GLTFLoader,RoomEnvironment} from './vendor-runtime.js?v=inspection1';
import {refineRover} from './hardware-models.js?v=afterhours8';
const v=(x,y,z)=>new THREE.Vector3(x,y,z),bl=a=>v(a[0],a[2],-a[1]),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),rad=THREE.MathUtils.degToRad;
export async function createRoverView(canvas,asset,changed){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#171a1e');
 const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(room,.045).texture;scene.environmentIntensity=.76;room.dispose();pmrem.dispose();
 const camera=new THREE.PerspectiveCamera(43,1,.035,40);
 function light(c,i,x,y,z){let l=new THREE.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);}
 light(0xe8f2ff,3.0,2,6,4);light(0x8da9ff,1.6,-4,4,-3);light(0xff3046,2.3,-4,2,2);scene.add(new THREE.HemisphereLight(0xe1e8ff,0x343036,1.2));
 const stage=new THREE.Mesh(new THREE.BoxGeometry(3.5,.1,3.35),new THREE.MeshStandardMaterial({color:0x25282e,metalness:.40,roughness:.46}));stage.position.y=-.06;scene.add(stage);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x16191d,metalness:.2,roughness:.65}));floor.rotation.x=-Math.PI/2;floor.position.y=-.12;scene.add(floor);
 const led=new THREE.Mesh(new THREE.BoxGeometry(3.3,.012,.025),new THREE.MeshStandardMaterial({color:0xff3c53,emissive:0xff213b,emissiveIntensity:1.3}));led.position.set(0,-.005,1.68);scene.add(led);
 const m=await fetch(asset('rover-model.json')).then(r=>{if(!r.ok)throw Error('Rover file unavailable');return r.json()});
 const arr=await Promise.all(m.parts.map(p=>fetch(asset(p)).then(r=>{if(!r.ok)throw Error('Missing model segment');return r.arrayBuffer()})));
 const bytes=await new Response(new Blob(arr).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(bytes,'',resolve,reject));refineRover(THREE,gltf.scene);scene.add(gltf.scene);
 const names=['Chassis','Deck','DriveLeft','DriveRight','Power','Controller','IR','Sonar','IMU','Harness'],groups={};
 names.forEach(name=>{const o=gltf.scene.getObjectByName(name);if(o)groups[name]={o,base:o.position.clone()};});if(Object.keys(groups).length!==names.length)throw Error('Assembly groups unavailable');
 let cur=null,target=null,animation=0,active=false,drag=null,yawOffset=0,elevOffset=0;
 function resize(){let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=clamp(THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(rad(26))/Math.min(1.6,camera.aspect))),37,62);camera.updateProjectionMatrix();if(active)draw();}
 function draw(){
  if(!active||!cur)return;
  const ang=rad(cur.yaw+yawOffset),el=rad(clamp(cur.elev+elevOffset,-8,82)),d=cur.distance;
  camera.position.copy(cur.focus).add(v(Math.sin(ang)*Math.cos(el)*d,Math.sin(el)*d,Math.cos(ang)*Math.cos(el)*d));camera.lookAt(cur.focus);camera.updateMatrixWorld();
  renderer.render(scene,camera);changed();
 }
 function decode(p){return {focus:bl(p.target),yaw:p.yaw,elev:p.elev,distance:p.distance,groups:Object.fromEntries(names.map(k=>[k,bl(p.parts[k]||[0,0,0])]))};}
 function interpolate(a,b,t){let s=t*t*(3-2*t);return{focus:a.focus.clone().lerp(b.focus,s),yaw:a.yaw+(b.yaw-a.yaw)*s,elev:a.elev+(b.elev-a.elev)*s,distance:a.distance+(b.distance-a.distance)*s,groups:Object.fromEntries(names.map(k=>[k,a.groups[k].clone().lerp(b.groups[k],s)]))};}
 function apply(){for(const n of names){const g=groups[n];g.o.position.copy(g.base).add(cur.groups[n]);}draw();}
 function show(p,instant=false){active=true;stage.visible=p.distance>3.5;led.visible=p.distance>3.5;target=decode(p);yawOffset=0;elevOffset=0;cancelAnimationFrame(animation);resize();
  if(instant||!cur){cur=target;apply();return;}const from=cur,start=performance.now();
  function tick(now){const k=clamp((now-start)/1350,0,1);cur=interpolate(from,target,k);apply();if(k<1&&active)animation=requestAnimationFrame(tick);}animation=requestAnimationFrame(tick);
 }
 function project(point,key){const map={chassis:'Chassis',deck:'Deck',controller:'Controller',drive:'DriveRight',sonar:'Sonar',ir:'IR',imu:'IMU'};const name=map[key];const point3=bl(point);if(name&&cur?.groups[name]&&target?.groups[name])point3.add(cur.groups[name]).sub(target.groups[name]);const vec=point3.project(camera);if(vec.z>1||vec.z<-1)return null;return[(vec.x*.5+.5)*canvas.clientWidth,(-vec.y*.5+.5)*canvas.clientHeight];}
 canvas.addEventListener('pointerdown',e=>{if(!active||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(e.pointerType==='touch'&&Math.abs(dy)>Math.abs(dx)*1.4)return;yawOffset+=dx*.32;elevOffset+=dy*.24;draw();});
 canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;canvas.parentElement.classList.remove('webgl');changed();});
 return{show,resize,project,pause(){active=false;cancelAnimationFrame(animation);}};
}
