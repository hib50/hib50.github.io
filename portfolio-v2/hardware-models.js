// Original lightweight exhibition models. JetHexa joint dimensions from Hiwonder
// jethexa_description.urdf.xacro, and plate dimensions from ELEGOO V4 reference STL.
// These are visual reconstructions, not redistributed manufacturer mesh files.
export function buildHexapod(T,scale=4.4){
 const root=new T.Group(),v=(x,y,z)=>new T.Vector3(x,y,z);root.name='JetHexa reference reconstruction';root.scale.setScalar(scale);
 const mat=(c,metal=.12,rough=.45)=>new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});
 const green=mat(0x4c9d3e,.58,.38),dark=mat(0x161a20,.20,.52),carbon=mat(0x252b30,.18,.48),metal=mat(0xa5a7a9,.74,.31),rubber=mat(0x111216,0,.87),board=mat(0x163e31,.15,.55),lens=mat(0x1b3c5b,.4,.17),white=mat(0xaeb6b9,.1,.5),red=mat(0xbc3f3f,.2,.5),wire=mat(0x272a30,0,.8);
 const make=(parent,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
 const box=(p,m,x,y,z,w,h,d)=>make(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(p,m,x,y,z,r,h,axis='y',n=20)=>{let o=make(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o};
 const bolt=(p,x,y,z,axis='y')=>{cyl(p,metal,x,y,z,.0035,.0025,axis,12);};
 function tube(p,pts,r,m){const curve=new T.CatmullRomCurve3(pts.map(a=>v(...a)));make(p,new T.TubeGeometry(curve,14,r,7,false),m)}
 function plate(p,y,m,w=.165,l=.3556){
  let s=new T.Shape(),a=w/2,b=l/2,k=.035;s.moveTo(-a+k,-b);s.lineTo(a-k,-b);s.lineTo(a,-b+k);s.lineTo(a,b-k);s.lineTo(a-k,b);s.lineTo(-a+k,b);s.lineTo(-a,b-k);s.lineTo(-a,-b+k);s.closePath();
  for(const [x,z] of [[-.052,-.12],[.052,-.12],[-.052,.12],[.052,.12],[-.06,0],[.06,0]]){const h=new T.Path();h.absarc(x,z,.005,0,Math.PI*2,true);s.holes.push(h);}
  const g=new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:true,bevelThickness:.0007,bevelSize:.0007,bevelSegments:1,steps:1,curveSegments:12});g.rotateX(-Math.PI/2);return make(p,g,m,0,y,0);
 }
 // JetHexa body is a layered frame with visible posts, controller and battery.
 plate(root,.119,green,.165,.3556);plate(root,.166,green,.160,.342);
 box(root,dark,0,.143,-.025,.103,.036,.185);
 for(const x of [-.055,.055])for(const z of [-.115,0,.115]){cyl(root,metal,x,.144,z,.004,.048);bolt(root,x,.172,z);}
 box(root,board,0,.178,-.045,.084,.007,.108);
 box(root,dark,0,.184,-.045,.042,.006,.040);
 for(const x of [-.038,.038]){for(let i=0;i<7;i++)box(root,metal,x,.184,-.082+i*.011,.008,.003,.004);}
 for(let i=0;i<5;i++)box(root,white,-.034+i*.017,.185,.016,.010,.008,.009);
 // Installed LiDAR is present physically but is not used for Hassan's mapping.
 cyl(root,dark,0,.197,-.082,.036,.035);cyl(root,carbon,0,.216,-.082,.037,.009);cyl(root,metal,0,.221,-.082,.031,.002);
 box(root,carbon,0,.185,.102,.084,.034,.032);box(root,white,0,.211,.132,.112,.029,.028);
 for(const x of [-.037,0,.037]){cyl(root,dark,x,.212,.147,.011,.006,'z');cyl(root,lens,x,.212,.151,.0075,.003,'z');}
 const legs=[];
 function bracket(p,a,b,depth=.025){
  const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5),g=new T.BoxGeometry(.013,d.length(),depth);
  for(const off of [-.009,.009]){const o=make(p,g,green,mid.x,mid.y,mid.z+off);o.quaternion.setFromUnitVectors(v(0,1,0),d.clone().normalize());}
 }
 function servo(p,at,angle,horizontal=false){
  const g=new T.Group();g.position.copy(at);g.rotation.y=angle;p.add(g);
  box(g,dark,0,0,0,.035,.032,.039);box(g,carbon,0,.017,0,.033,.005,.036);
  cyl(g,metal,0,.021,0,.012,.006);cyl(g,dark,0,.025,0,.008,.004);
  for(const x of [-.011,.011])for(const z of [-.013,.013])bolt(g,x,.021,z);
  box(g,white,0,-.008,.022,.016,.011,.006);return g;
 }
 // URDF hip offsets and link lengths in metres, coxa 45 mm, femur 77 mm, tibia 123 mm.
 for(const side of [-1,1])for(const pos of [-1,0,1]){
  const hip=v(side*(pos===0?.073535:.05098),.100,pos*.093205);
  const angle=Math.atan2(side,pos===0?0:pos),base=new T.Group();base.position.copy(hip);base.rotation.y=angle;root.add(base);
  const a=v(0,0,0),b=v(0,0,.04505),c=v(0,.027,.04505+Math.sqrt(.07703**2-.027**2)),d=v(0,-.114,c.z+Math.sqrt(.123**2-.105**2)*.36);
  // Coxa reaches outward, femur rises, tibia drops to the floor.
  d.y=c.y-Math.sqrt(.123**2-.035**2);d.z=c.z+.035;
  servo(base,a,0);bracket(base,a,b,.027);servo(base,b,.5);bracket(base,b,c,.026);servo(base,c,.5);
  const t=c.clone().lerp(d,.88);bracket(base,c,t,.027);const foot=make(base,new T.SphereGeometry(.012,12,8),rubber,d.x,d.y,d.z);foot.scale.set(1,.72,1);
  tube(base,[[.009,.020,.005],[.018,.038,.045],[.018,.052,.088],[.008,.032,c.z]],.0025,wire);
  tube(base,[[-.007,.021,.008],[-.015,.034,.048],[-.015,.048,.087],[-.008,.031,c.z]],.0016,red);
  legs.push({g:base,front:pos===1,side});
 }
 return{root,setLift(t){for(const l of legs){l.g.rotation.x=l.front?-.73*t:0;}}};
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
