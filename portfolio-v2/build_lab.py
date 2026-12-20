"""Original Hassan's Lab environment. Run with Blender 4.x (background)."""
import bpy, math, os, random
from mathutils import Vector
from math import pi
random.seed(12)
out=os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for dat in bpy.data.meshes:
    if not dat.users: bpy.data.meshes.remove(dat)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=20
scene.cycles.use_denoising=False
scene.world.color=(.035,.043,.055)
scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1440;scene.render.resolution_y=900;scene.render.resolution_percentage=75
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=88
scene.render.film_transparent=False
scene.render.threads_mode='FIXED';scene.render.threads=8
# Materials (linear RGB), deliberately subdued with controlled accent lighting
def mat(name,col,metal=0,rough=.5,emit=None,strength=1,alpha=1):
    m=bpy.data.materials.new(name);m.diffuse_color=(*col,alpha);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    p.inputs['Alpha'].default_value=alpha
    if emit:
        p.inputs['Emission Color'].default_value=(*emit,1);p.inputs['Emission Strength'].default_value=strength
    return m
floor=mat('Graphite epoxy',(.061,.073,.08),.15,.38)
wall=mat('Charcoal wall',(.065,.075,.09),.12,.75)
panel=mat('Powder coated charcoal',(.028,.039,.052),.3,.42)
steel=mat('Brushed aluminium',(.25,.29,.32),.78,.32)
darksteel=mat('Black anodized aluminium',(.035,.046,.058),.65,.31)
rubber=mat('Rubber',(.018,.022,.025),.03,.88)
desk=mat('Dark laminate worktop',(.135,.14,.135),.1,.55)
wood=mat('Warm walnut',(.18,.083,.04),0,.47)
white=mat('Ceramic white',(.75,.79,.78),.05,.36)
black=mat('Matte black',(.014,.02,.026),.15,.5)
teal=mat('Teal edge light',(.06,.32,.43),.2,.28,(.10,.71,.95),3.2)
whiteLight=mat('Cool neutral task lighting',(.7,.83,.9),0,.36,(.78,.91,1),3.4)
warm=mat('Warm accent',(.75,.44,.14),.05,.31,(1,.55,.2),2.4)
green=mat('Green indicator',(.055,.35,.16),0,.4,(.12,1,.33),2.5)
red=mat('Red indicator',(.6,.045,.025),0,.4,(1,.045,.02),2.1)
blue=mat('Display glass blue',(.012,.08,.125),.25,.32,(.035,.21,.34),.7)
display=mat('Dark display',(.012,.025,.04),.3,.23,(.02,.08,.13),.45)
pcb=mat('PCB soldermask',(.025,.19,.13),.08,.55)
gold=mat('Gold contacts',(.58,.31,.07),.8,.31)
glass=mat('Dark tinted door glass',(.035,.07,.095),.62,.2)
glass2=mat('Smoked printer window',(.017,.032,.043),.65,.18)
sign=mat('Lettering',(.7,.82,.87),.17,.35,(.32,.49,.58),1.0)
yellow=mat('Safety yellow',(.55,.29,.025),.08,.65)
paper=mat('Paper ivory',(.69,.67,.60),0,.82)
# Common geometry shared by shape and material, keeping glTF lean.
meshes={}
def proto(shape,material,vertices=24):
    key=(shape,material.name,vertices)
    if key in meshes:return meshes[key]
    if shape=='cube':bpy.ops.mesh.primitive_cube_add(size=1)
    elif shape=='cyl':bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=.5,depth=1)
    elif shape=='sphere':bpy.ops.mesh.primitive_uv_sphere_add(segments=vertices,ring_count=12,radius=.5)
    elif shape=='torus':bpy.ops.mesh.primitive_torus_add(major_radius=.4,minor_radius=.1,major_segments=vertices,minor_segments=8)
    obj=bpy.context.object;mesh=obj.data;mesh.materials.append(material);mesh.use_fake_user=True;bpy.data.objects.remove(obj,do_unlink=True)
    meshes[key]=mesh;return mesh
def obj(name,shape,loc,dims,material,rot=(0,0,0),parent=None,vertices=24):
    o=bpy.data.objects.new(name,proto(shape,material,vertices));scene.collection.objects.link(o);o.location=loc;o.scale=dims;o.rotation_euler=rot
    if parent:o.parent=parent
    return o
