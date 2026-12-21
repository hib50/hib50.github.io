"""Original conceptual Blender model and kinetic exhibit. No proprietary CAD or exact dimensional claim."""
import bpy,os,math,json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from math import pi,sin,cos
base=os.path.dirname(os.path.abspath(__file__))
# Reuse the original lab's own modeling primitives and its material palette.
primitive_source=os.path.join(base,'build_lab.py')
if not os.path.exists(primitive_source):primitive_source=os.path.join(base,'..','v2portal','build_lab.py')
src=open(primitive_source).read().split('# Floor and structural shell')[0]
exec(compile(src,'lab_primitives','exec'))
scene=bpy.context.scene
scene.cycles.samples=20;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.07
scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=2;scene.cycles.sample_clamp_indirect=1.7
scene.render.threads=3
scene.world.color=(.10,.105,.13)
for m in bpy.data.materials:
 if m.use_nodes:
  bs=m.node_tree.nodes.get('Principled BSDF')
  if bs:
   for l in list(bs.inputs['Normal'].links):m.node_tree.links.remove(l)
black=mat('Matte black engineering nylon',(.014,.017,.021),.08,.51)
acrylic=mat('Smoked black acrylic',(.027,.032,.039),.18,.27)
steel=mat('Machined steel',(.32,.36,.39),.8,.22)
yellow=mat('Injection moulded amber hub',(.66,.31,.023),.05,.46)
pcb=mat('Black sensor soldermask',(.024,.03,.035),.1,.5)
blue=mat('Blue development board soldermask',(.018,.13,.26),.15,.4)
greenboard=mat('IMU soldermask',(.018,.20,.11),.13,.42)
chromed=mat('Polished bearing steel',(.65,.7,.75),1,.13)
railmat=mat('Brushed steel rails',(.22,.24,.27),.78,.25)
redmetal=mat('Crimson anodized mechanism',(.36,.012,.025),.7,.30)
floor=mat('Studio charcoal',(.021,.024,.029),.23,.46)
groups={}
def group(name,fn):
 before=set(bpy.data.objects);fn();new=set(bpy.data.objects)-before;e=empty(name)
 for o in new:o.parent=e
 groups[name]=e
def plate(name,z,w=1.38,l=1.78):
 # rounded and chamfered acrylic outline, positioned in local coordinates
 pts=[(-w*.33,-l*.50),(w*.33,-l*.5),(w*.5,-l*.33),(w*.5,l*.33),(w*.33,l*.5),(-w*.33,l*.5),(-w*.5,l*.33),(-w*.5,-l*.33)]
 n=len(pts);verts=[(x,y,z+h) for h in [-.025,.025] for x,y in pts]
 faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();mesh.materials.append(acrylic);obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
 bevel=obj.modifiers.new('Polished edges','BEVEL');bevel.width=.018;bevel.segments=3
 return obj
def base_group():
 plate('Lower black acrylic chassis',.29)
 for x in [-.47,.47]:
  for y in [-.62,.62]:
   cyl('M3 mounting screw',(x,y,.325),(.065,.065,.025),steel)
group('Chassis',base_group)
def deck_group():
 plate('Upper black acrylic deck',.66,1.31,1.62)
 for x in [-.45,.45]:
  for y in [-.58,.58]:
   cyl('Brass threaded standoff',(x,y,.49),(.055,.055,.32),gold)
   cyl('Socket head screw',(x,y,.705),(.062,.062,.028),steel)
group('Deck',deck_group)
def wheels(side):
 for y in [-.52,.52]:
  x=side*.82;fillet('Geared DC motor housing',(side*.46,y,.30),(.24,.40,.21),yellow,.035)
  cyl('Motor steel can',(side*.39,y+.18,.30),(.17,.17,.22),steel,(pi/2,0,0))
  cyl('Drive axle',(side*.66,y,.34),(.074,.074,.25),steel,(0,pi/2,0))
  cyl('Rubber tire',(x,y,.34),(.62,.62,.25),rubber,(0,pi/2,0));cyl('Yellow wheel hub',(x+side*.133,y,.34),(.43,.43,.035),yellow,(0,pi/2,0))
  cyl('Wheel bearing',(x+side*.155,y,.34),(.105,.105,.026),steel,(0,pi/2,0))
  for i in range(24):
   a=i*2*pi/24
   for dx in [-.061,.061]:box('Tire molded tread',(x+dx,y+cos(a)*.307,.34+sin(a)*.307),(.12,.062,.04),rubber,(a-pi/2,0,0))
  for i in range(6):
   a=i*2*pi/6;cyl('Hub spoke recess',(x+side*.156,y+cos(a)*.141,.34+sin(a)*.141),(.072,.072,.01),black,(0,pi/2,0))
