"""High-resolution original Blender rendering of the lab, using an edge-preserving compositor."""
import bpy, os
from mathutils import Vector
base=os.path.dirname(os.path.abspath(__file__))
blend=os.path.join(base,'assets','hassans-lab.blend')
if not os.path.exists(blend):blend=os.path.join(base,'..','v2portal','assets','hassans-lab.blend')
bpy.ops.wm.open_mainfile(filepath=blend)
s=bpy.context.scene
s.cycles.use_denoising=False
s.cycles.samples=40
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.055
s.cycles.max_bounces=5
s.cycles.diffuse_bounces=2
s.cycles.glossy_bounces=3
s.cycles.sample_clamp_indirect=1.7
s.cycles.sample_clamp_direct=0
# Smooth architectural finishes; retain realistic surface roughness and reflectivity.
for name in ['Graphite epoxy','Charcoal wall','Dark laminate worktop','Powder coated charcoal','Rubber']:
 m=bpy.data.materials.get(name)
 if m:
  bs=m.node_tree.nodes.get('Principled BSDF')
  for l in list(bs.inputs['Normal'].links):m.node_tree.links.remove(l)
  if name=='Graphite epoxy':bs.inputs['Roughness'].default_value=.38
s.render.resolution_percentage=100
s.render.image_settings.file_format='JPEG'
s.render.image_settings.quality=88
s.render.threads_mode='FIXED';s.render.threads=7
s.use_nodes=True
nt=s.node_tree;nt.nodes.clear()
r=nt.nodes.new('CompositorNodeRLayers');denoise=nt.nodes.new('CompositorNodeBilateralblur');denoise.iterations=3;denoise.sigma_color=.32;denoise.sigma_space=2.3
glare=nt.nodes.new('CompositorNodeGlare');glare.glare_type='FOG_GLOW';glare.quality='MEDIUM';glare.threshold=1.65;glare.size=7;glare.mix=-.24
o=nt.nodes.new('CompositorNodeComposite')
nt.links.new(r.outputs['Image'],denoise.inputs['Image']);nt.links.new(r.outputs['Image'],denoise.inputs['Determinator']);nt.links.new(denoise.outputs['Image'],glare.inputs['Image']);nt.links.new(glare.outputs['Image'],o.inputs['Image'])
def render(name,width,height,samples,quality=87):
 s.render.resolution_x=width;s.render.resolution_y=height;s.cycles.samples=samples;s.render.image_settings.quality=quality
 s.render.filepath=os.path.join(base,'assets',name)
 bpy.ops.render.render(write_still=True)
s.camera=bpy.data.objects['Entrance Camera']
for name,x,w,h,n in ([] if os.environ.get("PANO_ONLY") else [("entrance.jpg",1,1920,1200,40),("entrance-mid.jpg",2.05,1600,1000,28),("entrance-open.jpg",3.02,1920,1200,32)]):
 bpy.data.objects['DoorLeft'].location.x=-x;bpy.data.objects['DoorRight'].location.x=x
 render(name,w,h,n)
bpy.data.objects['DoorLeft'].location.x=-3.02;bpy.data.objects['DoorRight'].location.x=3.02
cam=bpy.data.objects['Lab Camera'];s.camera=cam
cam.location=(0,1.2,1.92);cam.rotation_euler=(Vector((0,6.4,1.55))-Vector(cam.location)).to_track_quat('-Z','Y').to_euler()
if not os.environ.get('PANO_ONLY'):render('lab-interior.jpg',1920,1200,36)
cam.rotation_euler=(Vector((0,6,1.92))-Vector(cam.location)).to_track_quat('-Z','Y').to_euler()
cam.data.type='PANO';cam.data.panorama_type='EQUIRECTANGULAR'
# 4K equirectangular source; the perspective renderer samples this at the actual viewport size.
s.cycles.adaptive_threshold=.075
s.cycles.sample_clamp_indirect=1.2
render('panorama.jpg',4096,2048,22,86)