def box(name,loc,dims,m=panel,rot=(0,0,0),parent=None):return obj(name,'cube',loc,dims,m,rot,parent)
def cyl(name,loc,dims,m=steel,rot=(0,0,0),parent=None):return obj(name,'cyl',loc,dims,m,rot,parent)
def sphere(name,loc,dims,m=steel,parent=None):return obj(name,'sphere',loc,dims,m,parent=parent)
def empty(name,loc=(0,0,0)):
    e=bpy.data.objects.new(name,None);scene.collection.objects.link(e);e.location=loc;return e
def rod(name,a,b,r,m=steel):
    a,b=Vector(a),Vector(b);v=b-a; o=cyl(name,(a+b)/2,(r*2,r*2,v.length),m);o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def line(name,a,b,width=.022,m=steel):return rod(name,a,b,width/2,m)
def text(name,body,loc,size,material=sign,rot=(pi/2,0,0),align='CENTER'):
    cu=bpy.data.curves.new(name,'FONT');cu.body=body;cu.size=size;cu.align_x=align;cu.align_y='CENTER';cu.extrude=.0008;cu.resolution_u=4
    o=bpy.data.objects.new(name,cu);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;cu.materials.append(material);return o
def area(name,loc,aim,color,power,size,shape='DISK',size_y=1):
    l=bpy.data.lights.new(name,'AREA');l.energy=power;l.color=color;l.shape=shape;l.size=size
    if shape=='RECTANGLE':l.size_y=size_y
    o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
# Floor and structural shell
box('Lab floor',(0,5,-.13),(12.2,10.4,.25),floor)
box('Hall floor',(0,-2.75,-.13),(12.2,5.5,.25),floor)
box('Back wall',(0,10.18,1.9),(12.2,.23,3.8),wall)
box('West wall',(-6.05,5,1.9),(.23,10.3,3.8),wall);box('East wall',(6.05,5,1.9),(.23,10.3,3.8),wall)
box('Hall left',(-6.05,-2.6,1.9),(.23,5.5,3.8),wall);box('Hall right',(6.05,-2.6,1.9),(.23,5.5,3.8),wall)
box('Ceiling',(0,2.4,3.82),(12.25,15.6,.15),panel)
for x in [-6,6]:
    box('skirting',(x,4.8,.07),(.09,10.1,.15),darksteel)
    for y in [1.1,3.5,5.9,8.3]:
        box('wall standing seams',(x*.983,y,1.9),(.045,.035,3.8),steel)
# Concrete floor score marks and yellow lane marks
for y in range(0,11,2):
    box('floor expansion joint',(0,y,.006),(12,.013,.008),darksteel)
for x in [-4,-2,0,2,4]:
    box('floor expansion joint',(x,4.8,.007),(.014,10,.009),darksteel)
for y in [2.3,3.05,3.8,4.55,5.3,6.05,6.8,7.55]:
    for x in [-2.42,2.42]:box('walkway marking',(x,y,.012),(.045,.32,.009),yellow)
# Entrance wall, surround, card scanner. Door panels move via named empties.
for x in [-4.0,4.0]:box('Hall front wall',(x,0,1.9),(4.05,.4,3.8),panel)
box('Door header',(0,0,3.35),(4,.42,.9),darksteel)
for x in [-2.05,2.05]:
    box('Door jamb',(x,-.035,1.52),(.15,.52,3.1),steel)
    box('Recessed jamb light',(x,-.304,1.5),(.026,.018,2.85),teal)
box('Door header lower light',(0,-.305,2.96),(3.9,.018,.035),teal)
box('Door threshold',(0,.01,.018),(4.1,.55,.036),steel)
# black wall sign mounted above door
box('Entrance sign backplate',(0,-.235,3.30),(3.3,.07,.43),black)
text('Entrance wordmark',"HASSAN'S LAB",(0,-.278,3.305),.28,sign)
text('Door caption','MECHATRONICS WORKSHOP',(0,-.28,3.04),.067,sign)
for side,name in [(-1,'DoorLeft'),(1,'DoorRight')]:
    e=empty(name,(side*1.0,0,0))
    box(name+' panel',(0,0,1.49),(1.97,.16,2.94),glass,parent=e)
    for z in [.08,2.9]:
        box(name+' edge',(0,-.095,z),(1.97,.055,.12),darksteel,parent=e)
    for dx in [-.91,.91]:
        box(name+' upright',(dx,-.095,1.49),(.09,.055,2.9),steel,parent=e)
    box(name+' center rail',(0,-.095,1.29),(1.96,.055,.08),darksteel,parent=e)
    box(name+' highlight',(-side*.78,-.13,1.5),(.032,.02,2.51),teal,parent=e)
    # Lower kick plate
    box(name+' kick plate',(0,-.098,.18),(1.77,.03,.18),darksteel,parent=e)