group('DriveLeft',lambda:wheels(-1));group('DriveRight',lambda:wheels(1))
def power():
 fillet('Rechargeable battery pack',(0,.12,.48),(.51,.62,.22),foil,.04);box('Battery protective wrap',(0,.14,.48),(.518,.45,.23),black)
 for x in [-.25,.25]:box('Battery strap',(x,.12,.61),(.025,.62,.025),black)
 tube('Positive battery lead',[(-.11,.41,.52),(-.28,.31,.64),(-.37,.07,.79),(.35,.07,.82)],.016,wire_red)
 tube('Return battery lead',[(.11,.41,.52),(.26,.3,.67),(.35,.19,.82)],.016,rubber)
group('Power',power)
def controller():
 fillet('Arduino microcontroller PCB',(-.14,.15,.715),(.66,.47,.037),blue,.013)
 fillet('USB connector',(-.34,.29,.77),(.16,.16,.103),steel,.012)
 fillet('DC barrel jack',(-.34,-.005,.771),(.15,.13,.11),black,.015)
 box('ATmega328P DIP',(.01,.12,.78),(.31,.12,.055),black)
 for side in [-.072,.072]:
  for i in range(14):box('MCU pin',(-.123+i*.0205,.12+side,.759),(.01,.028,.018),steel)
 for y in [-.044,.344]:
  box('Female pin header',(-.07,y,.762),(.38,.051,.05),black)
  for i in range(12):box('Header contact',(-.24+i*.03,y,.787),(.012,.018,.009),gold)
 for i in range(8):box('SMD passive',(-.16+(i%4)*.06,.18+(i//4)*.052,.746),(.031,.021,.019),steel)
 text('Controller lettering','ATmega328P',(.01,.12,.812),.035,sign,(0,0,0))
 fillet('H-bridge control PCB',(.40,.15,.72),(.32,.39,.038),greenboard,.012)
 box('Dual H-bridge',(.40,.13,.77),(.17,.12,.039),black)
 for i in range(4):cyl('Driver terminals',(.30+i*.066,.28,.79),(.044,.044,.06),steel)
group('Controller',controller)
def sensors():
 fillet('IR reflectance array PCB',(0,-.77,.24),(.60,.20,.035),pcb,.009)
 for x in [-.18,0,.18]:
  box('IR emitter detector housing',(x,-.83,.211),(.10,.066,.036),black)
  box('Optical pair',(x,-.848,.189),(.055,.035,.016),steel)
 for x in [-.25,.25]:cyl('IR standoff',(x,-.74,.265),(.057,.057,.08),steel)
 box('IR harness socket',(0,-.70,.271),(.19,.054,.063),white)
 text('IR lettering','L  M  R',(0,-.77,.26),.045,sign,(0,0,0))
group('IR',sensors)
def sonar():
 fillet('Servo body',(0,-.60,.78),(.23,.19,.22),black,.022)
 cyl('Servo platform',(0,-.60,.917),(.20,.20,.036),steel)
 fillet('Ultrasonic bracket',(0,-.66,1.02),(.29,.11,.19),steel,.016)
 fillet('HC-SR04 PCB',(0,-.735,1.10),(.53,.048,.23),blue,.012)
 for x in [-.154,.154]:
  cyl('Ultrasonic transducer shell',(x,-.787,1.10),(.214,.214,.10),steel,(pi/2,0,0))
  cyl('Transducer dark mesh',(x,-.847,1.10),(.168,.168,.018),black,(pi/2,0,0))
  for i in range(6):box('Transducer mesh line',(x,-.858,1.035+i*.026),(.142,.006,.006),steel)
 for x in [-.077,-.026,.026,.077]:cyl('Ultrasonic pin',(x,-.735,.955),(.015,.015,.075),gold)
group('Sonar',sonar)
def imu():
 fillet('MPU6050 breakout',(.17,.49,.717),(.28,.23,.035),greenboard,.009)
 box('MEMS package',(.17,.49,.749),(.105,.105,.035),black)
 for i in range(6):cyl('I2C header',(.055+i*.046,.58,.752),(.023,.023,.06),gold)
 text('MPU identifier','MPU6050',(.17,.425,.74),.029,sign,(0,0,0))
group('IMU',imu)
def wires():
 for n,col in enumerate([wire_red,wire_yellow,rubber,wire_orange,wire_red]):
  off=-.20+n*.099
  tube('Servo & sensor jumper',( (off,.00,.79),(off*.85,-.22,.86),(off*.60,-.41,.92),(off*.5,-.62,.95)),.012,col)
 for side in [-1,1]:
  tube('Motor harness',[(side*.42,-.49,.38),(side*.29,-.35,.43),(side*.31,.03,.66),(side*.39,.10,.76)],.013,wire_red)
  tube('Motor harness return',[(side*.45,.50,.37),(side*.33,.44,.46),(side*.36,.21,.70),(side*.40,.15,.8)],.013,rubber)
group('Harness',wires)
# Gallery platform and a mechanical curved marble rail. Every stage is a distinct trigger.
fillet('Circular showcase plinth',(0,0,-.09),(5.7,4.1,.20),matte,.085)
box('Floor',(0,0,-.28),(200,200,.15),floor)
def path(t,rad=0):
 a=-pi+.17+(pi-.34)*t
 return Vector(((2.52+rad)*cos(a),(1.96+rad)*sin(a),1.13-.88*t))
for side in [-1,1]:
 tube('Twin rail', [path(i/32,side*.092) for i in range(33)],.026,railmat)
for i in range(0,17,2):
 t=i/16;p=path(t);p1=path(t,-.12);p2=path(t,.12)
 rod('Rail cross brace',p1,p2,.033,darksteel)
 rod('Rail support',(p.x,p.y,.035),(p.x,p.y,p.z),.035,steel)
 cyl('Mounting flange',(p.x,p.y,.045),(.19,.19,.045),darksteel)
# Mechanisms: pivoted lever and toothed wheel per trigger, driven by the marble in the browser.
for j,t in enumerate([.08,.25,.42,.59,.76,.93]):
 p=path(t,.27)
 hub=empty('Lever'+str(j),(p.x,p.y,p.z-.055))
 cyl('Lever base spindle',(0,0,0),(.16,.16,.09),steel,parent=hub)
 bar=fillet('Trigger arm',(.12,0,.025),(.26,.047,.048),redmetal,.016,parent=hub)
 cyl('Marble lever contact',(.245,0,.03),(.09,.09,.037),steel,parent=hub)
 # base rotary ring and visible fasteners
 cyl('Trigger housing',(p.x,p.y,p.z-.10),(.22,.22,.10),darksteel)
 rod('Trigger post',(p.x,p.y,.035),(p.x,p.y,p.z-.13),.045,steel)
 for i in range(10):
  a=i*2*pi/10;box('Machined gear tooth',(p.x+.103*cos(a),p.y+.103*sin(a),p.z-.08),(.038,.049,.058),railmat,(0,0,a))
# subtle red light at top of rail and perimeter
for k in range(4):
 a=path(k*.27+.03,.17);b=path(k*.27+.17,.17);tube('Low red edge accent',[a.lerp(b,i/4)-Vector((0,0,.12)) for i in range(5)],.012,redsoft)
ball=sphere('Marble',path(0)+Vector((0,0,.105)),(.25,.25,.25),chromed);ball.hide_render=True
# Clean studio illumination, not a noisy glowing room backdrop.
area('Large softbox',(0,-4,6),(0,0,.5),(.88,.92,1),900,5,'RECTANGLE',3)
area('Cool rim',(4,3,4),(0,0,.6),(.42,.65,1),850,3,'RECTANGLE',2)
area('Crimson rim',(-4,1,2.8),(0,0,.55),(1,.10,.16),550,2.7,'RECTANGLE',2)
area('White fill',(0,4,6),(0,0,.5),(1,.98,.92),600,4)
camdata=bpy.data.cameras.new('Exhibit Camera');cam=bpy.data.objects.new('Exhibit Camera',camdata);scene.collection.objects.link(cam)
cam.location=(4.25,-7.6,5.2);cam.rotation_euler=(Vector((0,0,.48))-cam.location).to_track_quat('-Z','Y').to_euler()
camdata.lens=32;scene.camera=cam
# Original component offsets: successive triggered movements, not engineering measurements.
poses=[
{},
{'DriveLeft':(-.64,0,.045),'DriveRight':(.64,0,.045),'Deck':(0,0,.18),'Power':(0,.35,.28)},
{'DriveLeft':(-.58,0,.045),'DriveRight':(.58,0,.045),'Deck':(0,0,.56),'Power':(0,.54,.55),'IR':(0,-.52,.25),'Sonar':(0,-.31,.64),'IMU':(.33,.21,.43),'Controller':(0,0,.56),'Harness':(0,0,.55)},
{'DriveLeft':(-.50,0,0),'DriveRight':(.50,0,0),'Deck':(0,0,.68),'Power':(0,.68,.42),'IR':(0,-.36,.18),'Sonar':(0,-.25,.86),'IMU':(.52,.25,.75),'Controller':(0,.12,.83),'Harness':(0,0,.68)},
{'DriveLeft':(-.41,0,0),'DriveRight':(.41,0,0),'Deck':(0,0,.39),'Power':(0,.39,.31),'IR':(0,-.25,.08),'Sonar':(0,-.18,.50),'IMU':(.55,.13,.62),'Controller':(0,0,.4),'Harness':(0,0,.39)},
{'DriveLeft':(-.16,0,0),'DriveRight':(.16,0,0),'Deck':(0,0,.16),'Power':(0,.09,.10),'IR':(0,-.12,.06),'Sonar':(0,-.19,.29),'IMU':(.15,.05,.16),'Controller':(0,0,.16),'Harness':(0,0,.16)},
{}
]
scene.render.resolution_x=1500;scene.render.resolution_y=1200;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=88
scene.use_nodes=True
nt=scene.node_tree;nt.nodes.clear();r=nt.nodes.new('CompositorNodeRLayers');bil=nt.nodes.new('CompositorNodeBilateralblur');bil.iterations=2;bil.sigma_color=.25;bil.sigma_space=1.8;o=nt.nodes.new('CompositorNodeComposite')
nt.links.new(r.outputs['Image'],bil.inputs['Image']);nt.links.new(r.outputs['Image'],bil.inputs['Determinator']);nt.links.new(bil.outputs['Image'],o.inputs['Image'])
# Save and export original meshes in assembled state, animation uses named part groups.
scene.camera=cam
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(base,'assets','kinetic-rover.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(base,'assets','rover.glb'),export_format='GLB',export_yup=True,export_lights=False,export_cameras=False,export_apply=True)
# Camera-space sample points let the non-WebGL renderer place a continuously rolling sphere precisely on the original rail.
bpy.context.view_layer.update()
pts=[]
for i in range(201):
 p=path(i/200)+Vector((0,0,.105));q=world_to_camera_view(scene,cam,p);r=world_to_camera_view(scene,cam,p+Vector((0,0,.125)))
 pts.append([round(q.x,6),round(1-q.y,6),round(abs(q.y-r.y)*2,6)])
with open(os.path.join(base,'assets','rover-path.json'),'w') as f:json.dump({'points':pts,'poses':poses,'camera':list(cam.location),'target':[0,0,.48]},f,separators=(',',':'))
for i,pose in enumerate(poses):
 for name,g in groups.items():g.location=pose.get(name,(0,0,0))
 for j in range(6):bpy.data.objects['Lever'+str(j)].rotation_euler.z=-.65 if j<i else 0
 scene.render.filepath=os.path.join(base,'assets','stage-%d.jpg'%i);bpy.ops.render.render(write_still=True)
