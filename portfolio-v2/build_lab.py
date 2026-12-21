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
scene.cycles.samples=48
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.055
scene.cycles.max_bounces=6
scene.cycles.diffuse_bounces=3
scene.cycles.glossy_bounces=4
scene.cycles.use_denoising=False
scene.world.color=(.013,.014,.019)
scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1440;scene.render.resolution_y=900;scene.render.resolution_percentage=70
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=84
scene.render.film_transparent=False
scene.render.threads_mode='FIXED';scene.render.threads=8
# Materials (linear RGB), deliberately subdued with controlled accent lighting
def mat(name,col,metal=0,rough=.5,emit=None,strength=1,alpha=1):
    m=bpy.data.materials.new(name);m.diffuse_color=(*col,alpha);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    p.inputs['Alpha'].default_value=alpha
    if alpha<1: m.surface_render_method='DITHERED'
    if emit:
        p.inputs['Emission Color'].default_value=(*emit,1);p.inputs['Emission Strength'].default_value=strength
    return m
floor=mat('Graphite epoxy',(.022,.025,.031),.37,.30)
wall=mat('Charcoal wall',(.021,.025,.034),.15,.56)
panel=mat('Powder coated charcoal',(.014,.019,.029),.45,.34)
steel=mat('Brushed aluminium',(.19,.21,.24),.72,.26)
darksteel=mat('Black anodized aluminium',(.018,.022,.032),.68,.25)
rubber=mat('Rubber',(.018,.022,.025),.03,.88)
desk=mat('Dark laminate worktop',(.035,.042,.050),.31,.32)
wood=mat('Warm walnut',(.18,.083,.04),0,.47)
white=mat('Ceramic white',(.75,.79,.78),.05,.36)
black=mat('Matte black',(.014,.02,.026),.15,.5)
teal=mat('Teal edge light',(.018,.14,.38),.25,.22,(.09,.31,1.0),5.8)
whiteLight=mat('Cool neutral task lighting',(.48,.55,.67),0,.30,(.72,.83,1),3.35)
warm=mat('Warm accent',(.55,.29,.09),.05,.31,(1,.52,.19),3.1)
green=mat('Green indicator',(.055,.35,.16),0,.4,(.12,1,.33),2.5)
red=mat('Red indicator',(.6,.045,.025),0,.4,(1,.045,.02),2.1)
blue=mat('Display glass blue',(.012,.08,.125),.25,.32,(.035,.21,.34),.7)
display=mat('Dark display',(.012,.025,.04),.3,.23,(.02,.08,.13),.45)
pcb=mat('PCB soldermask',(.025,.19,.13),.08,.55)
gold=mat('Gold contacts',(.58,.31,.07),.8,.31)
glass=mat('Dark tinted door glass',(.027,.038,.057),.65,.20)
glass2=mat('Smoked printer window',(.025,.045,.065),.1,.16,alpha=.065)
sign=mat('Lettering',(.7,.82,.87),.17,.35,(.32,.49,.58),1.0)
yellow=mat('Safety yellow',(.55,.29,.025),.08,.65)
paper=mat('Paper ivory',(.69,.67,.60),0,.82)
violet=mat('Indigo ambient light',(.09,.025,.35),.12,.30,(.21,.06,1),4.6)
ice=mat('Soft ice white',(.53,.70,.88),.05,.25,(.48,.76,1),5.5)
matte=mat('Satin graphite trim',(.035,.039,.046),.42,.30)
amber=mat('Warm bronze trim',(.29,.17,.075),.7,.32)
acrylic=mat('Glossy acrylic chassis',(.025,.03,.038),.22,.19)
darkglass=mat('Portal smoked architectural glass',(.025,.036,.047),.12,.12,alpha=.19)
crimson=mat('Crimson ambient channel',(.32,.008,.015),.30,.24,(1,.022,.036),4.3)
redsoft=mat('Deep red indirect channel',(.22,.008,.018),.14,.31,(1,.043,.055),2.7)
foil=mat('Lithium pack metallic film',(.28,.3,.32),.48,.25)
wire_red=mat('Red silicone insulation',(.36,.018,.026),.03,.49)
wire_yellow=mat('Amber wire insulation',(.8,.45,.055),.05,.5)
wire_orange=mat('Orange wire insulation',(.7,.18,.03),.05,.5)
# Fine variations in the rendered material roughness; GLB uses the corresponding PBR defaults.
for material,scale,strength in [(floor,110,.10),(wall,90,.075),(desk,75,.065),(panel,130,.055),(rubber,130,.095)]:
    nt=material.node_tree;bs=nt.nodes.get('Principled BSDF')
    noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=2
    coord=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(coord.outputs['Object'],noise.inputs['Vector'])
    bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.018
    nt.links.new(noise.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])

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
def fillet(name,loc,dims,m=panel,r=.02,rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(m)
    bevel=o.modifiers.new('Machined radii','BEVEL');bevel.width=min(r,min(dims)*.42);bevel.segments=3
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=n.name)
    o.location=loc;o.rotation_euler=rot
    if parent:o.parent=parent
    return o