# Reader centered in recess, wall panel on right
box('Scanner back',(2.65,-.28,1.34),(.38,.12,.68),steel)
box('Scanner body',(2.65,-.365,1.34),(.32,.16,.61),black)
box('Scanner display',(2.65,-.455,1.52),(.23,.018,.15),blue)
box('Scanner pad',(2.65,-.456,1.27),(.215,.018,.20),darksteel)
box('ScannerLED',(2.65,-.471,1.38),(.20,.016,.023),red)
text('Scanner label','ACCESS',(2.65,-.476,1.54),.051,sign)
# hall walls / horizontal light strip
for x in [-5.84,5.84]:
    box('Corridor lower accent',(x,-2.6,.30),(.03,5.15,.02),teal)
for x in [-3.8,0,3.8]:
    box('Hall ceiling support',(x,-2.6,3.61),(.14,5.1,.20),darksteel)
    box('Hall ceiling light',(x,-2.55,3.48),(.055,4.8,.027),whiteLight)
    area('Hall ceiling light',(x,-2.6,3.43),(x,-1.7,0),(.64,.80,1.0),165,3.0,'RECTANGLE',.7)
area('Entrance key',(0,-2.5,3.2),(0,0,1.6),(.7,.85,1),200,3.0)
area('Door edge bounce',(3.5,-1.0,1.8),(2,0,1.5),(.12,.65,1),35,1)
# Ceiling ribs and lighting across the lab
for y in [1.7,4.2,6.7,9.15]:
    box('Roof cross member',(0,y,3.65),(12,.16,.2),darksteel)
    for x in [-4.5,0,4.5]:
        box('Pendant metal frame',(x,y,3.50),(2.4,.20,.10),darksteel)
        box('Pendant diffuser',(x,y,3.438),(2.26,.08,.026),whiteLight)
        area('Lab ceiling task',(x,y,3.4),(x,y,0),(.75,.88,1.0),175,2.0,'RECTANGLE',.55)
for x in [-5.8,5.8]:
    box('Ceiling accent rail',(x,5,3.47),(.045,9.7,.045),teal)
    area('Blue edge bounce',(x,5,3.38),(x,5,1.4),(.13,.66,1),55,4,'RECTANGLE',.6)
# Desk helpers. Front of each bench faces hallway; shelves and props.
def bench(name,x,y,w=3.3,d=.94,h=.91):
    box(name+' top',(x,y,h),(w,d,.10),desk)
    box(name+' front trim',(x,y-d/2-.01,h),(.98*w,.045,.08),steel)
    for dx in [-w/2+.17,w/2-.17]:
      for dy in [-d/2+.13,d/2-.13]:
        box(name+' leg',(x+dx,y+dy,h/2),(.09,.09,h),darksteel)
      box(name+' side beam',(x+dx,y,.22),(.06,d-.14,.07),steel)
    box(name+' rear beam',(x,y+d/2-.12,.25),(w-.25,.08,.08),darksteel)
    return h+.05
def drawer(x,y,w=.7,depth=.7):
    box('Tool cabinet case',(x,y,.45),(w,depth,.78),panel)
    for z in [.20,.39,.58,.74]:
        box('Drawer front',(x,y-depth/2-.015,z),(w-.06,.035,.13),darksteel)
        box('Drawer handle',(x,y-depth/2-.05,z+.014),(w*.38,.05,.035),steel)
    for dx in [-w*.32,w*.32]:
        cyl('Cabinet caster',(x+dx,y-.22,.065),(.13,.13,.09),rubber,(0,pi/2,0))
