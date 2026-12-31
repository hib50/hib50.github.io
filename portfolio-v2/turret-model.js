// Original, nonfunctional visual reconstruction of a foam-toy robotics demonstrator.
// The geometry depicts an exhibit, not a mechanical or electronic construction plan.
export function buildTurret(T){
 const root=new T.Group();root.name='Gesture controlled foam toy demonstrator';
 const mat=(color,metalness=.08,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const black=mat(0x171b20,.15,.48), graphite=mat(0x30363d,.22,.47), rubber=mat(0x111317,0,.87), yellow=mat(0xb18b36,.13,.47), steel=mat(0x929da5,.75,.29), blue=mat(0x367baa,0,.64), orange=mat(0xe08b45,0,.65), copper=mat(0xc34e47,0,.62), darkblue=mat(0x31506b,0,.62);
 function mesh(g,m,p,parent=root){const o=new T.Mesh(g,m);o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 function box(p,s,m,parent=root){return mesh(new T.BoxGeometry(...s),m,p,parent);}
 function cyl(p,r,h,m,parent=root,r2=r){return mesh(new T.CylinderGeometry(r,r2,h,32),m,p,parent);}
 function link(a,b,width,m,parent=root){const pa=new T.Vector3(...a),pb=new T.Vector3(...b),v=pb.clone().sub(pa);const o=mesh(new T.BoxGeometry(width,v.length(),width),m,pa.clone().lerp(pb,.5).toArray(),parent);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
 function tube(points,r,m,parent=root){const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));return mesh(new T.TubeGeometry(path,24,r,6,false),m,[0,0,0],parent);}
 // Low-profile, open-truss tripod feet.
 for(let i=0;i<3;i++){
  const leg=new T.Group();leg.rotation.y=i*Math.PI*2/3+Math.PI/6;root.add(leg);
  box([0,.035,.66],[.20,.07,.24],rubber,leg);
  link([0,.08,.68],[0,.13,.13],.09,black,leg);
  link([0,.08,.68],[0,.32,.20],.095,black,leg);
  link([0,.13,.15],[0,.32,.20],.115,graphite,leg);
  for(const x of [-.055,.055]){const m=cyl([x,.12,.62],.021,.018,steel,leg);m.rotation.z=Math.PI/2;}
 }
 cyl([0,.17,0],.245,.16,black);cyl([0,.267,0],.255,.045,yellow);
 cyl([0,.32,0],.20,.075,graphite);cyl([0,.36,0],.17,.035,steel);
 const upright=new T.Group();upright.position.y=.38;root.add(upright);
 box([0,.14,0],[.25,.23,.28],black,upright);
 for(const x of [-.17,.17]){
  link([x,.18,-.08],[x,.46,.11],.105,black,upright);
  link([x,.18,.12],[x,.46,.11],.07,graphite,upright);
  const s=cyl([x,.43,.11],.103,.055,black,upright);s.rotation.z=Math.PI/2;
  const pin=cyl([x*1.29,.43,.11],.052,.023,steel,upright);pin.rotation.z=Math.PI/2;
 }
 // Compact upper cage, recognizable external toy foam accents, no firing internals.
 const head=new T.Group();head.position.set(0,.46,.11);head.rotation.x=-.10;upright.add(head);
 box([0,-.07,.035],[.35,.075,.63],black,head);
 box([0,.17,.035],[.37,.07,.62],black,head);
 for(const x of [-.19,.19])for(const z of [-.22,.25])box([x,.05,z],[.075,.28,.07],graphite,head);
 for(const x of [-.208,.208]){
  box([x,.03,-.27],[.045,.22,.14],yellow,head);
  for(const z of [-.22,.235]){const s=cyl([x,.19,z],.018,.018,steel,head);s.rotation.z=Math.PI/2;}
 }
 // Blue and orange decorative foam-dart silhouettes held in the display cage.
 for(let i=0;i<4;i++){
  const x=-.12+i*.08;
  const dart=cyl([x,.045,.02],.029,.39,blue,head);dart.rotation.x=Math.PI/2;
  const tip=cyl([x,.045,.23],.030,.045,orange,head);tip.rotation.x=Math.PI/2;
 }
 box([0,.205,-.13],[.25,.036,.20],graphite,head);
 box([0,-.16,-.07],[.24,.09,.23],darkblue,upright);
 tube([[-.15,.12,-.13],[-.31,.14,-.13],[-.29,.40,.02],[-.16,.47,-.09]],.013,copper,upright);
 tube([[.10,.11,-.14],[.33,.10,-.18],[.29,.36,-.04],[.17,.47,-.10]],.012,steel,upright);
 return {root};
}
