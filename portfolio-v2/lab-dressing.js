// Original live-scene finishes and readable, unlit display graphics.
export function dressLab(THREE,root,scene){
 const hex=n=>new THREE.Color(n);
 const basic=(color,name)=>new THREE.MeshBasicMaterial({color,toneMapped:false,name});
 const red=basic(0xff5573,'Ruby recessed strip'),blue=basic(0x6c9bff,'Night blue recessed strip'),amber=basic(0xffbd6d,'Amber task strip'),soft=basic(0xbecbde,'Muted exhibit light'),violet=basic(0x6759e8,'Indigo strip');
 // Cheap, analytically shaded indirect light on the architecture only. No noisy
 // rendering, bloom pass, white specular blobs or extra dynamic point lights.
 function finish(kind){
  const m=new THREE.MeshBasicMaterial({color:0x101621,name:'Night architecture '+kind,toneMapped:false});
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 labPos;\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nlabPos=(modelMatrix*vec4(transformed,1.0)).xyz;');
   s.fragmentShader='varying vec3 labPos;\nfloat labSq(float x){return x*x;}\n'+s.fragmentShader;
   const code=kind==='wall'? `
     float top=exp(-labSq((labPos.y-3.34)/.84));
     float bottom=exp(-labSq((labPos.y-.20)/.66));
     float middle=exp(-labSq((labPos.y-1.06)/.40));
     float rhythm=.65+.35*cos(labPos.z*1.08);
     float portal=exp(-labSq(labPos.z/.65))*(exp(-labSq((abs(labPos.x)-2.23)/.50))+exp(-labSq((labPos.y-3.0)/.38)));
     float railGlow=exp(-labSq((labPos.y-.19)/.24));
     outgoingLight=vec3(.009,.013,.024)+top*vec3(.010,.032,.18)*rhythm+bottom*vec3(.15,.009,.027)*rhythm+middle*vec3(.071,.027,.003)+portal*vec3(.25,.012,.028)+railGlow*vec3(.10,.003,.012);
    
    `:kind==='ceiling'?`
     float outer=exp(-labSq((abs(labPos.x)-5.55)/.85));
     float stripe=exp(-labSq((abs(labPos.x)-2.70)/.65));
     float warm=exp(-labSq((abs(labPos.x)-.8)/1.35))*(.35+.65*exp(-labSq((labPos.z+6.7)/3.5)));
     outgoingLight=vec3(.006,.009,.020)+outer*vec3(.012,.035,.21)+stripe*vec3(.017,.021,.11)+warm*vec3(.047,.020,.004);
    `:kind==='floor'?`
     float side=exp(-labSq((abs(labPos.x)-5.7)/1.00));
     float aisle=exp(-labSq((abs(labPos.x)-1.92)/.52));
     float back=exp(-labSq((labPos.z+6.4)/2.2));
     outgoingLight=vec3(.013,.018,.028)+side*vec3(.085,.009,.020)+aisle*vec3(.016,.035,.115)+back*vec3(.017,.012,.009);
    `:`
     float y=clamp(labPos.y/3.5,0.,1.);
     outgoingLight=vec3(.008,.012,.021)+vec3(.012,.017,.027)*y;
    `;
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=()=>kind;return m;
 }
 const walls=finish('wall'),ceiling=finish('ceiling'),floor=finish('floor'),trim=finish('trim');
 const remove=[],desk=[];const screens=[],processed=new Set();
 root.traverse(o=>{
  if(!o.isMesh)return;
  const n=o.name.replace(/_/g,' '),m=o.material;o.userData.labName=n;
  if(/^Monitor (name|discipline|LCD)|^Certificate (inset|header|title|subtitle|fine line)|^Contact (display|text)/.test(n)){remove.push(o);return;}
  if(/^(Workstation|Desk |Monitor |Keyboard key)/.test(n))desk.push(o);
  if(/^(Room floor|Hall extension floor)/.test(n))o.material=floor;
  else if(/^(Room ceiling|Hall extension ceiling|Ceiling floating panel)/.test(n))o.material=ceiling;
  else if(/^(Side wall|Back wall|Hall extension wall|Entrance wall|Portal wall)/.test(n)&&!/(seam|frame)/i.test(n))o.material=walls;
  else if(/^(Vertical wall frame|Back wall seam|Floor joint)/.test(n))o.material=trim;
  else if(/Ceiling soft light|Ceiling recessed white rail/.test(n))o.material=o.position.x< -3||o.position.x>3?blue:amber;
  else if(/^(Side red light rail|Back red light seam)/.test(n))o.material=amber;
  else if(/^(Blue wall wash rail|Blue ceiling perimeter|Cool aisle guide|Blue back perimeter|Desk blue inlay|Wall section trim)/.test(n))o.material=blue;
  else if(/^(Blue architectural ceiling strip)/.test(n))o.material=violet;
  else if(/ambient red|crimson ambient|deep red indirect/i.test(m?.name||''))o.material=red;
  else if(/Ambient ice blue/i.test(m?.name||''))o.material=blue;
  else if(/Ambient ultraviolet/i.test(m?.name||''))o.material=violet;
  else if(/Cool neutral task lighting|Soft ice white/i.test(m?.name||''))o.material=soft;
  else if(m?.isMeshStandardMaterial&&!processed.has(m)){
   processed.add(m);
   m.roughness=Math.max(m.roughness,.47);m.metalness=Math.min(m.metalness,.30);
   if(/Display satin|Powder coated charcoal/i.test(m.name)){m.color.multiplyScalar(.83);m.roughness=.8;}
   if(/safety glass/i.test(m.name)){m.transparent=true;m.opacity=.10;m.depthWrite=false;m.side=THREE.DoubleSide;}
   if(/diffuser/i.test(m.name)){m.emissiveIntensity=.36;m.color.setHex(0xa6b7c9);}
  }
 });
 for(const o of remove)o.removeFromParent();
 // Reposition the desk and scale the actual display housing: left of the axis,
 // close enough to read, but the engineering exhibits remain visible above it.
 const deskRoot=new THREE.Group();deskRoot.name='Introduction workstation';deskRoot.position.set(-1.29,0,-3.28);deskRoot.rotation.y=.13;root.add(deskRoot);
 for(const o of desk){
  o.position.x+=2.44;o.position.z+=3.0;
  if(/Monitor slim housing/.test(o.userData.labName)){o.scale.x*=1.55;o.scale.y*=1.43;o.position.y=1.395;}
  if(/Monitor status dot/.test(o.userData.labName))o.position.y=1.073;
  deskRoot.add(o);
 }
 function tex(w,h,fn){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{alpha:false});fn(ctx,w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
 }
 function label(ctx,t,x,y,size,col='#dce9f8',weight=600){ctx.fillStyle=col;ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.textBaseline='middle';ctx.fillText(t,x,y);}
 function lines(ctx,x,y,w,col){ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.stroke();}
 function monitor(ctx,w,h){
  const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#07111e');g.addColorStop(.65,'#0c2035');g.addColorStop(1,'#131522');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#4d6c8524';ctx.lineWidth=1;for(let x=0;x<w;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=0;y<h;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  // A restrained linework illustration suggesting a mechanical assembly, not a stock UI.
  ctx.save();ctx.translate(w*.765,h*.49);ctx.rotate(-.18);ctx.strokeStyle='#497b9a';ctx.lineWidth=3;
  for(const r of [105,157,205]){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*106,Math.sin(a)*106);ctx.lineTo(Math.cos(a)*221,Math.sin(a)*221);ctx.stroke();}
  for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.fillStyle=i%3?'#285477':'#e6ab66';ctx.fillRect(146,-9,22,18);}
  ctx.restore();
  ctx.fillStyle='#0a1626';ctx.fillRect(56,55,73,73);label(ctx,'HI.',72,91,38,'#f3f5f7',700);lines(ctx,150,91,w-208,'#45647c');
  label(ctx,'Hassan',60,244,123,'#f4f6f9',700);label(ctx,'Iqbal',60,368,123,'#f4f6f9',700);
  label(ctx,'MECHATRONICS ENGINEERING',66,480,42,'#89b9ee',700);
  label(ctx,'Robotics   /   Embedded systems   /   CAD',66,552,34,'#ced8e5',400);
  lines(ctx,60,624,w-120,'#476682');ctx.fillStyle='#f0b55d';ctx.fillRect(60,661,10,10);
  label(ctx,'ENTER PORTFOLIO',88,667,34,'#f1ca90',700);label(ctx,'↗',w-105,668,40,'#f1ca90',500);
 }
 function panel(ctx,w,h,data){
  const [head,main,sub,foot,tint]=data,g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#121e2c');g.addColorStop(1,'#07111d');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle=tint;ctx.lineWidth=6;ctx.strokeRect(32,32,w-64,h-64);ctx.fillStyle=tint;ctx.fillRect(69,86,155,10);
  label(ctx,head,70,155,37,tint,700);
  let words=main.split(' '),rows=[],row='';for(const word of words){let candidate=(row?' ':'')+word;ctx.font='700 91px Arial';if(ctx.measureText(candidate).width>w-140&&row){rows.push(row);row=word;}else row+=candidate;}rows.push(row);
  rows.forEach((r,i)=>label(ctx,r,70,295+i*101,91,'#f4f5f7',700));
  const py=Math.max(525,295+rows.length*101+18);label(ctx,sub,71,py,37,'#bdcbd8',500);
  lines(ctx,70,h-154,w-140,'#3c536b');label(ctx,foot,70,h-91,33,tint,600);
 }
 function plane(parent,w,h,p,rot,texture,name){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:THREE.FrontSide}));mesh.position.set(...p);mesh.rotation.y=rot;mesh.name=name;parent.add(mesh);screens.push(mesh);return mesh;
 }
 plane(deskRoot,1.135,.605,[0,1.395,-.028],0,tex(1600,850,monitor),'Introduction HMI');
 const laurels=[
 ['LEADERSHIP','MCU','Mechatronics Course Union','VP FINANCE 2026–27','#94b9e8'],
 ['MENTORSHIP','CEN 100','First-year peer mentor','TORONTO METROPOLITAN UNIVERSITY','#eab779'],
 ['OUTREACH','FEAS','Engineering ambassador','2024–2026','#94b9e8'],
 ['DESIGN CERTIFICATION','CSWA','SOLIDWORKS Associate','MECHANICAL DESIGN','#eab779'],
 ['SAFETY CERTIFICATION','FIRST AID','CPR / First Aid','CERTIFICATION','#94b9e8'],
 ['RESEARCH','ELIXIR','Undergraduate researcher','ROBOTICS & EXPERIMENTAL VALIDATION','#eab779']
 ];
 for(let side of [-1,1])for(let j=0;j<3;j++){
  const d=laurels[(side===1?3:0)+j],t=tex(1000,960,(c,w,h)=>panel(c,w,h,d));
  plane(root,.946,.909,[side*5.879,2.03,-(4.47+j*1.28)],-side*Math.PI/2,t,'Readable wall credentials');
 }
 plane(root,1.2,.71,[-5.908,2.02,-8.3],Math.PI/2,tex(1300,780,(c,w,h)=>{
  c.fillStyle='#0a1525';c.fillRect(0,0,w,h);c.strokeStyle='#6285a9';c.lineWidth=4;c.strokeRect(30,30,w-60,h-60);
  label(c,'CONNECT',65,105,46,'#dda968',700);label(c,'Hassan Iqbal',65,290,96,'#f2f5f8',700);label(c,'Engineering portfolio',65,409,47,'#b4c9dd',400);lines(c,66,500,w-132,'#4f6e92');label(c,'GitHub  /  LinkedIn',65,598,46,'#aacfff',600);
 }),'Contact display');
 return {deskRoot,screens,walls,floor,ceiling,trim,red,blue,amber};
}
