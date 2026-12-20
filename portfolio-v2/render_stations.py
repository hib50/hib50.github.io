import bpy, os
from mathutils import Vector
base=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(base,'assets','hassans-lab.blend'))
s=bpy.context.scene;s.cycles.use_denoising=False;s.cycles.samples=40;s.cycles.adaptive_threshold=.06;s.render.resolution_percentage=50;s.render.image_settings.quality=77;s.view_settings.exposure=-.4
bpy.data.objects['DoorLeft'].location.x=-3.02
bpy.data.objects['DoorRight'].location.x=3.02
poses=[
((-1.80,1.85,1.74),(-4.13,3.55,1.35)),
((-1.95,4.65,1.83),(-4.20,6.55,1.59)),
((1.73,3.85,1.79),(0,5.65,1.13)),
((1.94,1.65,1.83),(4.12,3.4,1.43)),
((.15,6.95,1.89),(0,8.82,1.42)),
((.75,7.35,1.9),(4.25,9.5,1.68)),
((-1.70,7.25,1.9),(-4.25,9.1,1.56))]
cam=bpy.data.objects['Lab Camera']
cam.data.lens=22
s.camera=cam
for i,(p,t) in enumerate(poses,1):
    if os.path.exists(os.path.join(base,'assets',f'station-{i}.jpg')): continue
    cam.location=p;cam.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    s.render.filepath=os.path.join(base,'assets',f'station-{i}.jpg')
    bpy.ops.render.render(write_still=True)
