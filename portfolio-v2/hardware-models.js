// Dimensional visual reconstruction of the Hiwonder JetHexa. Original
// geometry, including perforated brackets, separate bus servos and sensor stack.
export function buildHexapod(T,scale=1){
 const root=new T.Group(),v=(x,y,z)=>new T.Vector3(x,y,z);root.name='JetHexa reference reconstruction';root.scale.setScalar(scale);
 const mat=(color,metalness=.1,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const green=mat(0x459445,.55,.34),edge=mat(0x307744,.5,.4),dark=mat(0x13171b,.15,.43),blackMetal=mat(0x272d31,.55,.35),steel=mat(0xb7bec1,.73,.3),rubber=mat(0x14171a,0,.82),board=mat(0x164435,.1,.45),lens=mat(0x102438,.5,.13),glass=mat(0x050b0f,.12,.12),blue=new T.MeshBasicMaterial({color:0x53bfee}),silver=mat(0xb7c1c6,.6,.27),copper=mat(0xa8824a,.65,.32),wire=mat(0x191a1c,0,.82);
 function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 function cylinder(p,m,x,y,z,r,h,axis='y',n=20){const o=mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o}
 function screw(p,x,y,z,axis='y',radius=.0028){cylinder(p,steel,x,y,z,radius,.002,axis,12);}
 function tube(p,points,r,m=wire){const path=new T.CatmullRomCurve3(points.map(a=>v(...a)));return mesh(p,new T.TubeGeometry(path,18,r,7,false),m)}
 function outline(points){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s}
 function hole(s,x,y,r){const p=new T.Path();p.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(p)}
 function slot(s,x,y,w,h){const p=new T.Path();p.moveTo(x-w/2,y-h/2);p.lineTo(x-w/2,y+h/2);p.lineTo(x+w/2,y+h/2);p.lineTo(x+w/2,y-h/2);p.closePath();s.holes.push(p)}
 function extrusion(s,depth){return new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:true,bevelThickness:.00045,bevelSize:.00045,bevelSegments:1,curveSegments:10})}
 // A compact hexagonal carbon/metal sandwich leaves the electronics visible.
 function chassis(y,w,l,m){const a=w/2,b=l/2,s=outline([[-a*.65,-b],[a*.65,-b],[a,-b*.67],[a,b*.67],[a*.65,b],[-a*.65,b],[-a,b*.67],[-a,-b*.67]]);
 for(const x of [-a*.63,a*.63])for(const z of [-b*.65,0,b*.65])hole(s,x,z,.0036);
 for(const z of [-b*.33,b*.33])slot(s,0,z,.038,.022);
 const g=extrusion(s,.003);g.rotateX(-Math.PI/2);return mesh(root,g,m,0,y,0)}
 chassis(.076,.145,.260,blackMetal);chassis(.125,.159,.286,blackMetal);
 // Green perforated front and side panels, battery inside the lower housing.
 box(root,dark,0,.100,-.026,.097,.038,.154);
 for(const x of [-.059,.059])for(const z of [-.098,.098]){cylinder(root,steel,x,.104,z,.0035,.049);screw(root,x,.130,z)}
 const face=outline([[-.058,-.021],[.058,-.021],[.065,-.008],[.065,.018],[-.065,.018],[-.065,-.008]]);
 for(const x of [-.043,-.022,.022,.043])for(const y of [-.010,.006])hole(face,x,y,.0035);
 slot(face,0,0,.008,.024);
 mesh(root,extrusion(face,.003),green,0,.101,.130);
 // Separate narrow upper electronics carrier and green side cheeks.
 chassis(.163,.123,.213,green);
 box(root,board,0,.142,-.025,.095,.004,.104);
 box(root,blackMetal,0,.150,-.035,.067,.015,.057);
 for(let i=0;i<10;i++)box(root,dark,-.029+i*.006,.161,-.035,.0025,.009,.054);
 for(let i=0;i<4;i++){box(root,silver,.053,.145,-.058+i*.026,.019,.013,.020);box(root,dark,.064,.145,-.058+i*.026,.002,.008,.014)}
 for(let i=0;i<10;i++)box(root,copper,-.040,.146,-.074+i*.009,.004,.004,.003);
 for(const side of [-1,1]){
  const s=outline([[-.049,-.021],[.049,-.021],[.052,.017],[-.052,.017]]);
  for(let j=0;j<4;j++)slot(s,-.029+j*.019,0,.010,.005);
  const g=extrusion(s,.003);g.rotateY(Math.PI/2);mesh(root,g,green,side*.060,.145,-.054);
 }
 // Tilted green OLED front plate with triangular apertures and screen.
 const panel=new T.Group();panel.position.set(0,.147,.102);panel.rotation.x=-.30;root.add(panel);
 const oled=outline([[-.059,-.028],[.059,-.028],[.065,-.018],[.065,.021],[-.065,.021],[-.065,-.018]]);
 for(const s of [-1,1])for(const y of [-.010,.010]){const tr=new T.Path();tr.moveTo(s*.048-.006,y-.005);tr.lineTo(s*.048+.006,y-.005);tr.lineTo(s*.048,y+.006);tr.closePath();oled.holes.push(tr)}
 slot(oled,0,0,.049,.018);mesh(panel,extrusion(oled,.003),green);
 box(panel,dark,0,0,.004,.053,.021,.004);box(panel,blue,0,.003,.0065,.039,.008,.001);
 for(const x of [-.020,.020])screw(panel,x,-.017,.004,'z');
 // Distinct silver capsule with a black optical window and individual lenses.
 function capsule(w,h){const s=new T.Shape(),a=w/2-h/2,r=h/2;s.moveTo(-a,-r);s.lineTo(a,-r);s.absarc(a,0,r,-Math.PI/2,Math.PI/2,false);s.lineTo(-a,r);s.absarc(-a,0,r,Math.PI/2,Math.PI*1.5,false);s.closePath();return s}
 const cameraY=.192;
 mesh(root,extrusion(capsule(.111,.031),.023),silver,0,cameraY,.096);
 mesh(root,extrusion(capsule(.101,.023),.0015),glass,0,cameraY,.120);
 for(const [x,r] of [[-.035,.008],[-.010,.004],[.009,.0045],[.034,.008]]){cylinder(root,blackMetal,x,cameraY,.122,r+.0012,.002,'z');cylinder(root,lens,x,cameraY,.124,r,.0015,'z')}
 for(let i=0;i<10;i++)box(root,dark,-.040+i*.009,cameraY+.015,.108,.003,.0012,.011);
 // Cylindrical LiDAR module installed on the platform, not used for this research.
 cylinder(root,blackMetal,0,.184,-.018,.033,.031);
 cylinder(root,dark,0,.205,-.018,.035,.016);
 cylinder(root,blackMetal,0,.214,-.018,.034,.004);
 const lidarWindow=box(root,glass,0,.202,.016,.022,.008,.003);lidarWindow.rotation.y=0;
 // Antennas mounted to the rear of the electronics carrier.
 for(const x of [-.047,.047]){cylinder(root,steel,x,.164,-.091,.006,.008);cylinder(root,dark,x,.188,-.092,.004,.043);cylinder(root,rubber,x,.247,-.092,.0032,.118, 'y',16)}
 const legs=[];
 // Each assembly has independent coxa, femur and tibia pivots.
 function servo(p,x,y,z,axis='x'){
  const g=new T.Group();g.position.set(x,y,z);p.add(g);
  box(g,dark,0,0,0,.034,.031,.039);
  box(g,blackMetal,0,.0155,0,.034,.003,.037);
  for(const s of [-1,1]){cylinder(g,blackMetal,s*.018,0,0,.012,.005,'x');cylinder(g,steel,s*.021,0,0,.0085,.0022,'x');screw(g,s*.023,0,0,'x',.0032)}
  for(const xx of [-.012,.012])for(const zz of [-.013,.013])screw(g,xx,.017,zz);
  box(g,steel,0,-.005,.020,.014,.010,.002);box(g,dark,0,-.005,.0215,.010,.006,.002);
  return g;
 }
 // Plate strips are actual cutout extrusions oriented along the link axis.
 function link(p,a,b,width,m,kind){
  const dir=b.clone().sub(a),len=dir.length(),G=new T.Group();G.position.copy(a);G.quaternion.setFromUnitVectors(v(0,1,0),dir.clone().normalize());p.add(G);
  const s=outline([[-width*.31,0],[width*.31,0],[width*.5,.010],[width*.5,len-.012],[width*.31,len],[-width*.31,len],[-width*.5,len-.012],[-width*.5,.010]]);
  for(const y of [.007,len-.007])hole(s,0,y,.003);
  if(kind==='tibia'){slot(s,0,len*.28,width*.30,len*.23);slot(s,0,len*.61,width*.34,len*.12);for(let i=0;i<3;i++)hole(s,0,len*.79+i*.006,.002)}
  else{slot(s,0,len*.49,width*.38,len*.36)}
  const geo=extrusion(s,.0024);mesh(G,geo,m,0,0,-.011);mesh(G,geo,m,0,0,.009);
  for(const y of [.008,len-.008]){cylinder(G,steel,0,y,0,.0025,.025,'z',12);}
  return G
 }
 // URDF reference hip offsets and nominal coxa, femur and tibia lengths.
 for(const side of [-1,1])for(const pos of [-1,0,1]){
  const hip=new T.Group();hip.position.set(side*(pos===0?.073535:.05098),.088,pos*.093205);hip.rotation.y=Math.atan2(side,pos===0?0:pos);root.add(hip);
  // Green near-body horn and coxa, black center joint, long green shin.
  servo(hip,0,0,0);const coxaEnd=v(0,0,.04505);
  link(hip,v(0,0,0),coxaEnd,.028,green,'coxa');servo(hip,0,0,.043);
  const femur=new T.Group();femur.position.copy(coxaEnd);hip.add(femur);
  const knee=v(0,.054,Math.sqrt(.07703**2-.054**2));
  link(femur,v(0,0,0),knee,.033,blackMetal,'femur');
  const kneeServo=servo(femur,knee.x,knee.y,knee.z);
  const tibia=new T.Group();tibia.position.copy(knee);femur.add(tibia);
  const foot=v(0,-Math.sqrt(.123**2-.026**2),.026);
  link(tibia,v(0,0,0),foot,.030,green,'tibia');
  const pad=mesh(tibia,new T.SphereGeometry(.010,16,10),rubber,foot.x,foot.y,foot.z);pad.scale.set(.84,.66,1);
  tube(hip,[[.009,.017,.004],[.021,.024,.021],[.019,.010,.041],[.010,.003,.047]],.0022);
  tube(femur,[[.012,.012,.005],[.018,.036,.020],[.018,.062,.040],[.010,knee.y+.010,knee.z]],.0021);
  for(const s of [-1,1]){cylinder(hip,green,s*.021,.002,.020,.008,.004,'x');screw(hip,s*.024,.002,.020,'x')}
  legs.push({femur,tibia,front:pos===1})
 }
 // Ground geometry exactly to the display surface, rather than floating or
 // intersecting. All six neutral feet are constructed at the same height.
 root.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(root);const floor=bounds.min.y/scale;
 for(const child of root.children)child.position.y-=floor;
 return {root,setLift(t){for(const l of legs){l.femur.rotation.x=l.front?-.70*t:0;l.tibia.rotation.x=l.front?-.22*t:0;}}};
}