def monitor(x,y,z,scale=1):
    box('Monitor rear',(x,y,z+.39*scale),(1.14*scale,.10,.70*scale),black)
    box('Monitor panel',(x,y-.055,z+.39*scale),(1.07*scale,.012,.63*scale),display)
    box('Monitor stand',(x,y+.01,z+.06*scale),(.08*scale,.09,.40*scale),steel)
    box('Monitor base',(x,y,z),(.43*scale,.32,.035),darksteel)
    for i in range(5):
        box('Monitor status line',(x-.24*scale,y-.064,z+(.18+i*.085)*scale),(.33*scale,.012,.009*scale),teal if i%2 else green)
    for k in range(4):
        box('Monitor indicator',(x+.31*scale,y-.064,z+(.18+k*.10)*scale),(.19*scale,.012,.06*scale),blue)
def scope(x,y,z):
    box('Oscilloscope case',(x,y,z+.24),(.72,.38,.47),darksteel)
    box('Oscilloscope bezel',(x,y-.202,z+.245),(.67,.024,.41),steel)
    box('Oscilloscope screen',(x-.11,y-.22,z+.25),(.38,.014,.30),display)
    for gx in range(6):
        box('Scope graticule',(x-.28+gx*.067,y-.229,z+.25),(.003,.006,.28),blue)
    for gz in range(5):
        box('Scope graticule',(x-.11,y-.229,z+.13+gz*.06),(.37,.006,.003),blue)
    for a in range(19):
        a0=x-.28+a*.018;a1=x-.28+(a+1)*.018;zz0=z+.25+.071*math.sin(a*.55);zz1=z+.25+.071*math.sin((a+1)*.55)
        line('Scope waveform',(a0,y-.235,zz0),(a1,y-.235,zz1),.006,green)
    for zz in [.13,.23,.33]:
        for xx in [x+.13,x+.25]:cyl('Scope control',(xx,y-.237,z+zz),(.055,.055,.04),black,(pi/2,0,0))
    for xx in [x+.10,x+.19,x+.28]:cyl('BNC connector',(xx,y-.24,z+.075),(.047,.047,.036),gold,(pi/2,0,0))
def board(x,y,z,s=.82):
    box('PCB substrate',(x,y,z),(s,s*.72,.026),pcb)
    box('MCU package',(x,y,z+.048),(.21,.21,.055),black)
    for d in [-1,1]:
      for i in range(8):
        box('SMD pads',(x+d*.130,y-.092+i*.026,z+.023),(.059,.012,.013),gold)
        box('SMD pads',(x-.092+i*.026,y+d*.130,z+.023),(.012,.059,.013),gold)
    for i in range(6):
        xx=x-.29+i*.10
        box('Gold header',(xx,y+s*.30,z+.040),(.025,.055,.043),gold)
    box('USB connector',(x+s*.39,y,z+.048),(.105,.16,.06),steel)
    for i in range(6):
        box('Chip resistor',(x-.20+i*.068,y-.20,z+.036),(.034,.034,.021),black)
    for i in range(4):
        yy=y-.20+i*.13
        rod('PCB trace',(x-.31,yy,z+.017),(x-.16,yy,z+.017),.006,gold)
def printer(x,y,z):
    w=.68;h=.77;d=.67
    box('Printer black enclosure',(x,y,z+h/2),(w,d,h),black)
    box('Printer front window',(x,y-d/2-.012,z+h*.51),(w*.82,.024,h*.78),glass2)
    for dx in [-w*.46,w*.46]:box('Printer upright',(x+dx,y-d/2-.035,z+h/2),(.048,.052,h),steel)
    for zz in [z+.055,z+h-.055]:box('Printer edge',(x,y-d/2-.038,zz),(w,.056,.08),darksteel)
    box('Printer internal build plate hint',(x,y-d/2-.04,z+.23),(w*.64,.016,.014),steel)
    box('Printer top panel',(x,y,z+h+.02),(w,.67,.035),darksteel)
    box('Printer tiny control screen',(x+w*.29,y-d/2-.042,z+h-.105),(.14,.025,.07),blue)
    # Filament reel on top
    cyl('Filament spool',(x,y,z+h+.18),(.28,.28,.12),darksteel,(0,pi/2,0))
    cyl('Filament rim',(x-.08,y,z+h+.18),(.31,.31,.025),steel,(0,pi/2,0))
    cyl('Filament rim',(x+.08,y,z+h+.18),(.31,.31,.025),steel,(0,pi/2,0))
    cyl('Filament hole',(x+.10,y,z+h+.18),(.105,.105,.025),black,(0,pi/2,0))
