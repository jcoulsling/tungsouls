import bpy,sys,glob
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
for f in sys.argv[1:]:
    reset()
    try:
        (bpy.ops.import_scene.fbx if f.endswith('fbx') else bpy.ops.import_scene.gltf)(filepath=f)
    except Exception as e: print('ERR',f,e); continue
    print('=====',f, 'fps',bpy.context.scene.render.fps)
    for o in bpy.data.objects:
        if o.type=='MESH': 
            d=o.dimensions; print(' M',o.name,len(o.data.polygons),[round(x,2) for x in d],[m.name for m in o.data.materials if m][:8],'loc',[round(x,2) for x in o.matrix_world.translation])
        elif o.type=='ARMATURE': print(' A',o.name,len(o.data.bones),[round(x,3) for x in o.scale],[b.name for b in o.data.bones][:90])
    for a in bpy.data.actions: print(' ACT',a.name,a.frame_range[:])
