# Twin stroller adapted from two Polyfork models (CC BY 4.0): "pet-stroller" (frame, forks, wheels, hooded pod x2)
# and "baby-pram" (mattress -> seat pads). Widened by splitting, pod opened into two hooded seats, edges rounded,
# photo materials. Fabric scan: Khronos SheenChair (CC0). Metal/rubber scans: Poly Haven (CC0).
import bpy,bmesh,math,sys,os
import numpy as np
from mathutils import Vector,Matrix
from PIL import Image
R='/home/claude/garage/';TMP=R+'tools/actors_tmp/'
# ---------- textures
def ld(f,s,crop=None):
    i=Image.open(f).convert('RGB')
    if crop:i=i.crop(crop)
    return np.asarray(i.resize((s,s),Image.LANCZOS)).astype(np.float32)/255
def sv(a,f,q=80):Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(TMP+f,quality=q);return TMP+f
g=lambda a:a.mean(-1,keepdims=True)
F=g(ld(TMP+'fab/c2.png',512));F=F/F.mean();W=g(ld(R+'raw/tx/concrete_layers_02_diff.jpg',512));W=W/W.mean()
FN=ld(TMP+'fab/c0.png',512,(0,0,512,512))
bumpy=1-np.abs(FN[...,:1]*2-1)*.5
fab=np.array([.30,.32,.325])*(F**2.2)*(.62+.38*W)*(.8+.4*bumpy);dust=np.clip((W-1.05)*1.6,0,1);fab=fab*(1-dust*.25)+np.array([.52,.49,.45])*dust*.25
one=np.ones((512,512,1));z=one*0
M=ld(R+'raw/tx/metal_plate_arm.jpg',512);MD=g(ld(R+'raw/tx/green_metal_rust_diff.jpg',512));MD=MD/MD.mean();C=ld(R+'raw/tx/concrete_floor_worn_001_arm.jpg',512)
T={'fab_col':sv(fab**(1/1.0),'st_fab_col.jpg',82),'fab_nor':sv(FN,'st_fab_nor.jpg',80),'fab_rgh':sv(np.concatenate([one,.86+.1*(F-1),z],-1),'st_fab_rgh.jpg',60),
 'met_col':sv(np.array([.52,.53,.55])*(.75+.25*MD),'st_met_col.jpg'),'met_nor':sv(ld(R+'raw/tx/concrete_wall_006_nor_gl.jpg',512)*.35+np.array([.5,.5,1.])*.65,'st_met_nor.jpg',74),'met_rgh':sv(np.concatenate([one,np.clip(.34+.5*(C[...,1:2]-.35),.25,.8),z],-1),'st_met_rgh.jpg',70)}
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,tex,col=(1,1,1),rough=1,metal=0,ns=1,ds=False):
    m=bpy.data.materials.new(n);m.use_nodes=True;m.use_backface_culling=not ds;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Metallic'].default_value=metal
    def im(k,nc):
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(T[k],check_existing=True)
        if nc:i.image.colorspace_settings.name='Non-Color'
        return i
    c=im(tex+'_col',0);mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;mx.inputs[7].default_value=(*col,1);t.links.new(c.outputs[0],mx.inputs[6]);t.links.new(mx.outputs[2],b.inputs['Base Color'])
    r=im(tex+'_rgh',1);s=t.nodes.new('ShaderNodeSeparateColor');t.links.new(r.outputs[0],s.inputs[0])
    if rough!=1:
        q=t.nodes.new('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=rough;t.links.new(s.outputs[1],q.inputs[0]);t.links.new(q.outputs[0],b.inputs['Roughness'])
    else:t.links.new(s.outputs[1],b.inputs['Roughness'])
    n=im(tex+'_nor',1);nm=t.nodes.new('ShaderNodeNormalMap');nm.inputs[0].default_value=ns;t.links.new(n.outputs[0],nm.inputs[1]);t.links.new(nm.outputs[0],b.inputs['Normal']);return m
MAT={'fabric':mat('s_fabric','fab',ds=True,ns=1.1),'lining':mat('s_lining','fab',(.62,.58,.52),ds=True),'pad':mat('s_pad','fab',(1.0,.80,.62),ds=True),'metal':mat('s_metal','met',(1,1,1),1,.55),'trim':mat('s_trim','met',(.30,.29,.28),1,0),'rubber':mat('s_rubber','met',(.22,.21,.20),1,0),'hub':mat('s_hub','met',(1,1,1),.9,.2)}
UVS={'fabric':3.2,'lining':3.2,'pad':3.2}
# ---------- import, split by colour
src={}
for f in['pet-stroller-3bdbfe','baby-pram-73d9f2','kid-with-a-flashlight-1a9e4c']:
    bpy.ops.import_scene.gltf(filepath=R+f'raw/pf/{f}.glb')
    for o in list(bpy.context.selected_objects):
        if o.type=='MESH':
            me=o.data.copy();me.transform(o.matrix_world);src[f[:3]+':'+o.name.split('.')[0]]=me
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
CLS=[((.26,.23,.19),'trim'),((.75,.75,.75),'metal'),((.29,.5,.56),'fabric'),((.42,.42,.4),'lining'),((.11,.1,.09),'rubber'),((.06,.06,.06),'screen'),((.85,.81,.78),'pad')]
def part(k,classes,name=None):
    """bmesh of the faces of a source mesh whose vertex colour is in classes; face.material_index = class id"""
    me=src[k];ca=me.color_attributes[0];bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table();kill=[]
    for f in bm.faces:
        p=me.polygons[f.index];c=ca.data[p.loop_indices[0] if ca.domain=='CORNER' else p.vertices[0]].color
        q=min(CLS,key=lambda t:sum((a-b)**2 for a,b in zip(t[0],c)))[1]
        if q in classes:f.material_index=list(MAT).index(q)
        else:kill.append(f)
    bmesh.ops.delete(bm,geom=kill,context='FACES');bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4);bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-5);return bm