def tube(name,points,r,material):
    data=bpy.data.curves.new(name,'CURVE');data.dimensions='3D';data.resolution_u=8;data.bevel_depth=r;data.bevel_resolution=2
    spl=data.splines.new('BEZIER');spl.bezier_points.add(len(points)-1)
    for p,loc in zip(spl.bezier_points,points): p.co=loc;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);data.materials.append(material)
    return o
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
# Premium architectural surfaces, split lighting rails, inset doorway.
# Narrow panel joints, soft reflections, no fluorescent warehouse-style strips.
for y in range(0,11,2):
    box('Floor panel seam',(0,y,.004),(12,.009,.008),darksteel)
for x in [-4,-2,0,2,4]:
    box('Floor panel seam',(x,4.8,.005),(.009,10,.006),darksteel)
# Inlaid light on both aisle sides, broken up with understated metal grilles
for x in [-2.28,2.28]:
    box('Recessed floor track',(x,5.16,.018),(.15,9.60,.035),matte)
    box('Inlaid floor slim light',(x,5.16,.039),(.018,9.50,.010),teal)
    for y in [1,2.15,3.3,4.45,5.6,6.75,7.9,9.05]:
        box('Track separator',(x,y,.039),(.13,.025,.014),darksteel)
# Recessed asymmetric glass portal. Soft crimson light traces the recess rather
# than creating a bright square metallic door.
for x in [-4,4]:
    box('Hall front wall',(x,0,1.90),(4.05,.40,3.8),panel)
    for i in range(4):
        xx=x+(i-1.5)*.92
        fillet('Graphite acoustic entrance panel',(xx,-.237,1.93),(.89,.12,3.55),wall,.012)
    box('Entrance red waist reveal',(x,-.32,1.08),(3.80,.020,.014),redsoft)
    box('Entrance low crimson reflection',(x,-.282,.12),(3.9,.020,.016),crimson)
# Framing is restrained, dark and deep; diagonal upper corner details.
fillet('Portal upper recess',(0,.03,3.40),(4.16,.70,.79),panel,.07)
for side in [-1,1]:
    x=side*2.075
    fillet('Recessed matte portal leg',(x,-.13,1.52),(.26,.64,3.04),panel,.055)
    box('Inset crimson leg',(x,-.448,1.34),(.028,.017,2.46),crimson)
    rod('Portal chamfer luminous seam',(x,-.451,2.56),(side*1.75,-.451,2.90),.016,crimson)
    box('Portal side recessed seal',(side*1.98,-.062,1.50),(.046,.32,2.97),black)
    area('Red portal grazing wash',(x,-.51,1.44),(side*1.83,.06,1.44),(1,.025,.042),30,2.6,'RECTANGLE',.085)
box('Portal overhead red seam',(0,-.45,2.90),(3.51,.019,.027),crimson)
box('Portal canopy reflection',(0,-.08,3.035),(3.87,.08,.019),ice)
fillet('Threshold matte sill',(0,-.02,.020),(4.08,.60,.04),matte,.008)
box('Threshold red wayfinding line',(0,-.37,.041),(3.85,.025,.014),redsoft)
# The lab is visible through the smoked floor-to-ceiling glass panels.
text('Entrance wordmark','H I',(0,-.36,3.42),.145,sign)
for side,name in [(-1,'DoorLeft'),(1,'DoorRight')]:
    e=empty(name,(side*1.0,0,0))
    fillet(name+' transparent architectural panel',(0,0,1.50),(1.95,.036,2.94),darkglass,.010,parent=e)
    for dx in [-.962,.962]:
        fillet(name+' slim black glass edge',(dx,-.012,1.50),(.039,.067,2.98),matte,.006,parent=e)
    for zz in [.055,2.948]:
        fillet(name+' glass end extrusion',(0,-.011,zz),(1.97,.065,.041),matte,.006,parent=e)
    # Thin frosted strip across the door, not a chunky handle or opaque panel.
    box(name+' center etched detail',(0,-.035,1.18),(1.88,.009,.016),sign,parent=e)
    box(name+' center red edge',(-side*.961,-.053,1.50),(.011,.010,2.83),redsoft,parent=e)
    for yy in [-.67,.67]:
        fillet(name+' lower glass bracket',(yy,-.017,.13),(.10,.055,.14),darksteel,.008,parent=e)
