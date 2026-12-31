// Visual reconstructions of the lighting research exhibits, not exact lab CAD.
export function buildLighting(T,kind){
 const root=new T.Group();root.name=kind==='daylight'?'Daylight test rig visualization':'Occupancy lighting demonstration';
 const material=(color,metalness=0,roughness=.48,emissive=0)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?.45:0});
 const steel=material(0x65717e,.72,.3),charcoal=material(0x1a222c,.25,.62),rubber=material(0x090f16,0,.87),board=material(0x215c45,.1,.58),gold=material(0xc9ae69,.7,.32),chip=material(0x181d24,.1,.5),warm=material(0xffe1a9,.05,.6,0xffba62),cool=material(0xdbeaff,.05,.57,0x8bbaff),red=material(0xb82c39,0,.48),black=material(0x252c33,0,.6),white=material(0xd8dfe8,0,.4);
 function mesh(g,m,x,y,z,p=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;}
 function box(x,y,z,a,b,c,m,p=root){return mesh(new T.BoxGeometry(a,b,c),m,x,y,z,p);}
 function cyl(x,y,z,r,h,m,p=root){return mesh(new T.CylinderGeometry(r,r,h,20),m,x,y,z,p);}
 function line(points,m,r=.008){const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));return mesh(new T.TubeGeometry(c,20,r,6,false),m,0,0,0);}
 function sensor(x,y,z){
  box(x,y,z,.125,.025,.095,board);box(x,y+.022,z,.034,.018,.038,chip);
  box(x,y+.033,z,.015,.008,.02,gold);
  for(let j=0;j<4;j++)box(x-.041+j*.025,y+.018,z+.034,.012,.007,.014,gold);
 }
 function lamp(x,y,z,w,h,m,pitch=0){
  const p=new T.Group();p.position.set(x,y,z);p.rotation.x=pitch;root.add(p);
  box(0,0,0,w,h,.085,steel,p);box(0,0,.048,w-.055,h-.055,.015,rubber,p);
  // Separate frame and opal diffuser, and subtle individual illumination segments.
  box(0,0,.057,w-.09,h-.09,.012,m,p);
  for(let i=0;i<3;i++)box(0,(i-1)*(h-.09)/3,.065,w-.10,.004,.003,white,p);
  return p;
 }
 function controller(x,y,z){
  box(x,y,z,.27,.025,.17,board);box(x-.04,y+.024,z,.08,.025,.065,chip);box(x+.083,y+.024,z+.02,.075,.033,.06,steel);
  for(let i=0;i<8;i++){box(x-.116+i*.03,y+.023,z+.065,.009,.012,.025,gold);box(x-.116+i*.03,y+.023,z-.065,.009,.012,.025,gold);}
 }
 // Compact miniature test platform with a visible edge and anti-slip surface.
 box(0,.035,0,1.38,.07,1.02,charcoal);box(0,.079,0,1.32,.026,.96,rubber);
 if(kind==='daylight'){
  // Two separated test bays. Open fronts make the optical isolation and sensors visible.
  box(0,.38,-.43,1.34,.60,.055,charcoal);
  box(0,.39,-.055,.052,.62,.90,charcoal);
  for(const x of [-.64,.64]){box(x,.34,-.13,.04,.52,.67,charcoal);box(x,.62,-.42,.065,.04,.06,steel);}
  for(const x of [-.33,.33]){
   box(x,.55,-.36,.08,.16,.09,steel);lamp(x,.51,-.29,.56,.32,x<0?warm:cool,.36);
   box(x,.11,.12,.54,.035,.53,steel);box(x,.132,.12,.49,.012,.48,white);
   sensor(x,.153,.20);line([[x,.17,.23],[x,.16,.37],[x*.55,.13,.43],[.05,.14,.45]],red);
  }
  controller(0,.123,.40);
 }else{
  // Suspended panel over a test area; PIR dome and controller are distinct objects.
  for(const x of [-.56,.56]){box(x,.37,-.39,.045,.59,.045,steel);box(x,.075,-.39,.16,.04,.15,steel);box(x,.67,-.22,.035,.04,.36,steel);}
  lamp(0,.66,-.08,1.10,.43,cool,.55);
  box(.44,.59,.105,.045,.12,.065,steel);box(.44,.53,.15,.17,.085,.15,charcoal);mesh(new T.SphereGeometry(.064,24,12,0,Math.PI*2,Math.PI/2,Math.PI/2),white,.44,.497,.15);
  // Physical test-zone floor markings and a small neutral occupancy silhouette.
  for(const x of [-.46,-.15,.15,.46])box(x,.099,.12,.009,.004,.65,steel);
  for(const z of [-.20,.12,.44])box(0,.099,z,.94,.004,.009,steel);
  const human=material(0x9cabb9,.16,.68);const pos=[-.21,.10,.17];
  box(pos[0],pos[1]+.15,pos[2],.12,.17,.066,human);
  mesh(new T.SphereGeometry(.046,20,12),human,pos[0],pos[1]+.28,pos[2]);
  for(const s of [-1,1]){box(pos[0]+s*.036,pos[1]+.049,pos[2],.039,.10,.047,human);const arm=box(pos[0]+s*.083,pos[1]+.16,pos[2],.035,.14,.038,human);arm.rotation.z=s*.18;}
  controller(.44,.12,.38);line([[.44,.15,.37],[.61,.15,.34],[.61,.2,-.36],[.58,.57,-.39],[.44,.54,.15]],red);
 }
 return root;
}