# benches arranged facing central aisle
z=bench('Electronics bench',-4.12,3.30,3.15,1.08);drawer(-5.10,3.35)
monitor(-4.88,3.59,z,.75);scope(-3.95,3.45,z);board(-3.31,3.12,z+.02)
box('Solder mat',(-4.22,3.04,z+.008),(.50,.36,.018),pcb)
cyl('Solder station holder',(-4.22,3.62,z+.10),(.14,.14,.18),darksteel)
rod('Soldering iron',(-4.22,3.62,z+.12),(-4.07,3.49,z+.30),.026,rubber)
area('Electronics task light',(-4.25,3.2,2.18),(-4.1,3.3,z),(.68,.88,1),75,1.7,'RECTANGLE',.3)
# Suspended shelf over electronics and fabrication area
for x in [-5.4,-2.8]:
    box('Shelf upright',(x,3.76,1.47),(.055,.055,1.13),steel)
box('Electronics shelf',(-4.1,3.65,1.76),(2.9,.40,.06),darksteel)
box('Shelf task strip',(-4.1,3.49,1.72),(2.8,.035,.025),whiteLight)
for i in range(5):
    w=.45
    box('Small parts organizer',(-5.16+i*.5,3.62,1.92),(w,.29,.28),panel)
    for zc in [1.86,1.98]:
        box('Organizer drawer',(-5.16+i*.5,3.462,zc),(.40,.018,.075),steel)
        box('Drawer pull',(-5.16+i*.5,3.447,zc),(.10,.025,.016),black)
z=bench('Fabrication bench',-4.18,6.55,3.20,1.10);drawer(-5.1,6.58)
printer(-4.86,6.62,z);printer(-3.97,6.62,z)
for xx in [-3.3,-3.14,-2.98]:
    cyl('Extra filament reel',(xx,6.74,z+.15),(.27,.27,.10),darksteel,(0,pi/2,0))
    cyl('Reel hub',(xx+.054,6.74,z+.15),(.10,.10,.02),steel,(0,pi/2,0))
# research optics bench with actual type of LED panel and sensor boxes
z=bench('Research bench',4.12,3.30,3.15,1.08);drawer(5.10,3.35)
box('Shielded optical source housing',(4.27,3.63,z+.52),(1.72,.24,1.0),black)
box('LED light panel',(4.27,3.485,z+.52),(1.61,.024,.89),whiteLight)
box('LED diffuser frame',(4.27,3.47,z+.51),(1.67,.018,.028),steel)
box('Small fixture under test',(5.35,3.60,z+.43),(.61,.22,.71),darksteel)
box('Fixture face',(5.35,3.477,z+.42),(.53,.025,.62),whiteLight)
box('Black optical tunnel test enclosure',(4.82,3.04,z+.14),(1.22,.50,.26),black)
box('Reflectance sensor',(4.38,2.92,z+.32),(.10,.08,.06),pcb)
board(3.00,3.06,z+.013,.40)
area('LED source actual light',(4.2,3.4,z+.57),(4.18,2.2,z+.3),(.78,.9,1),95,1.3,'RECTANGLE',.7)
# Central rover area: maze on low table, rover four wheels, sensor turret
z=bench('Rover track',0,5.65,3.65,2.45,.60)
box('Maze floor',(0,5.65,z+.01),(3.5,2.30,.032),rubber)
# White walls and course grid, not actual competition geometry
for x in [-1.6,1.6]:box('Maze challenge outer wall',(x,5.65,z+.17),(.075,2.19,.30),steel)
box('Maze outer wall',(0,6.72,z+.17),(3.22,.075,.30),steel)
for x,y,w,d in [(-.85,5.21,.08,1.45),(.18,6.15,.08,1.10),(.94,5.18,.08,1.20),(-.32,5.19,.94,.08),(.55,6.25,.78,.08)]:
    box('Maze partition',(x,y,z+.17),(w,d,.30),steel)