# Access reader in softly lit metal casing
fillet('Scanner back',(2.68,-.30,1.42),(.43,.14,.76),matte,.045)
fillet('Scanner body',(2.68,-.405,1.42),(.35,.12,.67),black,.04)
fillet('Scanner display',(2.68,-.478,1.59),(.28,.014,.19),display,.015)
fillet('Scanner pad',(2.68,-.48,1.31),(.255,.016,.20),darksteel,.018)
box('ScannerLED',(2.68,-.497,1.45),(.22,.014,.019),crimson)
text('Scanner label','ACCESS',(2.68,-.495,1.59),.048,sign)
# Finished rear corridor wall completes the 360-degree environment.
box('Rear corridor end wall',(0,-5.64,1.91),(12.20,.24,3.8),panel)
for x in [-4.9,-3.25,-1.6,0,1.6,3.25,4.9]:
    fillet('Rear corridor finished panel',(x,-5.48,1.91),(1.48,.10,3.49),matte,.018)
box('Rear corridor continuous blue reveal',(0,-5.405,1.12),(11.5,.025,.02),teal)
box('Rear corridor lower indigo light',(0,-5.405,.24),(11.5,.025,.021),violet)
for x in [-3.6,3.6]:
    box('Rear corridor vertical edge',(x,-5.395,1.9),(.022,.022,2.95),teal)
    area('Rear corridor halo',(x,-5.2,2.1),(x,-5.5,1.8),(.15,.28,1),19,2.5,'RECTANGLE',.06)
# Corridor has full height reveal panels and recessed trim.
for x in [-5.82,5.82]:
    box('Corridor lower accent',(x,-2.6,.24),(.024,5.15,.018),redsoft)
    box('Corridor waist ambient rail',(x,-2.6,1.12),(.025,5.15,.022),crimson)
    for y in [-.9,-2.4,-3.9]:
        box('Hall fluted seam',(x,y,1.89),(.04,.048,3.55),darksteel)
for x in [-3.4,3.4]:
    box('Floating ceiling cove',(x,-2.6,3.61),(1.7,5.1,.18),matte)
    box('Cove edge lighting',(x-1 if x>0 else x+1,-2.6,3.53),(.030,4.9,.027),teal)
    area('Hall indirect ceiling light',(x,-2.7,3.43),(x,-1.3,1),(.78,.055,.085),62,3,'RECTANGLE',.48)
area('Portal overhead reflected glow',(0,-1.1,3.0),(0,0,1.45),(.64,.19,.24),55,3.7,'RECTANGLE',.23)
area('Hall warm grazing key',(0,-2.7,3.37),(0,-.1,1.6),(1,.73,.48),75,2.6,'RECTANGLE',.40)
area('Entrance dark side bounce',(3.6,-1.1,1.3),(2.6,0,1.4),(1,.025,.055),26,2.2,'RECTANGLE',.20)
for x in [-2.12,2.12]:
    area('Portal edge warm red spill',(x,-.55,1.53),(x*.84,-.19,1.53),(1,.026,.049),15,2.9,'RECTANGLE',.09)
# Ambient interior cove lighting: blue/purple at wall waists and base, neutral task spots.
for x in [-5.86,5.86]:
    box('Wall span inset graphite panel',(x,5,1.95),(.12,9.65,3.26),matte)
    box('Wall waist black reveal',(x*.985,5,1.13),(.06,9.6,.09),black)
    box('Wall waist blue ambient strip',(x*.980,5,1.145),(.022,9.57,.025),teal)
    box('Wall low crimson accent',(x*.985,5,.25),(.024,9.55,.025),redsoft)
    box('Ceiling cove strip',(x*.963,5,3.45),(.027,9.40,.03),teal)
    for y in [2.9,5.3,7.7]:
        area('Wall low crimson bounce',(x*.95,y,.36),(x*.65,y,.22),(1,.032,.045),20,2.1,'RECTANGLE',.08)
        area('Upper wall ambient bounce',(x*.91,y,3.39),(x*.985,y,2.7),(.27,.11,1),45,2.2,'RECTANGLE',.16)
    for y in [1.4,3.9,6.4,8.9]:box('Precision wall seam',(x*.98,y,2.13),(.035,.025,2.42),black)
# Ceiling panels with slots and separate ambient outlines, lowered central floating canopy
for y in [1.5,4.0,6.5,9.0]:
    for x in [-4.25,4.25]:
        fillet('Floating task canopy',(x,y,3.56),(2.65,1.45,.16),panel,.035)
        box('Canopy interior key',(x,y,3.462),(2.27,.085,.022),whiteLight)
        box('Canopy outer edge',(x,y-.70,3.47),(2.64,.025,.027),teal)
        area('Recessed task light',(x,y,3.43),(x,y,.9),(.82,.87,1),65,2.2,'RECTANGLE',.26)