def xf(bm,fn):
    for v in bm.verts:v.co=Vector(fn(*v.co))
def bev(bm,w,seg=2,ang=35):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    e=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(ang)]
    bmesh.ops.bevel(bm,geom=e,offset=w,offset_type='OFFSET',segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
def obj(name,bm,origin=(0,0,0),parent=None,smooth=45):
    uvl=bm.loops.layers.uv.new('UVMap');names=list(MAT);bm.normal_update()
    for f in bm.faces:
        n=f.normal;a=max(range(3),key=lambda i:abs(n[i]));s=UVS.get(names[f.material_index],2.2);f.smooth=True
        for l in f.loops:
            c=l.vert.co;l[uvl].uv=((c.y,c.z) if a==0 else (c.x,c.z) if a==1 else (c.x,c.y));l[uvl].uv*=s
    for v in bm.verts:v.co-=Vector(origin)
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    for m in MAT.values():me.materials.append(m)
    me.set_sharp_from_angle(angle=math.radians(smooth))
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    if parent:o.parent=parent;o.location=Vector(origin)-Vector(parent['w'])
    else:o.location=origin
    o['w']=origin;return o
def join(*bs):
    b=bs[0]
    for x in bs[1:]:
        me=bpy.data.meshes.new('t');x.to_mesh(me);x.free();b.from_mesh(me)
    return b
# ---------- frame: split-widen, lengthen, raise
DX=.205;YC=-.045
def FR(x,y,z):
    y=(y-YC)*1.26;z=.018+z*1.075
    if z>.62:y+=(z-.62)*.36*(1 if y>-.05 else 0)
    return(x+(DX if x>.09 else -DX if x<-.09 else x/.09*DX),y,z)
def frame_part(x,y,z):return FR(x,y,z)
body=part('pet:stroller-body',['trim','metal','fabric']);
# the basket: sag a little (cloth), subdivide the shelf
xf(body,frame_part);bev(body,.004,2)
root=bpy.data.objects.new('stroller',None);bpy.context.scene.collection.objects.link(root);root['w']=(0,0,0)
obj('frame',body,parent=root,smooth=50)
# ---------- wheels: rounder (angular edges cut and pushed out to the true circle), bigger
def wheel(k,name,hub_src,hub,par,rs=1.30):
    bm=part(k,['rubber','metal'])
    hub_i=list(MAT).index('hub');met=list(MAT).index('metal')
    for f in bm.faces:
        if f.material_index==met:f.material_index=hub_i
    c=Vector(hub_src);pol=lambda v:(math.hypot(v.y-c.y,v.z-c.z),math.atan2(v.z-c.z,v.y-c.y))
    ed=[]
    for e in bm.edges:
        (r0,a0),(r1,a1)=pol(e.verts[0].co),pol(e.verts[1].co);d=abs((a1-a0+math.pi)%(2*math.pi)-math.pi)
        if abs(r0-r1)<.004 and d>.15 and d<1.2 and r0>.02:ed.append(e)
    rings=sorted({round(pol(v.co)[0],3) for v in bm.verts});ly=bm.verts.layers.int.new('old')
    for v in bm.verts:v[ly]=1
    r=bmesh.ops.subdivide_edges(bm,edges=ed,cuts=2,use_grid_fill=True)
    # new vertices sit on chords: find the ring radius from the chord ends
    for v in bm.verts:
        if v[ly]==1 and any(abs(pol(v.co)[0]-x)<6e-4 for x in rings):continue
        q,a=pol(v.co);cand=[x for x in rings if q-.0005<=x<=q*1.09+.001];
        if cand:
            t=max(cand) if abs(max(cand)-q)<.009 else min(cand);v.co.y=c.y+math.cos(a)*t;v.co.z=c.z+math.sin(a)*t
    x0=c.x
    xf(bm,lambda x,y,z:((x-x0)*1.18+hub[0],(y-c.y)*rs+hub[1],(z-c.z)*rs+hub[2]));bev(bm,.0035,2,40)
    return obj(name,bm,hub,par,50)
bb=lambda k,i:[f(v.co[i] for v in src[k].vertices) for f in(min,max)]
def hubc(k):return tuple(sum(bb(k,i))/2 for i in range(3))
WR=.0
for s in'lr':
    k='pet:wheel-f%s-mesh'%s;hs=hubc(k);h=FR(*hs);r=(bb(k,2)[1]-bb(k,2)[0])/2*1.30;swv=(h[0],h[1]-.012,0.0);hub=(h[0],h[1]+.022,r)
    piv=bpy.data.objects.new('caster_f'+s,None);bpy.context.scene.collection.objects.link(piv);piv.parent=root;piv.location=swv;piv['w']=swv
    fk=part('pet:fork-f'+s,['trim','metal']);topz=.018+.155*1.075
    def fx(x,y,z,hs=hs,h=h,hub=hub):
        t=min(1,max(0,(z-.07)/(.14-.07)));yy=(y-hs[1])*1.2;return((x-hs[0])*1.2+h[0],hub[1]*(1-t)+(swv[1])*t+yy,hub[2]*(1-t)+topz*t+min(0,z-.07)*1.0+max(0,z-.14))
    xf(fk,fx);bev(fk,.002,2);obj('fork_f'+s,fk,swv,piv);wheel(k,'wheel_f'+s,hs,hub,piv)
    k='pet:wheel-r%s-mesh'%s;hs=hubc(k);h=FR(*hs);r=(bb(k,2)[1]-bb(k,2)[0])/2*1.30;wheel(k,'wheel_r'+s,hs,(h[0],h[1],r),root);WR=r
    print('wheel r',r,'front hub',hub,'rear',h)
# ---------- pods: cut open, one per child
HY=.06  # hood hinge (source space)
def pod_xf(cx):
    def f(x,y,z):
        zz=.018+z*1.075
        if z>.63:zz+=(z-.63)*.30            # taller canopy for a seated toddler
        yy=(y-YC)*1.12+.012
        return(cx+x*1.055,yy,zz)
    return f
def cut(bm,co,no):bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=co,plane_no=no,clear_outer=True,dist=1e-5)
def piping(bm,loops_from,rad,mi):
    """round piping along the open edges of the cut cloth"""
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=rad;cu.bevel_resolution=2;es=set(loops_from)
    while es:
        e=es.pop();ch=[e.verts[0],e.verts[1]]
        for end in(0,1):
            while True:
                v=ch[-1] if end else ch[0];n=[x for x in v.link_edges if x in es]
                if not n:break
                es.discard(n[0]);w=n[0].other_vert(v);ch.append(w) if end else ch.insert(0,w)
        if len(ch)<4:continue
        sp=cu.splines.new('POLY');cyc=ch[0] is ch[-1];pts=ch[:-1] if cyc else ch;sp.points.add(len(pts)-1);sp.use_cyclic_u=cyc
        for p,v in zip(sp.points,pts):p.co=(*v.co,1)
    o=bpy.data.objects.new('c',cu);bpy.context.scene.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));b=bmesh.new();b.from_mesh(me)
    for f in b.faces:f.material_index=mi
    bpy.data.objects.remove(o);return b