box('Tape approach',(0,4.37,z+.028),(.06,.31,.006),white)
# Rover positioned on approach; front toward hallway
rx,ry,rz=-.05,4.85,z+.10
box('Rover chassis',(rx,ry,rz+.12),(.57,.74,.075),darksteel)
box('Rover upper deck',(rx,ry,rz+.26),(.49,.54,.035),steel)
for xx in [rx-.32,rx+.32]:
    for yy in [ry-.22,ry+.22]:
        cyl('Rover tyre',(xx,yy,rz+.09),(.27,.27,.10),rubber,(0,pi/2,0))
        cyl('Rover wheel hub',(xx+(.058 if xx>rx else -.058),yy,rz+.09),(.14,.14,.018),yellow,(0,pi/2,0))
for xx in [rx-.19,rx+.19]:
    for yy in [ry-.22,ry+.22]:cyl('Rover PCB standoff',(xx,yy,rz+.195),(.035,.035,.12),steel)
board(rx,ry,rz+.287,.36)
box('Ultrasonic servo housing',(rx,ry-.27,rz+.31),(.18,.14,.10),blue)
box('Ultrasonic board',(rx,ry-.35,rz+.415),(.24,.025,.13),pcb)
for xx in [rx-.067,rx+.067]:
    cyl('Ultrasonic transducer',(xx,ry-.377,rz+.415),(.10,.10,.052),steel,(pi/2,0,0))
    cyl('Ultrasonic center',(xx,ry-.408,rz+.415),(.073,.073,.012),black,(pi/2,0,0))
# Back robotics bench: research hand stand with robotic fingers and joint pivots.
z=bench('Robotics bench',0,8.72,4.20,1.1);drawer(-1.56,8.73);drawer(1.56,8.73)
base=(.0,8.68,z+.09)
cyl('Research hand fixture base',base,(.65,.65,.12),darksteel)
cyl('Joint hub',(.0,8.68,z+.26),(.25,.25,.30),steel)
box('Research hand palm',(.0,8.66,z+.54),(.47,.25,.39),darksteel)
for i in range(4):
    xx=-.18+i*.12;top=z+.73;length=[.25,.34,.33,.27][i]
    a=(xx,8.65,top); b=(xx,8.61,top+length);c=(xx-.008,8.51,top+length+.17);d=(xx-.013,8.39,top+length+.22)
    for n,p,q in [('proximal',a,b),('middle',b,c),('distal',c,d)]:
        rod('Finger '+n,p,q,.036,steel)
        sphere('Finger joint',p,(.085,.085,.085),darksteel)
    sphere('Finger tip',d,(.08,.08,.08),white)
for p,q in [((-.23,8.65,z+.44),(-.42,8.5,z+.60)),((-.42,8.5,z+.60),(-.47,8.42,z+.80))]:rod('Thumb link',p,q,.044,steel);sphere('Thumb pivot',p,(.095,.095,.095),darksteel)
monitor(1.20,8.90,z,.75)
# mounted perforated pegboard with tools, robotic design drawings as subtle structure
box('Back wall pegboard',(0,9.95,1.85),(5.0,.085,1.33),darksteel)
for i in range(13):
    for j in range(5):
        cyl('Pegboard port',(-2.3+i*.38,9.90,1.35+j*.24),(.026,.026,.012),steel,(pi/2,0,0),vertices=12) if False else None
for i in range(7):
    x=-2.12+i*.24;rod('Hung Allen key',(x,9.86,2.15),(x,9.86,1.62),.012,steel)
    rod('Allen key elbow',(x,9.86,1.62),(x+.09,9.86,1.62),.012,steel)
for x in [.9,1.4,1.9]:
    box('Drawing sheet',(x,9.89,1.94),(.40,.012,.54),paper)
    for h in range(4):
        box('Drawing line',(x,9.879,1.78+h*.10),(.29,.005,.012),steel)
box('Pegboard overhead light',(0,9.80,2.63),(4.9,.10,.055),whiteLight)
area('Robotics key',(0,8.5,2.75),(0,8.68,1.3),(.66,.84,1),80,3.2,'RECTANGLE',.4)
# Right rear personal, leadership display and terminal
z=bench('Portfolio terminal',4.20,7.75,3.15,1.0)
monitor(4.03,7.94,z,.90);box('Keyboard',(4.02,7.44,z+.035),(.76,.31,.035),black)
for ix in range(10):
    for iy in range(3):
        box('Keyboard key',(3.69+ix*.073,7.35+iy*.075,z+.061),(.052,.05,.012),darksteel)