for x in [-1.77,1.77]:
    fillet('Ceiling floating chassis',(x,5.0,3.63),(.33,9.27,.19),matte,.04)
    box('Ceiling indirect continuous rail',(x,5,3.52),(.035,9.05,.024),violet)
for y in [2.0,5.05,8.1]:
    fillet('Central ceiling panel',(0,y,3.55),(2.92,2.33,.15),panel,.055)
    for x in [-1.36,1.36]:box('Central ceiling reveal',(x,y,3.453),(.024,2.18,.021),teal)
    area('Central diffuse key',(0,y,3.48),(0,y,1.2),(.68,.77,1),72,1.8,'RECTANGLE',.62)
# Rear wall with floating fluted graphite architectural panel and ambient skirt
box('Rear dark graphite cladding',(0,9.99,1.9),(11.82,.105,3.64),matte)
for i in range(32):
    x=-2.8+i*.18
    fillet('Rear fluted slat',(x,9.86,2.27),(.088,.12,2.35),darksteel,.012)
box('Rear horizontal crimson rail',(0,9.82,.73),(11.65,.024,.023),redsoft)
box('Rear top wash',(0,9.70,3.45),(11.34,.024,.025),violet)
for x in [-3.8,0,3.8]:
    area('Rear wall blue-purple wash',(x,9.45,3.36),(x,9.98,2.0),(.22,.12,1),63,2.55,'RECTANGLE',.16)
# Desk helpers. Front of each bench faces hallway; shelves and props.
def bench(name,x,y,w=3.3,d=.94,h=.91):
    fillet(name+' top',(x,y,h),(w,d,.10),desk,.024)
    fillet(name+' front trim',(x,y-d/2-.011,h),(.98*w,.042,.065),matte,.012)
    box(name+' accent light',(x,y-d/2-.032,h-.025),(.94*w,.014,.014),teal)
    for dx in [-w/2+.17,w/2-.17]:
      for dy in [-d/2+.13,d/2-.13]:
        fillet(name+' leg',(x+dx,y+dy,h/2),(.12,.12,h),darksteel,.016)
      box(name+' side beam',(x+dx,y,.22),(.06,d-.14,.07),steel)
    box(name+' rear beam',(x,y+d/2-.12,.25),(w-.25,.08,.08),darksteel)
    return h+.05
