/* Distinct technical visualizations, deliberately schematic where original measured data
   or CAD is not public. No synthetic measurement values are represented as results. */
(()=>{
'use strict';
const plans={
 daylight:[['photo','hero','amber'],['photo','reverse','blue'],['tunnel','wide','amber'],['circuit','wide','blue'],['daycurve','field','amber'],['logging','reverse','blue'],['daylightResult','results','amber'],['photo','reverse','red']],
 rover:[['assembly','hero','amber'],['explode','wide','blue'],['drive','inspect','amber'],['photo','reverse','blue'],['heading','field','red'],['maze','wide','blue'],['runs','results','amber'],['reading','reading','blue']],
 hexapod:[['hex','hero','green'],['pointcloud','wide','green'],['hex','inspect','blue'],['photo','reverse','green'],['reading','reading','blue']],
 pcb:[['photo','hero','green'],['photo','reverse','blue'],['photo','field','green'],['reading','reading','blue']],
 vision:[['turret','hero','amber'],['turret','inspect','blue'],['gesture','wide','blue'],['serial','reverse','amber'],['reading','reading','red'],['turret','results','blue']],
 occupancy:[['coverage','hero','amber'],['occupancyTest','wide','blue'],['reading','reading','blue'],['occupancyResult','results','amber']]
};
const colors={amber:'#efb269',blue:'#83b9ff',red:'#ff7889',green:'#86d5ad'};
const $=(tag,cls,t)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(t)e.textContent=t;return e;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const ease=t=>t*t*(3-2*t);
function design(id,i){const a=plans[id]?.[i]||['flow','inspect','blue'];return{kind:a[0],layout:a[1],accent:colors[a[2]],tone:a[2],key:id+'-'+i};}
function graphic(container,kind,chapter,project,reduce){
 const wrapper=$('div','technical-visual');const cv=$('canvas','technical-canvas');cv.width=1440;cv.height=900;wrapper.append(cv);container.append(wrapper);
 const captions={tunnel:'Illustration of the two isolated measurement zones',circuit:'Functional signal paths for the test rig',daycurve:'Illustrative daylight response, not measured data',logging:'Data acquisition and analysis workflow',daylightResult:'Rounded modeled savings range, not field measured savings',occupancyResult:'Qualitative summary of modeled energy reductions',maze:'Illustration of one local route decision, not a recorded maze',pointcloud:'Illustrative RGBD spatial reconstruction, not a captured map',gesture:'Perception and motion workflow',serial:'Serial command flow, illustrative waveform',coverage:'Illustrative sensor coverage, not measured detection range',occupancyTest:'Illustrative test sequence, not recorded times'};
 cv.setAttribute('role','img');cv.setAttribute('aria-label',captions[kind]||chapter.title);
 const cap=$('p','technical-caption',captions[kind]||'Functional engineering illustration');wrapper.append(cap);
 const ctx=cv.getContext('2d');const W=960,H=600,A=design(project,window.studio?.chapterIndex||0).accent;
 const color=container.closest('#case-study')?.style.getPropertyValue('--chapter-accent')||A;
 let stopped=false,frame=0,begin=performance.now();
 const reduced=reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const acc=color.trim()||'#83b9ff',muted='#7790a5',white='#dfedf9';
 function line(x1,y1,x2,y2,stroke=muted,width=2,a=1){ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();}
 function path(points,stroke=acc,width=3,a=1,progress=1){
  if(!points.length||progress<=0)return;ctx.save();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.globalAlpha=a;ctx.beginPath();ctx.moveTo(...points[0]);let k=clamp(progress,0,1)*(points.length-1),i=0;for(i=1;i<=Math.min(points.length-1,Math.floor(k));i++)ctx.lineTo(...points[i]);if(i<points.length&&k>i-1){const f=k-(i-1),q=points[i-1],r=points[i];ctx.lineTo(q[0]+(r[0]-q[0])*f,q[1]+(r[1]-q[1])*f);}ctx.stroke();ctx.restore();
 }
 function text(t,x,y,size=20,col=white,weight=600,align='left',alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=col;ctx.font=weight+' '+size+'px Arial,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y);ctx.restore();}
 function box(x,y,w,h,fill='#152331',border='#526a82',r=10,alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(border){ctx.strokeStyle=border;ctx.lineWidth=2;ctx.stroke();}ctx.restore();}
 function dot(x,y,r,col=acc,a=1){ctx.save();ctx.globalAlpha=a;ctx.beginPath();ctx.fillStyle=col;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();}
 function poly(p,fill,border='#567186',alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(...p[0]);p.slice(1).forEach(q=>ctx.lineTo(...q));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(border){ctx.strokeStyle=border;ctx.lineWidth=1.8;ctx.stroke();}ctx.restore();}
 function stage(t,i,total=4){return ease(clamp((t-i*.68/Math.max(1,total-1))/.32,0,1));}
 function node(x,y,w,h,title,desc,a=1,highlight=false){box(x,y,w,h,highlight?'#203345':'#101f2c',highlight?acc:'#425b71',9,a);ctx.save();ctx.globalAlpha=a;ctx.fillStyle=highlight?acc:'#45627d';ctx.fillRect(x,y,4,h);ctx.restore();text(title,x+15,y+h*.34,Math.min(21,w/8),white,600,'left',a);text(desc,x+15,y+h*.68,Math.min(14,w/13),muted,500,'left',a);}
 function arrow(x1,y1,x2,y2,a=1){const d=Math.atan2(y2-y1,x2-x1);line(x1,y1,x2,y2,acc,2.5,a);path([[x2-10*Math.cos(d-.45),y2-10*Math.sin(d-.45)],[x2,y2],[x2-10*Math.cos(d+.45),y2-10*Math.sin(d+.45)]],acc,2.5,a);}
 function prism(x,y,w,d,h,a=1,col='#223a50'){
  const p=[x,y],q=[x+w,y],r=[x+w+d*.65,y-d*.45],s=[x+d*.65,y-d*.45];
  poly([p,q,[q[0],q[1]+h],[p[0],p[1]+h]],'#0d1927','#47657d',a);
  poly([q,r,[r[0],r[1]+h],[q[0],q[1]+h]],'#172b3e','#47657d',a);
  poly([p,q,r,s],col,'#7192ac',a);
 }
 function base(t){
  ctx.clearRect(0,0,W,H);let g=ctx.createRadialGradient(510,275,25,510,275,620);g.addColorStop(0,'#142239');g.addColorStop(1,'#080e17');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // Ground plane perspective across the visual; not a decorative data dashboard.
  for(let i=-6;i<=6;i++)line(480+i*68,237,480+i*178,600,'#36516a',1,.15);
  for(let i=0;i<8;i++){let y=260+i*i*5.4;line(0,y,W,y,'#36516a',1,.12);}
  const fade=clamp(t*1.8,0,1);line(44,48,916,48,'#48627a',1,.5*fade);
 }
 const drawings={
 tunnel(t){
  const a=stage(t,0),b=stage(t,1),c=stage(t,2),d=stage(t,3);
  text('Simulated daylight',130,100,24,acc,600,'left',a);text('Independent fixture zone',552,100,24,white,600,'left',b);
  prism(95,275,300,125,165,a);prism(510,275,300,125,165,b);
  // open tops, two distinct isolated enclosures shown in an axonometric cutaway
  poly([[111,269],[381,269],[436,222],[167,222]],'#17222c','#c48b51',a);
  poly([[527,269],[797,269],[852,222],[583,222]],'#151e2a','#6e9dce',b);
  prism(391,218,38,141,216,c,'#314353');
  box(126,285,57,104,'#f5c481',acc,6,a);box(541,285,57,104,'#d7eaff','#8db6ef',6,b);
  for(let i=0;i<4;i++){line(183,303+i*22,365,320+i*17,'#ffbd66',2,c*.65);line(598,303+i*22,779,320+i*17,'#9ccaff',2,d*.67);}
  dot(366,392,8,acc,c);dot(777,392,8,'#83b9ff',d);text('Sensor 1',251,476,18,acc,600,'center',d);text('Sensor 2',671,476,18,'#83b9ff',600,'center',d);
  text('Optical barrier',476,160,19,white,600,'center',c);line(476,178,423,225,muted,1.5,c);
 },
 circuit(t){
  const a=stage(t,0),b=stage(t,1),c=stage(t,2),d=stage(t,3);
  text('Simulate daylight',55,88,24,acc,700,'left',a);
  const top=[['ESP32','Programmed profile',50],['MCP4725','DAC',285],['Amplifier','0 to 10 V',520],['Source panel','Simulated daylight',755]];
  top.forEach(([name,desc,x],i)=>{node(x,123,157,90,name,desc,stage(t,i,4),i===0);if(i<3)arrow(x+157,169,x+230,169,stage(t,i+1,4));});
  arrow(835,214,835,298,b);text('Light exposure',810,252,16,acc,500,'right',b);
  node(752,303,166,90,'Test fixture','Internal light response',c);
  text('Measure the response',55,270,24,white,700,'left',c);
  node(50,303,182,90,'VEML7700','Source and work plane',c);node(285,303,180,90,'Voltage divider','Fixture control signal',c);
  node(520,303,170,90,'ESP32','ADC and I2C',d,true);
  path([[835,393],[835,438],[374,438],[374,395]],acc,2.5,d,d);arrow(465,348,520,348,d);
  path([[141,395],[141,473],[605,473],[605,395]],'#83b9ff',2.5,d,d);arrow(605,408,605,395,d);
  text('UART to computer, timestamped CSV',605,528,22,white,600,'center',d);
  arrow(605,478,605,502,d);
 },
 daycurve(t){
  const a=stage(t,0,2),b=stage(t,1,2);
  line(118,460,865,460,muted,2,a);line(118,122,118,460,muted,2,a);
  text('Relative output',120,91,20,white,600,'left',a);text('Changing daylight exposure',490,507,19,muted,500,'center',a);
  for(let i=1;i<4;i++)line(118,460-i*78,865,460-i*78,'#29415b',1,a);
  const p=[],q=[];for(let i=0;i<=100;i++){const x=118+i*7.47,k=Math.sin(i/100*Math.PI)**1.7;p.push([x,420-249*k]);q.push([x,168+249*k]);}
  path(p,'#f3ba6f',4,1,a);path(q,'#85b9ff',4,1,b);
  text('Available daylight',158,136,20,'#f3ba6f',600,'left',b);text('Artificial lighting',842,418,20,'#85b9ff',600,'right',b);
  text('Conceptual inverse response',493,557,17,muted,500,'center',b);
 },
 feedback(t){
  const names=chapter.diagram||[],ps=[[82,164],[365,91],[648,164],[365,381]];
  for(let i=0;i<names.length;i++){const a=stage(t,i),[x,y]=ps[i];node(x,y,230,85,names[i][0],names[i][1],a,i===1);}
  for(let i=0;i<3;i++){const a=ps[i],b=ps[i+1];arrow(a[0]+115,a[1]+43,b[0]+115,b[1]+43,stage(t,i+1)*.80);}
  path([[365,423],[194,423],[194,250]],'#729ccc',2.5,.8,t);arrow(194,265,194,250,stage(t,3));
  box(368,231,224,111,'#0d1725','#5b7b93',8,stage(t,1));text('0–10 V',480,269,45,acc,700,'center',stage(t,2));text('Analog dimming interface',480,312,17,muted,500,'center',stage(t,3));
 },
 logging(t){
  const a=stage(t,0,3),b=stage(t,1,3),c=stage(t,2,3);
  node(48,183,240,128,'ESP32','UART data capture',a,true);arrow(290,247,345,247,b);
  box(350,112,263,306,'#122334','#6886a0',6,b);text('CSV records',372,149,24,white,600,'left',b);
  ['Timestamp','Source illuminance','Work plane illuminance','Fixture control voltage'].forEach((r,i)=>{line(369,192+i*48,603,192+i*48,'#57718a',1,b);text(r,373,218+i*48,16,white,500,'left',stage(t,1+i*.22,3));});
  arrow(615,247,675,247,c);node(680,183,230,128,'MATLAB','Energy integration',c,true);
  text('Compare integrated energy to fixed output reference',480,493,22,acc,600,'center',c);
 },
 daylightResult(t){
  const a=stage(t,0,3),b=stage(t,1,3),c=stage(t,2,3);
  text('Projected annual energy reduction',470,110,29,white,700,'center',a);
  const x=125,y=280,w=710;line(x,y,x+w,y,'#4e6784',4,a);
  [0,10,20,30,40].forEach((n,i)=>{const xx=x+w*i/4;line(xx,y-10,xx,y+10,'#6c8297',2,a);text(n+'%',xx,y+32,17,muted,500,'center',a);});
  const l=x+w*22/40,r=x+w*30/40;line(l,y,r,y,acc,18,b);dot(l,y,10,white,b);dot(r,y,10,white,b);
  text('22 to 30 percent',480,184,52,acc,700,'center',b);
  text('Rounded range across tested daytime profiles',480,366,22,white,500,'center',c);
  text('Compared with an assumed fixed output reference',480,414,18,muted,500,'center',c);
  text('Lab based projection, not a building energy measurement',480,500,18,muted,500,'center',c);
 },
 occupancyResult(t){
  const a=stage(t,0,2),b=stage(t,1,2);
  text('Modeled lighting energy',480,105,28,white,700,'center',a);
  text('Fixed output reference',112,181,22,white,600,'left',a);box(112,215,730,54,'#7b8ea3',null,8,a);
  text('Occupancy responsive operation',112,329,22,white,600,'left',b);box(112,365,730,54,'#263345',null,8,b);box(112,365,365,54,acc,null,8,b);
  text('About half or less of baseline demand',480,483,22,acc,600,'center',b);
  text('Approximate, depends on occupancy profile',480,535,17,muted,500,'center',b);
 },
 occupancyTest(t){
  const a=stage(t,0),b=stage(t,1),c=stage(t,2),d=stage(t,3);
  [['Motion','Controlled stimulus'],['Detect','PIR or microwave'],['Respond','Fixture output changes'],['Record','Detection and dimming']].forEach(([x,y],i)=>{const p=54+i*225;node(p,156,177,100,x,y,stage(t,i),i===1);if(i<3)arrow(p+178,206,p+225,206,stage(t,i+1));});
  line(91,365,860,365,'#65849f',2,a);path([[100,398],[260,398],[260,326],[555,326],[555,398],[840,398]],acc,4,b,t);
  text('Illustrative occupancy event',480,445,23,white,600,'center',c);text('Check detections, false activations and output response',480,505,20,muted,500,'center',d);
 },
 energy(t){
  const a=stage(t,0,2),b=stage(t,1,2),l=chapter.diagram||[];
  const descriptions=project==='occupancy'?['Fixed-output baseline','Occupancy-responsive']:['Fixed-output baseline','Daylight-responsive'];
  function lamp(x,col,p,variable){box(x-118,140,236,225,'#122031','#4c667d',14,p);box(x-81,178,162,100,col,col,4,p);
   for(let i=0;i<5;i++){line(x-78+i*39,290,x-103+i*51,335,col,3,p*(variable?.34:.68));}
   text(variable?'Responsive':'Fixed output',x,405,28,white,600,'center',p);
  }
  lamp(252,'#cbd8e8',a,false);lamp(708,'#edaf60',b,true);text('Baseline',252,451,20,muted,500,'center',a);text('Variable dimming',708,451,20,muted,500,'center',b);
  arrow(388,252,572,252,b);text('Compare modeled energy',480,516,25,acc,600,'center',b);
 },
 maze(t){
  const a=stage(t,0),b=stage(t,1),c=stage(t,2),d=stage(t,3);
  const walls=[[110,115,850,115],[110,115,110,460],[850,115,850,460],[110,460,350,460],[610,460,850,460],[350,255,350,460],[610,255,610,460]];
  walls.forEach(s=>line(...s,'#435a6e',16,a));const x=480,y=245;
  box(x-25,y-39,50,79,'#264f67','#c4d7e8',6,a);box(x-33,y-30,8,60,'#101820',null,2,a);box(x+25,y-30,8,60,'#101820',null,2,a);dot(x,y-43,7,acc,a);
  const p=[[x,y-43,130,y-43],[x,y-43,x,135],[x,y-43,830,y-43]];
  p.forEach((q,i)=>{line(...q,i===2?acc:'#7a9ab5',3,stage(t,i+1));dot(q[2],q[3],5,i===2?acc:'#7a9ab5',stage(t,i+1));});
  text('Left',180,304,19,white,600,'center',b);text('Forward',480,180,19,white,600,'center',c);text('Right',775,304,19,acc,700,'center',d);
  arrow(521,245,785,245,d);text('Choose the longest valid measured direction',480,525,23,acc,600,'center',d);
 },
 pointcloud(t){
  // Deterministic illustrative point cloud, not fake experimental SLAM data.
  const a=stage(t,0,3),b=stage(t,1,3),c=stage(t,2,3);const iso=(x,y,z)=>[457+x*3.1+z*1.52,438-y*2.4-z*.76];
  for(let i=0;i<132;i++){let x=(i%12-5.5)*13,z=Math.floor(i/12)*12;dot(...iso(x,0,z),2.1,'#5e91ac',a*.8);}
  for(let i=0;i<145;i++){let row=Math.floor(i/13),x=(i%13-6)*13;dot(...iso(x,row*10,125),2.5,i%3===0?'#7bd6b1':'#4d86a8',b*.84);}
  for(let i=0;i<90;i++){let y=Math.floor(i/10)*12,z=(i%10)*13;dot(...iso(-78,y,z),2.5,'#76a3e6',c*.75);}
  prism(162,408,110,65,39,.95,'#28544a');text('RGBD',218,443,20,white,600,'center',a);
  poly([[276,413],[558,284],[730,370]],'#285948','#83d9a8',b*.18);path([[272,411],[440,365],[510,343],[662,382]],acc,3,c,t);
  text('Depth and color',93,115,23,white,600,'left',a);text('ROS point cloud',93,158,18,muted,500,'left',b);text('RGBD SLAM',842,100,24,acc,600,'right',c);text('Illustrative spatial reconstruction',480,546,20,muted,500,'center',c);
 },
 stack(t){
  const layers=[['USB-C / power','#234b60'],['RP2040 + flash','#285d49'],['Inertial & environmental sensors','#293f52']];
  layers.forEach(([txt,col],i)=>{const a=stage(t,i,3),y=385-i*96;prism(190,y,430,130,22,a,col);
   for(let k=0;k<6;k++)line(215+k*53,y-9,265+k*53,y-35,'#d5b36f',2,a);dot(615,y-8,8,acc,a);line(649,y-12,770,y-12,acc,2,a);text(txt,789,y-12,19,white,600,'left',a);});
  text('Functional integration',191,82,29,acc,600,'left',stage(t,0));text('Schematic → physical board layout',480,529,20,muted,500,'center',stage(t,2,3));
 },
 kinematics(t){
  const a=stage(t,0),b=stage(t,1),c=stage(t,2),d=stage(t,3),x=434,y=410;
  prism(318,400,240,110,44,a,'#334d5c');const ps=[];
  for(let i=0;i<4;i++){const xx=x-85+i*57,ang=(i-1.5)*.12;let p=[xx,394],q=[xx+Math.sin(ang)*43,278],r=[q[0]+18+Math.sin(ang)*30,205],s=[r[0]+35,176+Math.abs(i-1.5)*12];ps.push([p,q,r,s]);}
  for(let i=0;i<4;i++){const p=ps[i];for(let j=0;j<3;j++){line(...p[j],...p[j+1],'#526b85',22,a);line(...p[j],...p[j+1],'#c4d5e5',5,b);dot(...p[j],11,'#243849',b);dot(...p[j],4,acc,c);}}
  path([[320,406],[255,346],[245,289],[284,253]],'#809bb3',18,b);dot(255,346,11,acc,c);
  text('Joint state',88,156,21,acc,600,'left',b);line(204,165,350,280,acc,1.8,b);
  text('Actuation',770,208,21,white,600,'left',c);line(759,210,548,277,acc,1.8,c);
  text('Adaptation',714,447,22,white,600,'left',d);line(706,437,558,408,acc,1.8,d);
  text('Research objectives · conceptual linkage',480,540,20,muted,500,'center',d);
 },
 gesture(t){
  const a=stage(t,0),b=stage(t,1),c=stage(t,2),d=stage(t,3);
  box(60,102,340,345,'#101c29','#607f9b',12,a);text('Camera frame',80,130,20,white,600,'left',a);
  const palm=[230,345],fingers=[[122,265],[164,180],[205,156],[245,170],[289,218]];
  fingers.forEach((f,i)=>{const q=[palm[0]+(f[0]-palm[0])*.60,palm[1]+(f[1]-palm[1])*.60];path([palm,q,f],'#86d5ad',4,b);dot(...q,7,acc,b);dot(...f,7,acc,b);});dot(...palm,9,acc,b);
  arrow(405,271,500,271,c);node(505,135,350,88,'Raspberry Pi','MediaPipe and OpenCV',c,true);arrow(680,228,680,283,d);node(505,285,350,88,'Arduino','Pan and tilt motion',d);
  text('Landmarks become actuator commands',480,505,22,acc,600,'center',d);
 },
 serial(t){
  const a=stage(t,0,3),b=stage(t,1,3),c=stage(t,2,3);node(85,122,270,91,'Perception','Gesture interpretation',a,true);node(602,122,270,91,'Motion controller','Servo angles',c);
  arrow(355,166,600,166,b);text('115200 baud',480,136,19,acc,700,'center',b);
  box(86,261,786,172,'#0c1927','#43627c',10,b);const bits=[0,1,0,1,1,0,0,1,0,1],p=[];for(let i=0;i<bits.length;i++){let x=112+i*72,y=bits[i]?300:385;p.push([x,y],[x+72,y]);}path(p,acc,3,b,b);
  text('Illustrative serial packets',480,487,21,muted,500,'center',b);text('30 Hz target command rate',480,539,21,white,600,'center',c);
 },
 coverage(t){
  const a=stage(t,0),b=stage(t,1),c=stage(t,2),d=stage(t,3);
  prism(298,133,300,128,60,a,'#385060');box(315,142,272,43,'#d4e3ee','#91badf',4,a);
  const o=[480,201];poly([o,[152,483],[808,483]],'#654c29','#e5ae63',b*.22);poly([o,[267,483],[693,483]],'#245b70','#77b9e7',c*.25);
  for(let i=0;i<4;i++){let h=235+i*55,w=(h-201)*1.16;line(480-w,h,480+w,h,'#86bde3',1,c*.7);}
  dot(480,202,10,acc,b);text('PIR and microwave',480,105,24,white,600,'center',b);text('Representative stimulus',480,517,23,acc,600,'center',d);
  line(142,483,818,483,'#698093',2,d);
 },
 fabrication(t){
  const a=stage(t,0),b=stage(t,1),c=stage(t,2),d=stage(t,3);
  for(let i=0;i<7;i++){const y=388-i*19,aa=stage(t,Math.min(3,i/2),4);prism(281,y,325,112,13,aa,i%2?'#294b65':'#2b3e52');}
  const nozzleY=190+40*(1-c);poly([[453,nozzleY-58],[509,nozzleY-58],[499,nozzleY],[463,nozzleY]],'#607382','#c1d8e8',a);poly([[463,nozzleY],[499,nozzleY],[481,nozzleY+25]],acc,null,b);
  path([[481,nozzleY+27],[481,252],[566,252]],acc,3,c,c);
  text('CAD geometry',93,129,24,white,600,'left',a);text('FDM layering',93,176,22,muted,500,'left',b);text('Fit + test',861,430,24,acc,600,'right',d);line(650,422,743,422,acc,2,d);
 },
 tolerance(t){
  const a=stage(t,0,3),b=stage(t,1,3),c=stage(t,2,3);
  const x1=175+135*c,x2=735-135*c;prism(x1-100,245,200,95,132,a,'#31536a');prism(x2-100,245,200,95,132,b,'#4b493e');
  line(x1+112,407,x2-112,407,acc,2,c);arrow(x1+115,407,(x1+x2)/2-6,407,c);arrow(x2-112,407,(x1+x2)/2+6,407,c);
  text('Prototype',x1,189,25,white,600,'center',a);text('Mating feature',x2,189,25,white,600,'center',b);text('Check clearance and revise',480,515,26,acc,600,'center',c);
 },
 flow(t){const n=chapter.diagram||[];n.forEach(([a,b],i)=>{const x=95+(i%2)*420,y=130+Math.floor(i/2)*180;node(x,y,350,102,a,b,stage(t,i,n.length),i===0);if(i%2===0&&i<n.length-1)arrow(x+350,y+50,x+416,y+50,stage(t,i+1,n.length));});}
 };
 const draw=drawings[kind]||drawings.flow;
 function loop(now){if(stopped||!wrapper.isConnected)return;const t=reduced?1:clamp((now-begin)/2450,0,1);ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);base(t);draw(t);if(t<1)frame=requestAnimationFrame(loop);}
 frame=requestAnimationFrame(loop);return()=>{stopped=true;cancelAnimationFrame(frame);};
}
window.chapterVisuals={design,graphic};
})();
