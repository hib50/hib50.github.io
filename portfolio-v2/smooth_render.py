import bpy, os
base=os.path.dirname(os.path.abspath(__file__))
s=bpy.context.scene;s.render.engine='BLENDER_WORKBENCH';s.use_nodes=True
s.view_settings.view_transform='Standard';s.view_settings.look='None';s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=91;s.render.resolution_percentage=100
nt=s.node_tree;nt.nodes.clear();im=nt.nodes.new('CompositorNodeImage');bil=nt.nodes.new('CompositorNodeBilateralblur');bil.iterations=2;bil.sigma_color=.085;bil.sigma_space=2.2;out=nt.nodes.new('CompositorNodeComposite');nt.links.new(im.outputs['Image'],bil.inputs['Image']);nt.links.new(im.outputs['Image'],bil.inputs['Determinator']);nt.links.new(bil.outputs['Image'],out.inputs['Image'])
cam=bpy.data.objects.get('Camera');s.camera=cam
for name in ['entrance.jpg','entrance-mid.jpg','entrance-open.jpg','lab-interior.jpg','panorama.jpg']:
 image=bpy.data.images.load(os.path.join(base,'assets',name));im.image=image
 s.render.resolution_x,s.render.resolution_y=image.size[:];s.render.filepath=os.path.join(base,'clean',name);bpy.ops.render.render(write_still=True)
