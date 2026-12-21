import bpy, os
from mathutils import Vector
base=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(base,'assets','hassans-lab.blend'))
s=bpy.context.scene
s.cycles.use_denoising=False;s.cycles.samples=32;s.cycles.adaptive_threshold=.065;s.cycles.use_adaptive_sampling=True
s.render.resolution_x=1440;s.render.resolution_y=900;s.render.resolution_percentage=55;s.render.image_settings.quality=79
s.use_nodes=True
nt=s.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');glare=nt.nodes.new('CompositorNodeGlare');glare.glare_type='FOG_GLOW';glare.quality='MEDIUM';glare.threshold=1.65;glare.size=7;glare.mix=-.24
output=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],glare.inputs['Image']);nt.links.new(glare.outputs['Image'],output.inputs['Image'])
bpy.data.objects['DoorLeft'].location.x=-3.02
bpy.data.objects['DoorRight'].location.x=3.02
# Entrance door open for fallback animated transition
def render(name):
    selected=os.environ.get('LAB_VIEWS','')
    if selected and name not in selected.split(','): return
    s.render.filepath=os.path.join(base,'assets',name);bpy.ops.render.render(write_still=True)
s.camera=bpy.data.objects['Entrance Camera']
bpy.data.objects['DoorLeft'].location.x=-2.05;bpy.data.objects['DoorRight'].location.x=2.05
render('entrance-mid.jpg')
bpy.data.objects['DoorLeft'].location.x=-3.02;bpy.data.objects['DoorRight'].location.x=3.02
render('entrance-open.jpg')
# A true 360 degree equirectangular view for browsers without WebGL.
cam=bpy.data.objects['Lab Camera'];s.camera=cam
cam.location=(0,1.2,1.92);cam.rotation_euler=(Vector((0,6,1.92))-Vector(cam.location)).to_track_quat('-Z','Y').to_euler()
cam.data.type='PANO';cam.data.panorama_type='EQUIRECTANGULAR'
s.render.resolution_x=3000;s.render.resolution_y=1500;s.render.resolution_percentage=100;s.cycles.samples=23;s.render.image_settings.quality=73
render('panorama.jpg')
cam.data.type='PERSP';cam.data.lens=22
s.render.resolution_x=1440;s.render.resolution_y=900;s.render.resolution_percentage=55;s.cycles.samples=32;s.render.image_settings.quality=80
poses=[
((-1.80,1.85,1.74),(-4.13,3.55,1.35)),
((-2.25,4.62,1.64),(-4.37,6.62,1.53)),
((1.39,3.94,1.50),(-.03,4.91,1.04)),
((1.94,1.65,1.83),(4.12,3.4,1.43)),
((.15,6.95,1.89),(0,8.82,1.42)),
((.75,7.35,1.9),(4.25,9.5,1.68)),
((-1.70,7.25,1.9),(-4.25,9.1,1.56))]
for i,(p,t) in enumerate(poses,1):
    cam.location=p;cam.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    render(f'station-{i}.jpg')
