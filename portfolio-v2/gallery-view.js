import {THREE,GLTFLoader,RoomEnvironment} from './vendor-runtime.js?v=inspection1';
const B=a=>new THREE.Vector3(a[0],a[2],-a[1]),C=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=t=>t*t*(3-2*t);
export async function createGalleryView(canvas,changed){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const dpr=()=>Math.min(devicePixelRatio||1,2.25,Math.sqrt(8200000/Math.max(1,canvas.clientWidth*canvas.clientHeight)));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.83;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a101c);
 const pmrem=new THREE.PMREMGenerator(renderer),env=new RoomEnvironment();scene.environment=pmrem.fromScene(env,.035).texture;scene.environmentIntensity=.38;env.dispose();pmrem.dispose();
 const camera=new THREE.PerspectiveCamera(50,16/9,.055,65);
 const lights=new THREE.Group();scene.add(lights);
 lights.add(new THREE.HemisphereLight(0xaabfff,0x382632,.85));
 function point(x,y,z,color,intensity,distance){const l=new THREE.PointLight(color,intensity,distance,2);l.position.copy(B([x,y,z]));lights.add(l);}
 for(const x of [-4.4,0,4.4]){point(x,5.5,3.38,0xe0eaff,39,11);point(x,8.45,3.35,0xe1ecff,24,8);}
 for(const x of [-5.4,5.4]){for(const y of [2.5,7.7])point(x,y,3.43,0x426bff,32,9);point(x,5.0,.45,0xff2039,17,8);}
 point(0,1.5,3.38,0x9ab8ff,22,9);point(-2.4,2.6,2.93,0xb9d2ff,14,5);
 point(-2.4,-1,1.55,0xff283b,13,5);point(2.4,-1,1.55,0xff283b,13,5);point(0,-3.4,3.5,0x9eb4ff,17,7);
 const shadow=new THREE.DirectionalLight(0xdbe6ff,.85);shadow.position.copy(B([-.7,4.75,3.45]));shadow.target.position.copy(B([0,7.3,1.3]));shadow.castShadow=true;shadow.shadow.mapSize.set(2048,2048);Object.assign(shadow.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.1,far:20});shadow.shadow.bias=-.00045;shadow.shadow.normalBias=.027;scene.add(shadow,shadow.target);
 const manifest=await fetch('./assets/live/model.json').then(r=>{if(!r.ok)throw Error('Lab model unavailable');return r.json()});
 const files=await Promise.all(manifest.parts.map(p=>fetch('./assets/live/'+p).then(r=>{if(!r.ok)throw Error('Lab model part missing');return r.arrayBuffer()})));
 const data=await new Response(new Blob(files).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const gltf=await new Promise((res,rej)=>new GLTFLoader().parse(data,'',res,rej));
 gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=!o.material?.transparent;o.receiveShadow=!o.material?.transparent;const m=o.material;if(m&&/satin|graphite|trim|laminate|charcoal/i.test(m.name||'')){m.roughness=Math.max(.42,m.roughness||0);m.metalness=Math.min(.28,m.metalness||0);}if(m&&/Black trim|Graphite floor|Dark satin graphite/.test(m.name||'')){m.roughness=Math.max(.73,m.roughness);m.metalness=Math.min(.12,m.metalness);}if(m&&/Ambient (ice blue|ultraviolet|red)/.test(m.name||'')){const c=/red/.test(m.name)?0xff284c:/ultraviolet/.test(m.name)?0x6e59ff:0x387cff;m.emissive.setHex(c);m.emissiveIntensity=1.15;m.color.setHex(c);m.roughness=.6;m.metalness=0;m.toneMapped=false;}if(m&&/safety glass/.test(m.name||'')){m.transparent=true;m.opacity=.12;m.depthWrite=false;m.side=THREE.DoubleSide;} }});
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
  const mesh=new THREE.Mesh(merged,group[0].material);mesh.name='Static material batch';mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);for(const o of group)staticMeshes.push(o);
 }
 // Keep the two door groups individually animatable, and don't batch transparency.
 for(const o of staticMeshes)o.removeFromParent();
 // Finish the rear corridor as a closed physical space for full 360-degree exploration.
 const hallmat=new THREE.MeshStandardMaterial({color:0x202431,metalness:.12,roughness:.72}),hallTrim=new THREE.MeshStandardMaterial({color:0x10141b,roughness:.77});
 function hallBox(p,d,mat){const mesh=new THREE.Mesh(new THREE.BoxGeometry(d[0],d[2],d[1]),mat);mesh.position.copy(B(p));mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;}
 hallBox([0,-5.66,1.9],[12.6,.18,3.8],hallmat);
 const rearStrip=new THREE.MeshBasicMaterial({color:0x4777ff,toneMapped:false}),rearRed=new THREE.MeshBasicMaterial({color:0xff284c,toneMapped:false});
 hallBox([0,-5.54,3.44],[12.3,.035,.035],rearStrip);hallBox([0,-5.54,.22],[12.3,.035,.025],rearRed);
 for(const x of [-4,-2,0,2,4])hallBox([x,-5.54,1.9],[.025,.02,3.45],hallTrim);
 scene.add(gltf.scene);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const doors=['DoorLeftLive','DoorRightLive'].map(n=>gltf.scene.getObjectByName(n)).filter(Boolean),doorOrigins=doors.map(d=>d.position.clone());
 let active=false,raf=0,current=null,resolveMotion=null,moving=false,inside=false,doorFactor=0,lookRAF=0,parallax=new THREE.Vector2(),lookTarget=new THREE.Vector2();
 const entrancePose={position:[0,-4.53,1.78],target:[0,2.8,1.72],lens:17.2};
 function stop(){cancelAnimationFrame(raf);cancelAnimationFrame(lookRAF);lookRAF=0;moving=false;if(resolveMotion){resolveMotion();resolveMotion=null;}}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setPixelRatio(dpr());renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(active&&current)draw(current);}
 function pose(p){return {p:B(p.position),t:B(p.target),lens:p.lens};}
 function angle(v){const d=v.t.clone().sub(v.p).normalize();return {yaw:Math.atan2(d.x,-d.z),pitch:Math.asin(C(d.y,-1,1))};}
 function direction(y,p){return new THREE.Vector3(Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p));}
 function draw(v){if(!active)return;current=v;camera.position.copy(v.p);const a=angle(v);camera.lookAt(v.p.clone().add(direction(a.yaw+parallax.x,a.pitch+parallax.y)));camera.setFocalLength(v.lens);camera.updateMatrixWorld();renderer.render(scene,camera);changed();}
 function door(t){doorFactor=t;doors.forEach((d,i)=>{d.position.copy(doorOrigins[i]);d.position.x+=Math.sign(doorOrigins[i].x)*2.04*t;});}
 function trip(points,duration,onFrame){
  stop();active=true;parallax.set(0,0);lookTarget.set(0,0);resize();if(!duration||points.length===1){onFrame?.(1);draw(points.at(-1));return Promise.resolve();}
  moving=true;
  return new Promise(resolve=>{resolveMotion=resolve;const start=performance.now();const lengths=[];let length=0;
   for(let i=0;i<points.length-1;i++){length+=Math.max(.2,points[i].p.distanceTo(points[i+1].p));lengths.push(length);}
   function tick(now){if(!active){stop();return;}let t=C((now-start)/duration,0,1),s=ease(t)*length,idx=lengths.findIndex(n=>n>=s);if(idx<0)idx=lengths.length-1;const lo=idx?lengths[idx-1]:0,k=C((s-lo)/(lengths[idx]-lo),0,1),a=points[idx],b=points[idx+1];onFrame?.(t);draw({p:a.p.clone().lerp(b.p,k),t:a.t.clone().lerp(b.t,k),lens:a.lens+(b.lens-a.lens)*k});if(t<1)raf=requestAnimationFrame(tick);else{resolveMotion=null;moving=false;resolve();}}
   raf=requestAnimationFrame(tick);
  });
 }
 function entrance(){inside=false;door(0);return trip([pose(entrancePose)],0);}
 async function enter(layout,instant){const end=pose(layout.arrival);
  if(instant){door(1);inside=true;return trip([end],0);}
  // Open actual glass leaves before travelling through the same portal.
  let a=pose(entrancePose);await trip([a,a],850,t=>door(ease(t)));
  await trip([a,pose({position:[0,-.8,1.75],target:[0,6,1.68],lens:15}),end],2250);
  inside=true;
 }
 function overview(layout,instant=false){const end=pose(layout.gallery);return trip([current||pose(layout.arrival),end],instant?0:1550);}
 function approach(d,duration=1150){
  const end=pose(d.camera),start=current||end,x=d.target[0],y=d.target[1],z=d.target[2];
  const mid=pose({position:[x*.55,Math.min(y-2.15,6.45),Math.min(3.32,z+.89)],target:d.target,lens:20});
  return trip([start,mid,end],duration);
 }
 function focus(id,layout,duration=1150){const d=layout.spots?.[id];if(d)return trip([current||pose(layout.arrival),pose(d)],duration);}
 function look(dx,dy){if(!active||!current||moving)return;cancelAnimationFrame(lookRAF);lookRAF=0;parallax.set(0,0);lookTarget.set(0,0);const a=angle(current),yaw=a.yaw-dx*.0052,pitch=C(a.pitch+dy*.0038,-1.28,1.28);draw({...current,t:current.p.clone().add(direction(yaw,pitch))});}
 function hoverLook(x,y){if(!active||!current||moving)return;lookTarget.set(C(x,-1,1)*.073,C(-y,-1,1)*.045);if(lookRAF)return;const tick=()=>{lookRAF=0;if(!active||moving)return;parallax.lerp(lookTarget,.15);draw(current);if(parallax.distanceTo(lookTarget)>.001)lookRAF=requestAnimationFrame(tick);};lookRAF=requestAnimationFrame(tick);}
 function projectWorld(p){if(!active||!current)return null;const w=canvas.clientWidth,h=canvas.clientHeight,pos=new THREE.Vector3(...p),depth=-pos.clone().applyMatrix4(camera.matrixWorldInverse).z;if(depth<.055)return null;let v=pos.project(camera);if(v.z>1||v.z<-1)return null;return{x:(v.x*.5+.5)*w,y:(-v.y*.5+.5)*h,depth};}
 function project(p){let q=projectWorld(B(p).toArray());return q?[q.x,q.y]:null;}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;stop();canvas.classList.remove('active');document.getElementById('app').classList.remove('lab-live');changed();});
 return{entrance,enter,overview,approach,focus,project,projectWorld,resize,look,hoverLook,finish(){},get inside(){return inside;},get active(){return active;},get moving(){return moving;},pause(){active=false;stop();}};
}