I=lambda n:list(MAT).index(n)
def bnd(bm,test):return[e for e in bm.edges if len(e.link_faces)==1 and test((e.verts[0].co+e.verts[1].co)/2)]
for s,cx in(('l',.2165),('r',-.2165)):
    # hood = everything above the rim, front pulled back so the face is seen
    h=part('pet:pod-shell',['fabric','lining']);cut(h,(0,0,.628),(0,0,-1));cut(h,(0,-.055,.80),(0,-1,.42))
    bmesh.ops.subdivide_edges(h,edges=h.edges,cuts=1,use_grid_fill=True,smooth=.7)
    e=bnd(h,lambda c:True);xf(h,pod_xf(cx));p=piping(h,e,.0055,I('trim'));h=join(h,p)
    y,z=(HY-YC)*1.12,.018+.63*1.075;obj('hood_'+s,h,(cx,y,z),root,60)
    # tub = below the rim, front wall cut down for the legs
    t=part('pet:pod-shell',['fabric','lining']);cut(t,(0,0,.628),(0,0,1));cut(t,(0,-.155,.50),(0,-.86,.52));cut(t,(0,-.255,.45),(0,-1,0))
    bmesh.ops.subdivide_edges(t,edges=t.edges,cuts=1,use_grid_fill=True)
    e=bnd(t,lambda c:True);xf(t,pod_xf(cx));p=piping(t,e,.0055,I('trim'));obj('tub_'+s,join(t,p),(0,0,0),root,60)
    # seat pad and back rest: the pram mattress, twice
    for nm,sx,sy,tz,loc,rx in(('pad',.35,.33,.055,(cx,-.075,.462),-5),('back',.33,.25,.05,(cx,.118,.592),72)):
        q=part('bab:pram-body',['pad']);lo=[min(v.co[i] for v in q.verts) for i in range(3)];hi=[max(v.co[i] for v in q.verts) for i in range(3)]
        M=Matrix.Translation(loc)@Matrix.Rotation(math.radians(rx),4,'X')
        xf(q,lambda x,y,z:(((x-lo[0])/(hi[0]-lo[0])-.5)*sx,((y-lo[1])/(hi[1]-lo[1])-.5)*sy,((z-lo[2])/(hi[2]-lo[2])-.5)*tz))
        bmesh.ops.holes_fill(q,edges=[e for e in q.edges if len(e.link_faces)<2],sides=0)
        if nm+s=='padl':print('pad verts',[tuple(round(c,3) for c in v.co) for v in q.verts])
        bmesh.ops.recalc_face_normals(q,faces=q.faces);bev(q,.018,3,30);bmesh.ops.subdivide_edges(q,edges=[e for e in q.edges if e.calc_length()>.08],cuts=5,use_grid_fill=True)
        for v in q.verts:   # quilted: shallow buttoned dents
            d=max(0,abs(v.co.z)-tz*.3);v.co.z+=math.copysign(.004*math.cos(v.co.x*38)*math.cos(v.co.y*38),v.co.z) if d>0 else 0
        xf(q,lambda x,y,z:tuple(M@Vector((x,y,z))));obj(nm+'_'+s,q,(0,0,0),root,60)