box('Mouse',(4.63,7.42,z+.035),(.14,.23,.055),black)
for i,col in enumerate([blue,wood,steel,pcb]):
    box('Notebook spine',(5.10+i*.105,7.985,z+.17),(.082,.35,.34),col)
# Wall display cases north east and north west, spaced like gallery (no fictional award captions)
for x in [3.55,4.55,5.55,-3.55,-4.55,-5.55]:
    box('Display frame',(x,9.97,2.12),(.80,.11,.68),steel)
    box('Mounted display print',(x,9.895,2.12),(.70,.026,.57),paper if x>0 else display)
    if x>0:
        for i in range(4):box('Display document line',(x,9.877,1.97+i*.08),(.46,.008,.014),steel)
        cyl('Document seal',(x+.20,9.876,1.90),(.07,.07,.012),gold,(pi/2,0,0))
    else:
        for i in range(3):box('Display creative line',(x,9.877,1.98+i*.10),(.45,.008,.035),teal)
# Shelves near back wall left: automotive mechanical interests, gear and tool box
z=bench('Personal workbench',-4.15,8.86,3.10,.85)
box('Tool case',(-5.05,8.92,z+.14),(.64,.50,.26),darksteel)
box('Tool case latch',(-5.05,8.65,z+.14),(.10,.05,.10),steel)
for x in [-4.25,-3.75]:
    cyl('Mechanical rotor',(x,8.86,z+.11),(.45,.45,.085),steel)
    cyl('Rotor hub',(x,8.86,z+.18),(.19,.19,.085),darksteel)
    for i in range(10):
        th=i*2*pi/10; box('Rotor vent',(x+math.cos(th)*.16,8.86+math.sin(th)*.16,z+.159),(.03,.04,.012),black)
# Gallery signage on rear wall. Minimal labels, authentic.
text('Robotics area label','ROBOTICS',(0,9.86,3.04),.16,sign)
text('Leadership area label','LEADERSHIP',(4.6,9.86,2.67),.12,sign)
text('Personal area label','WORKSHOP',(-4.6,9.86,2.67),.12,sign)
# Wall rails and right/left accent task strips
for x in [-5.88,5.88]:
    box('wall mounted wire channel',(x,5,1.22),(.06,9.6,.09),darksteel)
    for y in [2.2,5.1,7.8]:
        box('wall outlet plate',(x,y,1.35),(.04,.24,.15),steel)
        for yy in [y-.06,y+.06]:box('outlet insert',(x*.997,yy,1.35),(.024,.085,.080),black)
# small stool models around lab
for x,y in [(-4.2,2.35),(4.2,2.35),(-4.2,5.65),(4.1,6.75),(0,7.65)]:
    cyl('Lab stool seat',(x,y,.56),(.42,.42,.075),rubber)
    cyl('Stool post',(x,y,.29),(.07,.07,.48),steel)
    for i in range(4):
        th=i*pi/2;rod('Stool foot',(x,y,.07),(x+math.cos(th)*.24,y+math.sin(th)*.24,.06),.022,darksteel)
# Render camera setup; preserve scene geometry and export originals.
def camera(name,loc,target,lens=23):
    cu=bpy.data.cameras.new(name);cu.lens=lens;cu.clip_start=.08;cu.clip_end=100
    o=bpy.data.objects.new(name,cu);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
entrance= camera('Entrance Camera',(0,-4.65,1.68),(0,0,1.80),25)
inside= camera('Lab Camera',(0,1.0,1.85),(0,6.4,1.55),21)
overview=camera('Overview Camera',(0,1.4,2.45),(0,7.1,1.45),19)
scene.camera=entrance
# Export closed-door Blender-native model.
# Three.js will provide custom interactive lighting for area lights that glTF cannot preserve.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'hassans-lab.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(out,'lab.glb'),export_format='GLB',export_yup=True,export_lights=False,export_cameras=False,export_apply=False)
# Separate cinematic render frames for fallback and preview. These are authored Blender renders.
def render(cam,path):
    scene.camera=cam;scene.render.filepath=os.path.join(out,path);bpy.ops.render.render(write_still=True)
render(entrance,'entrance.jpg')
bpy.data.objects['DoorLeft'].location.x=-3.02;bpy.data.objects['DoorRight'].location.x=3.02
render(inside,'lab-interior.jpg')