// Chassis shape uses factual plate dimensions, not the STL mesh itself. Adds
// actual plate holes, slots, hardware, material separation, and circuit details.
export function refineRover(T,root){
 const assembly=root.getObjectByName('RoverAssembly');if(!assembly)return;
 const name=o=>o.name.replace(/_/g,' '),mat=(color,metalness=.1,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const acrylic=mat(0x181c22,.15,.27),steel=mat(0xb9bec4,.7,.34),black=mat(0x141619,.04,.54),pcb=mat(0x152d26,.18,.47),gold=mat(0xb4985a,.68,.31),tan=mat(0xb4a68c,.1,.55);
 const find=n=>{let found;assembly.traverse(o=>{if(name(o)===n)found=o});return found};
 const add=(parent,geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
 const b=(p,m,x,y,z,w,h,d)=>add(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const c=(p,m,x,y,z,r,h,n=16)=>add(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
 function plate(parent,old,y,top){
  const s=new T.Shape();s.moveTo(.662,.755);s.quadraticCurveTo(.58,1.12,0,1.154);s.quadraticCurveTo(-.58,1.12,-.662,.755);s.lineTo(-.47,.65);s.lineTo(-.47,.12);s.lineTo(-.66,.065);s.lineTo(-.66,-.065);s.lineTo(-.47,-.12);s.lineTo(-.47,-.65);s.lineTo(-.662,-.755);s.quadraticCurveTo(-.58,-1.12,0,-1.154);s.quadraticCurveTo(.58,-1.12,.662,-.755);s.lineTo(.47,-.65);s.lineTo(.47,-.12);s.lineTo(.66,-.065);s.lineTo(.66,.065);s.lineTo(.47,.12);s.lineTo(.47,.65);s.closePath();
  const hole=(x,z,r)=>{const p=new T.Path();p.absarc(x,z,r,0,Math.PI*2,true);s.holes.push(p);};
  for(const x of [-.30,.30])for(const z of [-.88,.88])hole(x,z,.033);
  for(const z of [-.57,.57])hole(0,z,top?.135:.17);
  for(const x of [-.28,.28])for(const z of [-.36,.36])hole(x,z,.027);
  if(!top)for(const x of [-.27,.27])for(const z of [-.55,.55]){const h=new T.Path();h.moveTo(x-.075,z-.105);h.lineTo(x+.075,z-.105);h.lineTo(x+.075,z+.105);h.lineTo(x-.075,z+.105);h.closePath();s.holes.push(h);}
  const g=new T.ExtrudeGeometry(s,{depth:.042,bevelEnabled:true,bevelSegments:1,bevelThickness:.002,bevelSize:.003,curveSegments:24});g.rotateX(-Math.PI/2);
  old?.removeFromParent();const o=add(parent,g,acrylic,0,y-.021,0);o.name=top?'Profiled upper acrylic plate':'Profiled bottom acrylic plate';
  for(const x of [-.30,.30])for(const z of [-.88,.88]){c(parent,steel,x,y+.028,z,.043,.013,16);b(parent,black,x,y+.036,z,.026,.004,.006);}
 }
 const chassis=find('Chassis'),deck=find('Deck');if(chassis&&deck){plate(chassis,find('Lower acrylic chassis'),.315,false);plate(deck,find('Upper acrylic chassis'),.75,true);}
 const controller=find('Controller');if(controller){
  const shield=find('Smart car shield');if(shield)shield.material=pcb;
  // Populate support circuitry and plated header details between the keyed ports.
  for(let i=0;i<8;i++){const z=-.25+i*.063;b(controller,i%2?tan:black,0.09,.956,z,.024,.011,.016);b(controller,gold,.119,.952,z,.012,.004,.018);}
  for(let i=0;i<5;i++){const x=-.14+i*.064;b(controller,black,x,.959,.27,.040,.015,.032);b(controller,steel,x,.962,.291,.022,.004,.009);}
  for(const x of [-.269,.269])for(let i=0;i<12;i++){c(controller,gold,x,.84,-.32+i*.055,.008,.012,8);}
  for(const [x,z] of [[-.08,.13],[.12,-.07]]){b(controller,black,x,.981,z,.095,.025,.085);for(let i=0;i<5;i++){b(controller,steel,x-.056,.968,z-.032+.016*i,.025,.005,.007);b(controller,steel,x+.056,.968,z-.032+.016*i,.025,.005,.007);}}
 }
 const ir=find('IR');if(ir){for(const x of [-.18,0,.18]){b(ir,steel,x,.22,.98,.032,.012,.017);b(ir,black,x,.215,1.012,.032,.009,.019);}for(let i=0;i<4;i++)b(ir,tan,-.09+i*.060,.246,.91,.021,.009,.024);}
 const power=find('Power');if(power){for(const x of [-.27,.27])for(const z of [-.46,-.86])c(power,steel,x,1.011,z,.023,.012,12);}
 assembly.traverse(o=>{if(!o.isMesh)return;let n=name(o);if(/rubber tyre|tire chevron/i.test(n)&&o.material?.isMeshStandardMaterial){o.material.roughness=.89;o.material.metalness=0;}if(/acrylic/.test(n)&&o.material?.isMeshStandardMaterial)o.material.roughness=.30;});
}
