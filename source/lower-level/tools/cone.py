# one plain cone, small textures
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='raw/pf/khr_cone.glb')
for o in list(bpy.data.objects):
    if o.name!='Cone Normal': bpy.data.objects.remove(o)
o=bpy.data.objects['Cone Normal'];o.parent=None;o.location=(0,0,0)
import mathutils
bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.transform_apply()
import math
ys=[v.co.y for v in o.data.vertices];lo,hi=min(ys),max(ys);w=lambda a,b:max((abs(v.co.x)for v in o.data.vertices if a<=v.co.y<=b),default=0)
base_lo=w(lo,lo+.05)>w(hi-.05,hi);R=mathutils.Matrix.Rotation(math.radians(90 if base_lo else -90),4,'X')
for v in o.data.vertices: v.co=R@v.co
m=o.modifiers.new('d','DECIMATE');m.ratio=.3;bpy.ops.object.modifier_apply(modifier='d')
z=min(v.co.z for v in o.data.vertices);cx=sum(v.co.x for v in o.data.vertices)/len(o.data.vertices);cy=sum(v.co.y for v in o.data.vertices)/len(o.data.vertices)
for v in o.data.vertices: v.co-=mathutils.Vector((cx,cy,z))
print('DIM',o.dimensions,[i.size[:] for i in bpy.data.images])
for i in bpy.data.images: 
    if i.size[0]>512: i.scale(512,512)
bpy.ops.export_scene.gltf(filepath='assets/mdl/cone.glb',export_format='GLB',export_image_format='JPEG',export_jpeg_quality=80,use_selection=False,export_extras=False)
