# Snack and drink for the kids, adapted from Polyfork (CC BY 4.0): "cookie" and one squeeze bottle of "wash-bottle-set". Rounded, photo biscuit skin (Poly Haven, CC0).
import bpy,bmesh,math,numpy as np
from mathutils import Vector
from PIL import Image
R='/home/claude/garage/';T=R+'tools/actors_tmp/'
bpy.ops.wm.read_factory_settings(use_empty=True)
g=np.asarray(Image.open(R+'raw/tx/concrete_floor_damaged_01_diff.jpg').convert('L').resize((256,256),Image.LANCZOS)).astype(float)/255;g/=g.mean()
Image.fromarray((np.clip(np.array([.72,.46,.22])*(.45+.55*g[...,None]),0,1)*255).astype('uint8')).save(T+'biscuit.jpg',quality=82)
def mat(n,c,r,img=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r
    if img:
        i=m.node_tree.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(img);m.node_tree.links.new(i.outputs[0],b.inputs['Base Color'])
    return m
M=[mat('p_biscuit',(1,1,1),.9,T+'biscuit.jpg'),mat('p_choc',(.055,.03,.018),.55),mat('p_plastic',(.74,.72,.66),.38),mat('p_cap',(.62,.36,.09),.5)]
def grab(f,names):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=R+f'raw/pf/{f}.glb');bm=bmesh.new()
    for o in set(bpy.data.objects)-before:
        if o.type=='MESH' and (not names or o.name.split('.')[0] in names):
            me=o.data.copy();me.transform(o.matrix_world);ca=me.color_attributes[0];n0=len(bm.faces);bm.from_mesh(me);bm.faces.ensure_lookup_table()
            for p in me.polygons:
                c=ca.data[p.loop_indices[0] if ca.domain=='CORNER' else p.vertices[0]].color;F=bm.faces[n0+p.index]
                F.material_index=(1 if c[0]<.2 else 0) if 'cookie' in f else (3 if c[2]<.4 else 2)
    for o in set(bpy.data.objects)-before:bpy.data.objects.remove(o)
    return bm
def out(name,bm,s,o):
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    e=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(38)];bmesh.ops.bevel(bm,geom=e,offset=.0022,segments=2,profile=.5,affect='EDGES',clamp_overlap=True)
    uv=bm.loops.layers.uv.new('UVMap')
    for v in bm.verts:v.co=(v.co-Vector(o))*s
    for f in bm.faces:
        f.smooth=True
        for l in f.loops:l[uv].uv=(l.vert.co.x*9+.5,l.vert.co.y*9+.5)
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    for m in M:me.materials.append(m)
    me.set_sharp_from_angle(angle=math.radians(50));ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob);print(name,[round(x,3) for x in ob.dimensions],len(me.polygons))
out('cookie',grab('cookie-2016bb',None),.74,(0,0,.012))
b=grab('wash-bottle-set-88f3aa',['bottle-front-cap','bottle-front-plastic']);k=[f for f in b.faces if f.calc_center_median().z>.177 and f.material_index==2];bmesh.ops.delete(b,geom=k,context='FACES')
c=[v.co for v in b.verts];cx=(min(v.x for v in c)+max(v.x for v in c))/2;cy=(min(v.y for v in c)+max(v.y for v in c))/2;print('bottle axis',cx,cy);out('bottle',b,.80,(cx,cy,.085))
bpy.ops.export_scene.gltf(filepath=R+'assets/mdl/act_props.glb',export_format='GLB',export_yup=True,export_image_format='JPEG',export_vertex_color='NONE',export_animations=False)
