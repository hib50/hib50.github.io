import bpy, os
from mathutils import Vector
base=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(base,'assets','hassans-lab.blend'))
s=bpy.context.scene
s.cycles.use_denoising=False
s.cycles.samples=96
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.025
s.render.resolution_percentage=67
s.render.image_settings.quality=78
s.view_settings.exposure=-.45
def render(name,path):
    s.camera=bpy.data.objects[name]
    s.render.filepath=os.path.join(base,'assets',path)
    bpy.ops.render.render(write_still=True)
render('Entrance Camera','entrance.jpg')
bpy.data.objects['DoorLeft'].location.x=-3.02
bpy.data.objects['DoorRight'].location.x=3.02
render('Lab Camera','lab-interior.jpg')