def drawer(x,y,w=.7,depth=.7):
    fillet('Tool cabinet case',(x,y,.45),(w,depth,.78),panel,.025)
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
    # Detailed P1S-style enclosed CoreXY printer; individual chassis elements, rails and build surface.
    w=.76;h=.87;d=.72
    fillet('Printer base chassis',(x,y,z+.075),(w,d,.15),matte,.028)
    fillet('Printer rear skin',(x,y+d/2-.037,z+h*.53),(w,.072,h*.88),panel,.02)
    for dx in [-w/2+.049,w/2-.049]:
        fillet('Printer side shell',(x+dx,y,z+h*.53),(.095,d-.034,h*.87),panel,.025)
        fillet('Printer front pillar',(x+dx,y-d/2-.009,z+h*.51),(.065,.085,h*.89),matte,.012)
        for yy in [y-.22,y+.22]:
            rod('Printer Z guide',(x+dx*.89,yy,z+.16),(x+dx*.89,yy,z+h-.12),.009,steel)
    fillet('Printer top cover',(x,y,z+h-.014),(w,d,.11),darksteel,.027)
    fillet('Printer front header',(x,y-d/2-.018,z+h-.09),(w,.070,.147),matte,.017)
    fillet('Printer lower front frame',(x,y-d/2-.014,z+.13),(w,.074,.105),matte,.015)
    # Actual transparent door and concealed perimeter gasket; interior looks through tinted glass.
    fillet('Printer smoked glass door',(x,y-d/2-.062,z+h*.49),(w*.82,.020,h*.69),glass2,.021)
    fillet('Printer door handle',(x+w*.33,y-d/2-.103,z+h*.50),(.040,.056,.23),darksteel,.014)
    for zz in [z+.25,z+.62]:fillet('Printer exposed hinge',(x-w*.41,y-d/2-.070,zz),(.045,.055,.077),steel,.009)
    fillet('Printer print surface',(x,y,z+.245),(w*.69,d*.66,.039),darksteel,.015)
    box('Printer PEI print sheet',(x,y,z+.269),(w*.64,d*.61,.009),amber)
    # Small underway part and mechanical guide system
    cyl('Printed demonstration part',(x+.04,y-.03,z+.322),(.20,.20,.098),white)
    cyl('Printed part top',(x+.04,y-.03,z+.385),(.148,.148,.028),white)
    for yy in [y-.17,y+.17]:
        rod('CoreXY polished rod',(x-.28,yy,z+.64),(x+.28,yy,z+.64),.014,steel)
    rod('Printer Y carriage rail',(x-.04,y-.28,z+.62),(x-.04,y+.28,z+.62),.014,steel)
    fillet('Printer toolhead housing',(x-.04,y-.02,z+.59),(.135,.118,.145),black,.015)
    fillet('Printer toolhead front face',(x-.04,y-.084,z+.59),(.103,.02,.109),matte,.009)
    cyl('Printer nozzle',(x-.04,y-.02,z+.503),(.034,.034,.035),gold)
    for i in range(6):box('Printer toolhead fan slot',(x-.04,y-.097,z+.555+i*.012),(.06,.005,.004),steel)
    box('Printer interior LED bar',(x,y+.21,z+.76),(w*.68,.028,.016),whiteLight)
    area('Printer enclosure internal worklight',(x,y+.10,z+.72),(x,y,z+.25),(.78,.88,1),13,.42,'RECTANGLE',.14)
    fillet('Printer LCD bezel',(x+w*.26,y-d/2-.064,z+h-.069),(.225,.039,.105),black,.012)
    box('Printer LCD active area',(x+w*.23,y-d/2-.088,z+h-.069),(.135,.005,.061),display)
    for i in range(3):box('Printer UI line',(x+w*.23,y-d/2-.092,z+h-.085+i*.016),(.100,.003,.005),ice)
    for xx in [x+w*.36,x+w*.42]:cyl('Printer tactile controls',(xx,y-d/2-.095,z+h-.065),(.028,.028,.014),darksteel,(pi/2,0,0))
    # Filament spool on a rear/upper wall-mounted carrier, wound filament and visible reel perforations.
    spz=z+h+.18;spy=y+.10
    rod('Filament spindle',(x-.14,spy,spz),(x+.14,spy,spz),.024,steel)
    cyl('Wound filament',(x,spy,spz),(.31,.31,.148),black,(0,pi/2,0))
    for dx in [-.09,.09]:
        cyl('Spool disk',(x+dx,spy,spz),(.355,.355,.020),matte,(0,pi/2,0))
        cyl('Spool hub ring',(x+dx*1.17,spy,spz),(.12,.12,.026),steel,(0,pi/2,0))
        for i in range(8):
            a=2*pi*i/8
            cyl('Reel lightening holes',(x+dx*1.14,spy+math.cos(a)*.12,spz+math.sin(a)*.12),(.048,.048,.004),black,(0,pi/2,0))
    rod('Spool bracket',(x-.13,spy,z+h+.03),(x-.13,spy,spz),.025,darksteel)
    tube('Printer filament guide',[(x+.03,spy-.08,spz-.12),(x+.06,spy-.04,z+h+.08),(x+.16,y+.25,z+h+.05),(x+.21,y+.27,z+h-.02)],.009,white)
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
# Central automotive-style test exhibit, near the centre of the lab.
z=bench('Rover track',0,5.65,3.7,2.55,.61)
fillet('Track floating base',(0,5.65,.34),(3.38,2.21,.49),panel,.075)
fillet('Track dark laminate test surface',(0,5.65,z+.032),(3.52,2.34,.075),rubber,.022)
for x in [-1.68,1.68]:
    box('Test rig outer blue outline',(x,5.65,z+.052),(.015,2.22,.015),teal)
# Low white graphite-sided barriers and black tape routing – an illustrated test course, not exact challenge geometry.
for x in [-1.59,1.59]:
    fillet('Maze outer wall',(x,5.65,z+.153),(.072,2.15,.24),matte,.012)
    box('Maze wall white top',(x,5.65,z+.278),(.066,2.14,.011),steel)
fillet('Maze rear wall',(0,6.72,z+.15),(3.21,.072,.235),matte,.012)
for x,y,w,d in [(-.85,5.22,.068,1.23),(.18,6.15,.068,.96),(.94,5.23,.068,1.02),(-.32,5.19,.92,.068),(.55,6.25,.71,.068)]:
    fillet('Maze partition',(x,y,z+.128),(w,d,.192),matte,.012)
    box('Partition white edge',(x,y,z+.226),(w*.96,d*.96,.011),steel)
for x,y,w,d in [(0,4.60,.042,.55),(-.29,4.86,.62,.042),(-.60,5.28,.042,.88),(.48,5.72,.042,1.03)]:
    box('Maze floor route strip',(x,y,z+.075),(w,d,.007),steel)