ck=part('pet:stroller-body',['trim'])
bmesh.ops.delete(ck,geom=[v for v in ck.verts if not(.18<v.co.x<.225 and .015<v.co.y<.095 and .575<v.co.z<.655)],context='VERTS')
lo=[min(v.co[i] for v in ck.verts) for i in range(3)];hi=[max(v.co[i] for v in ck.verts) for i in range(3)]
xf(ck,lambda x,y,z:(((x-(lo[0]+hi[0])/2)/(hi[0]-lo[0]))*.07-.452,((y-(lo[1]+hi[1])/2)/(hi[1]-lo[1]))*.045+.655,((z-(lo[2]+hi[2])/2)/(hi[2]-lo[2]))*.055+1.068));bev(ck,.003,2);obj('clamp',ck,(0,0,0),root,50)
def empty(n,p):
    e=bpy.data.objects.new(n,None);bpy.context.scene.collection.objects.link(e);e.parent=root;e.location=p
bar=[v.co for v in src['pet:stroller-body'].vertices];tz=max(v.z for v in bar);ty=[v.y for v in bar if v.z>tz-.035];ym=(min(ty)+max(ty))/2
G=FR(0,ym,tz-.012);print('bar',G);empty('grip_l',(.215,G[1],G[2]));empty('grip_r',(-.215,G[1],G[2]));empty('seat_l',(.2165,.005,.512));empty('seat_r',(-.2165,-.035,.512))
# ---------- the torch: cut out of Polyfork's kid-with-a-flashlight (barrel, head, lens), straightened along its axis
TC=[((.11,.08,.06),'trim'),((1,.88,.62),'hub'),((.21,.15,.1),'metal')]
me=src['kid:attach-righthand-mesh'];ca=me.color_attributes[0];bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table();kill=[];lens=[]
for f in bm.faces:
    p=me.polygons[f.index];c=ca.data[p.loop_indices[0] if ca.domain=='CORNER' else p.vertices[0]].color;k=min(TC+[((.91,.66,.29),None)],key=lambda t:sum((a-b)**2 for a,b in zip(t[0],c)))
    if k[1] is None:kill.append(f)
    else:f.material_index=I(k[1])
    if k[1]=='hub':lens+=[v.co.copy() for v in f.verts]
