import {THREE,GLTFLoader,RoomEnvironment} from './vendor-runtime.js?v=inspection1';
const B=a=>new THREE.Vector3(a[0],a[2],-a[1]),C=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=t=>t*t*(3-2*t);
export async function createGalleryView(canvas,changed){
 // Independent physical scene exported from the exact Blender exhibit layout.
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x101318);
 const pmrem=new THREE.PMREMGenerator(renderer),env=new RoomEnvironment();scene.environment=pmrem.fromScene(env,.08).texture;scene.environmentIntensity=.39;env.dispose();pmrem.dispose();
 const camera=new THREE.PerspectiveCamera(50,16/9,.07,60);
 const lights=new THREE.Group();scene.add(lights);
 lights.add(new THREE.HemisphereLight(0xdde8ff,0x36313d,.82));
 function point(x,y,z,color,intensity,distance){const l=new THREE.PointLight(color,intensity,distance,2);l.position.copy(B([x,y,z]));lights.add(l);}
 for(const x of [-4.4,0,4.4]){point(x,5.5,3.38,0xe5efff,38,11);point(x,8.45,3.35,0xe5efff,21,8);}
 point(-5.0,5.3,3.2,0xff1732,26,8);point(5.0,5.3,3.2,0xff1732,26,8);point(0,1.4,3.33,0xe4ebff,21,9);
 const shadow=new THREE.DirectionalLight(0xdbe6ff,.85);shadow.position.copy(B([-.7,4.75,3.45]));shadow.target.position.copy(B([0,7.3,1.3]));shadow.castShadow=true;shadow.shadow.mapSize.set(1536,1536);Object.assign(shadow.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.1,far:20});shadow.shadow.bias=-.00045;shadow.shadow.normalBias=.027;scene.add(shadow,shadow.target);
 const manifest=await fetch('./assets/showcase/gallery-model.json').then(r=>{if(!r.ok)throw Error('Gallery model unavailable');return r.json()});
 const files=await Promise.all(manifest.parts.map(p=>fetch('./assets/showcase/'+p).then(r=>{if(!r.ok)throw Error('Gallery model part missing');return r.arrayBuffer()})));
 const data=await new Response(new Blob(files).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const gltf=await new Promise((res,rej)=>new GLTFLoader().parse(data,'',res,rej));
 gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;const m=o.material;if(m&&/satin|graphite|trim|laminate|charcoal/i.test(m.name||'')){m.roughness=Math.max(.55,m.roughness||0);m.metalness=Math.min(.25,m.metalness||0);}}});scene.add(gltf.scene);
 // Only redraw shadows on first frame: all exhibits are static while the camera moves.
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 let active=false,raf=0,current=null,resolveMotion=null;
 function stop(){cancelAnimationFrame(raf);if(resolveMotion){resolveMotion();resolveMotion=null;}}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(active&&current)draw(current);}
 function pose(p){return {p:B(p.position),t:B(p.target),lens:p.lens};}
 function draw(v){if(!active)return;current=v;camera.position.copy(v.p);camera.lookAt(v.t);camera.setFocalLength(v.lens);camera.updateMatrixWorld();renderer.render(scene,camera);changed();}
 function trip(points,duration){
  stop();active=true;resize();if(!duration){draw(points.at(-1));return Promise.resolve();}
  return new Promise(resolve=>{resolveMotion=resolve;const start=performance.now();const lengths=[];let length=0;
   for(let i=0;i<points.length-1;i++){length+=Math.max(.12,points[i].p.distanceTo(points[i+1].p));lengths.push(length);}
   function tick(now){if(!active){stop();return;}let t=C((now-start)/duration,0,1),s=ease(t)*length,idx=lengths.findIndex(n=>n>=s);if(idx<0)idx=lengths.length-1;const lo=idx?lengths[idx-1]:0,k=C((s-lo)/(lengths[idx]-lo),0,1),a=points[idx],b=points[idx+1];draw({p:a.p.clone().lerp(b.p,ease(k)),t:a.t.clone().lerp(b.t,ease(k)),lens:a.lens+(b.lens-a.lens)*ease(k)});if(t<1)raf=requestAnimationFrame(tick);else{resolveMotion=null;resolve();}}
   raf=requestAnimationFrame(tick);
  });
 }
 function overview(layout,instant=false){const end=pose(layout.gallery);if(instant){return trip([end],0);}
  return trip([pose(layout.arrival),pose({position:[1.65,2.15,2.02],target:[0,7.0,1.75],lens:16}),pose({position:[1.55,3.18,2.50],target:[0,7.7,1.8],lens:14.2}),end],1850);
 }
 function approach(d,duration=1150){
  const end=pose(d.camera);const start=current||end;
  // Rear-tier exhibits are approached from above the foreground plinths.
  const x=d.target[0],y=d.target[1],z=d.target[2];
  const mid=pose({position:[x*.55,Math.min(y-2.15,6.45),Math.min(3.32,z+.89)],target:d.target,lens:20});
  return trip([start,mid,end],duration);
 }
 function project(p){const v=B(p).project(camera),w=canvas.clientWidth,h=canvas.clientHeight;if(v.z>1||v.z<-1)return null;const rect=canvas.getBoundingClientRect(),parent=canvas.parentElement.getBoundingClientRect();return[rect.left-parent.left+(v.x*.5+.5)*w,rect.top-parent.top+(-v.y*.5+.5)*h];}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;stop();canvas.classList.remove('active');changed();});
 return{overview,approach,project,resize,pause(){active=false;stop();}};
}
