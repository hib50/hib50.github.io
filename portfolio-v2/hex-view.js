import {THREE as T,RoomEnvironment} from './vendor-runtime.js?v=inspection1';
import {buildHexapod} from './hardware-models.js?v=afterhours8';
export function createHexView(canvas){
 const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(1.8,devicePixelRatio||1));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
 const scene=new T.Scene();scene.background=new T.Color(0x101722);const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(r);scene.environment=pmrem.fromScene(env,.03).texture;scene.environmentIntensity=.5;env.dispose();pmrem.dispose();
 const cam=new T.PerspectiveCamera(37,1,.03,40);const {root,setLift}=buildHexapod(T,4.4);scene.add(root);
 const base=new T.Mesh(new T.CylinderGeometry(1.6,1.64,.08,96),new T.MeshStandardMaterial({color:0x242d37,roughness:.47,metalness:.3}));base.position.y=-.043;scene.add(base);
 const ring=new T.Mesh(new T.TorusGeometry(1.55,.008,8,96),new T.MeshBasicMaterial({color:0x6a9bff}));ring.rotation.x=Math.PI/2;ring.position.y=.001;scene.add(ring);
 scene.add(new T.HemisphereLight(0xc0d9ff,0x40302b,1.25));for(const [c,i,x,y,z] of [[0xf0f5ff,3,3,5,4],[0x8caeff,1.6,-4,3,-3],[0xffae69,1.2,4,2,-4]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);}
 let active=false,raf=0,drag=null,yaw=.44,elev=.48,toYaw=yaw,toElev=elev,lift=0,toLift=0;
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;cam.fov=cam.aspect<1?51:37;cam.updateProjectionMatrix();schedule();}
 function draw(){cam.position.set(Math.sin(yaw)*Math.cos(elev)*4.4,Math.sin(elev)*4.4+.4,Math.cos(yaw)*Math.cos(elev)*4.4);cam.lookAt(0,.43,0);setLift(lift);r.render(scene,cam);}
 function schedule(){if(active&&!raf)raf=requestAnimationFrame(tick);}
 function tick(){raf=0;if(!active)return;let dy=toYaw-yaw,dp=toElev-elev,dl=toLift-lift;const m=Math.abs(dy)+Math.abs(dp)+Math.abs(dl)>.0006;yaw+=dy*.18;elev+=dp*.18;lift+=dl*.12;draw();if(m)schedule();}
 canvas.addEventListener('pointerdown',e=>{if(!active||e.button!==0)return;drag=[e.pointerId,e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag[0])return;let dx=e.clientX-drag[1],dy=e.clientY-drag[2];drag=[e.pointerId,e.clientX,e.clientY];toYaw+=dx*.006;toElev=Math.max(.08,Math.min(1.37,toElev+dy*.005));schedule();});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,()=>drag=null);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;});
 return {show(p,instant=false){active=true;toLift=p==='lift'?1:0;toYaw=p==='lift'?.70:.44;toElev=p==='lift'?.66:.48;if(instant){lift=toLift;yaw=toYaw;elev=toElev;}resize();schedule();},resize,pause(){active=false;cancelAnimationFrame(raf);raf=0;}};
}