tail=[v.co.copy() for f in bm.faces if f not in kill and f.material_index!=I('hub') for v in f.verts]
bmesh.ops.delete(bm,geom=kill,context='FACES');bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4)
ax=np.array([list(v) for v in tail+lens]);ce=ax.mean(0);u,sg,vt=np.linalg.svd(ax-ce);d=Vector(vt[0]);lc=sum(lens,Vector())/len(lens)
if (lc-Vector(ce)).dot(d)<0:d=-d
rot=d.rotation_difference(Vector((0,1,0))).to_matrix();c0=Vector(ce)   # +Y here = -Z in three after the pi turn is undone below
for v in bm.verts:v.co=rot@(v.co-c0)
L0=min(v.co.y for v in bm.verts);L1=max(v.co.y for v in bm.verts);print('torch length',L1-L0,'r',max(math.hypot(v.co.x,v.co.z) for v in bm.verts))
k=.19/(L1-L0)
for v in bm.verts:v.co=Vector((v.co.x*k*.86,(v.co.y-L1)*k,v.co.z*k*.86))     # lens at the origin
for f in bm.faces:
    if f.material_index==I('metal'):f.material_index=I('trim')
pol=lambda v:(math.hypot(v.x,v.z),math.atan2(v.z,v.x));ed=[];rs=sorted({round(pol(v.co)[0],4) for v in bm.verts});ly=bm.verts.layers.int.new('old')
for v in bm.verts:v[ly]=1
for e in bm.edges:
    (r0,a0),(r1,a1)=pol(e.verts[0].co),pol(e.verts[1].co);dd=abs((a1-a0+math.pi)%(2*math.pi)-math.pi)
    if abs(r0-r1)<.003 and .2<dd<1.3 and r0>.006 and abs(e.verts[0].co.y-e.verts[1].co.y)<.002:ed.append(e)
bmesh.ops.subdivide_edges(bm,edges=ed,cuts=3,use_grid_fill=True)
for v in bm.verts:
    q,a=pol(v.co);c=[x for x in rs if q-.0004<=x<=q*1.12+.0005]
    if c and v[ly]!=1 or (c and all(abs(q-x)>4e-4 for x in rs)):t=min(c,key=lambda x:abs(x-q*1.04));v.co.x=math.cos(a)*t;v.co.z=math.sin(a)*t
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
obj('torchbody',bm,(0,0,0),None,50)
root.rotation_euler=(0,0,math.pi)
# one draw per material for everything that never moves on its own
fr=bpy.data.objects['frame'];bpy.ops.object.select_all(action='DESELECT')
for n in['frame','tub_l','tub_r','pad_l','pad_r','back_l','back_r','clamp']:bpy.data.objects[n].select_set(True)
bpy.context.view_layer.objects.active=fr;bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=R+'assets/mdl/act_stroller.glb',export_format='GLB',export_yup=True,export_image_format='JPEG',export_jpeg_quality=80,export_apply=True,export_vertex_color='NONE',export_animations=False,export_extras=False)
print('KB',os.path.getsize(R+'assets/mdl/act_stroller.glb')//1024,'tris',sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