# Contoured acrylic, differential drive, actual-type IR, Arduino/driver, wiring, and sonar assembly.
rx,ry,rz=-.03,4.91,z+.135
def chassis(name,zpos,scale=1):
    coords=[(-.20,-.38),(.20,-.38),(.30,-.27),(.30,.24),(.22,.35),(-.22,.35),(-.30,.24),(-.30,-.27)]
    coords=[(rx+a*scale,ry+b*scale) for a,b in coords];verts=[(a,b,zpos+zz) for zz in [-.018,.018] for a,b in coords];N=len(coords)
    faces=[tuple(range(N-1,-1,-1)),tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();m.materials.append(acrylic);o=bpy.data.objects.new(name,m);scene.collection.objects.link(o)
    return o
chassis('Rover laser-cut black acrylic base',rz+.115)
chassis('Rover upper acrylic deck',rz+.25,.84)
for dx in [-.27,.27]:
    x=rx+dx;side=-1 if dx<0 else 1; y=ry+.045
    # actual-type two geared drive motors, grippy rubber tyres and amber hubs.
    fillet('Geared DC motor gearbox',(rx+dx*.55,y,rz+.125),(.18,.23,.105),yellow,.015)
    cyl('DC Motor can',(rx+dx*.45,y+.168,rz+.135),(.10,.10,.17),steel,(pi/2,0,0))
    cyl('Drive axle',(x-side*.07,y,rz+.12),(.048,.048,.16),steel,(0,pi/2,0))
    cyl('Rover tyre',(x+side*.06,y,rz+.12),(.285,.285,.115),rubber,(0,pi/2,0))
    cyl('Rover amber wheel hub',(x+side*.124,y,rz+.12),(.199,.199,.022),yellow,(0,pi/2,0))
    cyl('Rover wheel axle cap',(x+side*.14,y,rz+.12),(.063,.063,.017),steel,(0,pi/2,0))
    for i in range(16):
        a=2*pi*i/16
        for off in [-.027,.027]:
            box('Tyre block tread',(x+side*.06+off,y+math.cos(a)*.14,rz+.12+math.sin(a)*.14),(.053,.045,.027),rubber,(a-pi/2,0,0))
    for i in range(5):
        a=i*2*pi/5
        cyl('Hub molded slot',(x+side*.138,y+math.cos(a)*.069,rz+.12+math.sin(a)*.069),(.035,.035,.005),black,(0,pi/2,0))
cyl('Rear caster housing',(rx,ry+.27,rz+.076),(.15,.15,.055),steel)
sphere('Rear caster ball',(rx,ry+.27,rz+.031),(.078,.078,.078),rubber)
for xx in [rx-.19,rx+.19]:
    for yy in [ry-.205,ry+.205]:
        cyl('Brass threaded standoff',(xx,yy,rz+.18),(.034,.034,.127),gold)
        cyl('Socket head screws',(xx,yy,rz+.278),(.040,.040,.015),steel)
        box('Screw socket',(xx,yy,rz+.287),(.016,.005,.005),black)
# Model embedded development board, power pack and dual H-bridge.
box('Arduino-style blue PCB',(rx-.065,ry+.035,rz+.282),(.26,.385,.022),blue)
fillet('USB connector',(rx-.065,ry+.176,rz+.313),(.079,.085,.043),steel,.004)
box('AVR DIP package',(rx-.065,ry+.005,rz+.315),(.070,.17,.027),black)
for dx in [-.105,.105]:
    box('PCB header socket',(rx-.065+dx,ry+.037,rz+.314),(.036,.302,.035),black)
    for i in range(10):box('Header contact',(rx-.065+dx,ry-.09+i*.027,rz+.336),(.012,.012,.006),gold)
for i in range(5):box('SMD IC and components',(rx-.13+i*.027,ry+.103,rz+.30),(.018,.018,.017),black)
box('Dual motor driver PCB',(rx+.125,ry+.09,rz+.29),(.087,.18,.022),pcb)
box('Motor bridge IC',(rx+.125,ry+.09,rz+.313),(.045,.073,.018),black)
for i in range(4):cyl('Motor board screw terminal',(rx+.098+i*.018,ry+.162,rz+.325),(.016,.016,.024),steel)
fillet('Battery power pack',(rx,ry+.15,rz+.175),(.22,.23,.075),foil,.018)
box('Battery edge wrap',(rx,ry+.15,rz+.175),(.226,.12,.078),black)
# Three IR reflectance modules under the front edge, sonar on movable servo.
box('Three-channel IR sensor board',(rx,ry-.315,rz+.081),(.22,.081,.019),pcb)
for dx in [-.064,0,.064]:box('IR reflective sensor module',(rx+dx,ry-.34,rz+.065),(.028,.025,.018),black)
fillet('Ultrasonic servo body',(rx,ry-.23,rz+.316),(.115,.105,.106),matte,.011)
cyl('Servo turntable',(rx,ry-.23,rz+.382),(.092,.092,.023),steel)
fillet('Sonar bracket',(rx,ry-.255,rz+.418),(.13,.07,.075),steel,.009)
box('Ultrasonic sensor blue PCB',(rx,ry-.315,rz+.445),(.245,.026,.107),pcb)
for xx in [rx-.073,rx+.073]:
    cyl('Ultrasonic transducer can',(xx,ry-.342,rz+.445),(.105,.105,.055),steel,(pi/2,0,0))
    cyl('Ultrasonic mesh',(xx,ry-.373,rz+.445),(.083,.083,.008),black,(pi/2,0,0))
    for i in range(4):box('Transducer grille',(xx,ry-.379,rz+.420+i*.016),(.071,.003,.003),steel)
for i,(col,dx) in enumerate([(wire_red,-.13),(wire_yellow,-.07),(rubber,0),(wire_orange,.07),(rubber,.13)]):
    tube('Bundled rover jumper cable',[(rx+dx,ry+.12,rz+.325),(rx+dx*.7,ry-.02,rz+.38+i*.008),(rx+dx*.7,ry-.17,rz+.373),(rx+dx*.5,ry-.31,rz+.405)],.006,col)
tube('Red battery motor lead',[(rx-.08,ry+.23,rz+.172),(rx-.22,ry+.22,rz+.22),(rx-.16,ry+.04,rz+.29),(rx+.12,ry+.09,rz+.333)],.009,wire_red)
tube('Black battery return',[(rx+.06,ry+.23,rz+.172),(rx+.22,ry+.21,rz+.21),(rx+.12,ry+.14,rz+.33)],.009,rubber)
# Focus the display on the mechanical hardware rather than an oversized empty maze.
area('Rover showcase key',(0,4.55,2.8),(rx,ry,rz+.20),(.84,.89,1),45,1.42,'RECTANGLE',.4)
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
fillet('Back wall pegboard',(0,9.79,1.85),(5.0,.085,1.33),panel,.035)
for i in range(13):
    for j in range(5):
        cyl('Pegboard port',(-2.3+i*.38,9.90,1.35+j*.24),(.026,.026,.012),steel,(pi/2,0,0),vertices=12) if False else None
for i in range(7):
    x=-2.12+i*.24;rod('Hung Allen key',(x,9.72,2.15),(x,9.72,1.62),.012,steel)
    rod('Allen key elbow',(x,9.72,1.62),(x+.09,9.72,1.62),.012,steel)
for x in [.9,1.4,1.9]:
    box('Drawing sheet',(x,9.70,1.94),(.40,.012,.54),paper)
    for h in range(4):
        box('Drawing line',(x,9.68,1.78+h*.10),(.29,.005,.012),steel)
box('Pegboard overhead light',(0,9.62,2.63),(4.9,.025,.025),teal)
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
    fillet('Display frame',(x,9.77,2.12),(.80,.11,.68),darksteel,.023)
    box('Mounted display print',(x,9.70,2.12),(.70,.026,.57),paper if x>0 else display)
    if x>0:
        for i in range(4):box('Display document line',(x,9.68,1.97+i*.08),(.46,.008,.014),steel)
        cyl('Document seal',(x+.20,9.68,1.90),(.07,.07,.012),gold,(pi/2,0,0))
    else:
        for i in range(3):box('Display creative line',(x,9.68,1.98+i*.10),(.45,.008,.035),teal)
# Shelves near back wall left: automotive mechanical interests, gear and tool box
z=bench('Personal workbench',-4.15,8.86,3.10,.85)
box('Tool case',(-5.05,8.92,z+.14),(.64,.50,.26),darksteel)
box('Tool case latch',(-5.05,8.65,z+.14),(.10,.05,.10),steel)
for x in [-4.25,-3.75]:
    cyl('Mechanical rotor',(x,8.86,z+.11),(.45,.45,.085),steel)
    cyl('Rotor hub',(x,8.86,z+.18),(.19,.19,.085),darksteel)
    for i in range(10):
        th=i*2*pi/10; box('Rotor vent',(x+math.cos(th)*.16,8.86+math.sin(th)*.16,z+.159),(.03,.04,.012),black)
# Camera-based pan/tilt prototype on the robotics bench, distinct from research hand.
tx,ty,tz=-1.45,8.54,1.00
cyl('Vision platform rotary base',(tx,ty,tz+.07),(.42,.42,.10),darksteel)
cyl('Vision pan axis',(tx,ty,tz+.16),(.24,.24,.11),steel)
fillet('Vision pan tilt servo',(tx,ty,tz+.28),(.21,.21,.20),black,.015)
for dx in [-.14,.14]:fillet('Vision bracket upright',(tx+dx,ty,tz+.41),(.045,.21,.26),matte,.009)
rod('Vision tilt axle',(tx-.16,ty,tz+.47),(tx+.16,ty,tz+.47),.025,steel)
fillet('Vision camera housing',(tx,ty-.07,tz+.47),(.26,.18,.17),black,.018)
cyl('Vision camera lens',(tx,ty-.179,tz+.48),(.115,.115,.061),matte,(pi/2,0,0))
cyl('Vision lens glass',(tx,ty-.217,tz+.48),(.082,.082,.012),darkglass,(pi/2,0,0))
tube('Vision platform cable',[(tx+.12,ty+.05,tz+.46),(tx+.26,ty+.1,tz+.30),(tx+.23,ty+.18,tz+.12)],.014,rubber)
# Low museum-style physical labels on worktables: concise, actual project descriptions.
def placard(name,label,x,y,z,w=.65):
    fillet(name+' label plate',(x,y,z),(w,.055,.13),darksteel,.008)
    text(name+' label text',label,(x,y-.033,z),.045,sign)
placard('Electronics exhibit','RP2040',-3.53,2.74,1.035,.55)
placard('Fabrication exhibit','FABRICATION',-4.15,5.97,1.035,.80)
placard('Rover exhibit','AUTONOMOUS ROVER',0,4.305,.78,1.05)
placard('Lighting exhibit','DAYLIGHT CONTROL',4.02,2.74,1.035,1.0)
placard('Hand exhibit','ROBOTIC HAND',0,8.145,.99,.80)
placard('Vision exhibit','COMPUTER VISION',-1.45,8.145,.99,.86)
placard('Workshop exhibit','WORKSHOP',-4.15,8.40,.99,.70)
placard('Leadership exhibit','LEADERSHIP',4.02,7.21,.99,.75)
# Red accents at the foot of the worktables, keeping the neutral task lights and blue ceiling.
for x,y,w in [(-4.12,3.3,2.8),(4.12,3.3,2.8),(-4.18,6.55,2.9),(0,5.65,3.2),(0,8.72,3.5),(4.2,7.75,2.8),(-4.15,8.86,2.8)]:
    box('Underbench indirect crimson glow',(x,y-.18,.12),(w,.021,.018),redsoft)
    area('Underbench red reflection',(x,y-.15,.18),(x,y-.35,.03),(1,.02,.035),8,w*.75,'RECTANGLE',.08)
# Gallery signage on rear wall. Minimal labels, authentic.
text('Robotics area label','ROBOTICS',(0,9.72,3.04),.16,sign)
text('Leadership area label','ACHIEVEMENTS',(4.6,9.68,2.67),.12,sign)
text('Personal area label','WORKSHOP',(-4.6,9.68,2.67),.12,sign)
# Wall rails and right/left accent task strips
for x in [-5.88,5.88]:
    box('wall mounted wire channel',(x,5,.53),(.06,9.6,.069),darksteel)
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
entrance= camera('Entrance Camera',(0,-5.12,1.72),(0,0,1.75),22)
inside= camera('Lab Camera',(0,1.2,1.92),(0,6.4,1.55),17.5)
overview=camera('Overview Camera',(0,1.4,2.45),(0,7.1,1.45),19)
scene.camera=entrance
# Export closed-door Blender-native model.
# Three.js will provide custom interactive lighting for area lights that glTF cannot preserve.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'hassans-lab.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(out,'lab.glb'),export_format='GLB',export_yup=True,export_lights=False,export_cameras=False,export_apply=False)
# Restrained optical bloom around emissive strips; actual Blender compositor.
scene.use_nodes=True
nt=scene.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');glare=nt.nodes.new('CompositorNodeGlare')
glare.glare_type='FOG_GLOW';glare.quality='MEDIUM';glare.threshold=1.65;glare.size=7;glare.mix=-.24
output=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],glare.inputs['Image']);nt.links.new(glare.outputs['Image'],output.inputs['Image'])
# Separate cinematic render frames for fallback and preview. These are authored Blender renders.
def render(cam,path):
    scene.camera=cam;scene.render.filepath=os.path.join(out,path);bpy.ops.render.render(write_still=True)
if os.environ.get('LAB_EXPORT_ONLY')=='1':
    print('Export-only complete');raise SystemExit
render(entrance,'entrance.jpg')
bpy.data.objects['DoorLeft'].location.x=-3.02;bpy.data.objects['DoorRight'].location.x=3.02
render(inside,'lab-interior.jpg')
