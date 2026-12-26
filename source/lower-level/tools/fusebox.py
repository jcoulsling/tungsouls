# Fuse box: housing and door are Polyfork's "meter-box" (CC BY 4.0), front cut open. Fuses, clips, bus bars, lever and wiring are built here,
# because no fuse box model was reachable. Blender axes: x right, z up, front is -y.
import bpy,bmesh,math,random
from mathutils import Vector,Matrix
R='/home/claude/garage/';random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context.scene.collection
def mat(n,c,r,m=0,e=None):
    x=bpy.data.materials.new(n);x.use_nodes=True;b=x.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    if e:b.inputs['Emission Color'].default_value=(*e,1);b.inputs['Emission Strength'].default_value=1
    return x
CER=mat('f_ceramic',(.55,.52,.44),.35);BR=mat('f_brass',(.42,.27,.08),.42,.9);CU=mat('f_copper',(.62,.23,.09),.35,.95);PL=mat('f_plate',(.085,.09,.085),.62,.5);BK=mat('f_bakelite',(.035,.026,.022),.4);RED=mat('f_red',(.33,.025,.018),.45);TAPE=mat('f_tape',(.012,.012,.013),.5)
W=[mat('w_'+n,c,.5) for n,c in(('red',(.36,.03,.02)),('yel',(.42,.27,.03)),('blu',(.03,.07,.2)),('blk',(.02,.02,.02)),('grn',(.03,.13,.05)))]
GL=mat('f_glow',(.9,.45,.08),.4,0,(1,.5,.1));GLS=mat('f_tube',(.02,.022,.02),.15);MK=mat('f_mark',(.75,.72,.62),.5)
bpy.ops.import_scene.gltf(filepath=R+'raw/pf/meter-box-1e6e42.glb')
def keep(src,name,piv,cut=None):
    o=bpy.data.objects[src];me=o.data.copy();me.transform(Matrix.Translation(-Vector(piv))@o.matrix_world)
    if cut:
        bm=bmesh.new();bm.from_mesh(me);print(name,'cut',sum(1 for f in bm.faces if cut(f)));bmesh.ops.delete(bm,geom=[f for f in bm.faces if cut(f)],context='FACES');bm.to_mesh(me);bm.free()
    n=bpy.data.objects.new(name,me);n.location=piv;C.objects.link(n);return n
for f in bpy.data.objects['cabinet'].data.polygons:
    o=bpy.data.objects['cabinet'];c=o.matrix_world@f.center;n=(o.matrix_world.to_3x3()@f.normal)
    if n.y<-.7 and f.area>.002:print('front face',[round(v,3) for v in c],round(f.area,4))
body=keep('cabinet','fb_body',(0,0,0),lambda f:-.079<f.calc_center_median().y<.004 and abs(f.calc_center_median().x)<.2 and .05<f.calc_center_median().z<.59 and not(f.calc_center_median().z<.075))
door=keep('door-panel','fb_door',(.234,-.089,0))
for n in [o for o in bpy.data.objects if not o.name.startswith('fb_')]:bpy.data.objects.remove(n)
class P:
    def __init__(s,name,piv=(0,0,0)):s.bm=bmesh.new();s.n=name;s.m=[];s.p=Vector(piv)
    def mi(s,m):
        if m not in s.m:s.m.append(m)
        return s.m.index(m)
    def add(s,fn,m):
        k=len(s.bm.faces);fn(s.bm);s.bm.faces.ensure_lookup_table()
        for f in s.bm.faces[k:]:f.material_index=s.mi(m);f.smooth=True
    def box(s,c,d,m,bev=.0015):
        def f(bm):
            t=bmesh.new();bmesh.ops.create_cube(t,size=1,matrix=Matrix.Translation(c)@Matrix.Diagonal((*d,1)));
            if bev:bmesh.ops.bevel(t,geom=t.edges[:],offset=bev,segments=2,profile=.5,affect='EDGES')
            q=bpy.data.meshes.new('t');t.to_mesh(q);t.free();bm.from_mesh(q)
        s.add(f,m)
    def cyl(s,c,r,h,m,ax='z',n=16,r2=None):
        q={'z':Matrix(),'y':Matrix.Rotation(math.pi/2,4,'X'),'x':Matrix.Rotation(math.pi/2,4,'Y')}[ax]
        def f(bm):
            t=bmesh.new();bmesh.ops.create_cone(t,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h,matrix=Matrix.Translation(c)@q);e=[e for e in t.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>1];bmesh.ops.bevel(t,geom=e,offset=min(.0012,r*.2),segments=1,affect='EDGES');g=bpy.data.meshes.new('t');t.to_mesh(g);t.free();bm.from_mesh(g)
        s.add(f,m)
    def wire(s,pts,r,m,res=7):
        cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=2;cu.resolution_u=res;cu.use_fill_caps=True;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
        for b,p in zip(sp.bezier_points,pts):b.co=p;b.handle_left_type=b.handle_right_type='AUTO'
        o=bpy.data.objects.new('c',cu);C.objects.link(o);bpy.context.view_layer.update();q=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
        s.add(lambda bm:bm.from_mesh(q),m)
    def out(s):
        for v in s.bm.verts:v.co-=s.p
        me=bpy.data.meshes.new(s.n);s.bm.to_mesh(me);s.bm.free()
        for m in s.m:me.materials.append(m)
        me.set_sharp_from_angle(angle=math.radians(42));o=bpy.data.objects.new(s.n,me);o.location=s.p;C.objects.link(o);print(s.n,len(me.polygons));return o
AMPS=[10,15,20,25,30,40];X=[-.082+i*.05 for i in range(6)];Y0=-.010;Z0=.26
hh=lambda a:.055+.105*a/40
g=P('fb_guts');g.box((0,Y0+.012,.335),(.44,.008,.52),PL)
for x in(-.2,.2):
    for z in(.095,.575):g.cyl((x,Y0+.004,z),.006,.008,BR,'y',8)
g.box((.043,Y0-.004,Z0-.012),(.30,.012,.016),CU);g.box((.043,Y0+.002,.475),(.30,.008,.012),BR)      # bus bar below, terminal strip above
for i,(a,x) in enumerate(zip(AMPS,X)):
    h=hh(a)
    for z in(Z0+.008,Z0+h-.008):
        g.box((x,Y0-.006,z),(.026,.018,.010),BK);g.box((x-.0125,Y0-.020,z),(.002,.022,.010),BR,.0005);g.box((x+.0125,Y0-.020,z),(.002,.022,.010),BR,.0005)
    g.cyl((x,Y0-.004,.475),.005,.010,BR,'y',8);g.wire([(x,Y0-.006,Z0+h),(x+.004,Y0-.020,Z0+h+.02),(x-.003,Y0-.016,.45),(x,Y0-.008,.475)],.0028,W[(i*2+1)%5]);  # fuse to strip
    k=(i-2.5)/2.5;g.wire([(x,Y0-.008,.478),(x*.9,Y0-.028,.515),(-.02+k*.028,Y0-.030+abs(k)*.008,.555),(-.02+k*.022,Y0-.012,.62)],.0034,W[i%5])
g.wire([(-.18,Y0-.004,.11),(-.12,Y0-.022,.14),(-.13,Y0-.02,.2),(-.165,Y0-.01,.235)],.003,W[3]);g.wire([(-.10,Y0-.01,Z0-.012),(-.14,Y0-.03,.2),(-.10,Y0-.024,.13),(.03,Y0-.012,.125)],.0042,W[2]);g.wire([(.17,Y0-.01,Z0-.012),(.205,Y0-.03,.2),(.19,Y0-.022,.12),(.15,Y0-.012,.115)],.0042,W[4])
g.box((.09,Y0-.012,.135),(.13,.03,.075),BK,.004);g.box((.09,Y0-.029,.135),(.022,.004,.06),PL,.001)       # main switch block
g.box((-.165,Y0-.006,.39),(.040,.020,.33),BK,.004);g.cyl((-.165,Y0-.020,.39),.0125,.30,GLS,'z',16)         # load gauge
for z in(.24,.54):g.cyl((-.165,Y0-.020,z),.0155,.014,BR,'z',16)
zt=.245+.29*75/140
for sx in(-1,1):g.box((-.165+sx*.021,Y0-.020,zt),(.014,.008,.004),MK,.0008)
g.out()
f=P('fb_fill',(-.165,Y0-.022,.245));f.cyl((-.165,Y0-.022,.39),.0135,.29,GL,'z',16);f.out()
for i,(a,x) in enumerate(zip(AMPS,X)):
    h=hh(a);p=P(f'fb_f{i}',(x,Y0-.022,Z0));r=.0085+.0025*a/40;p.cyl((x,Y0-.022,Z0+h/2),r,h-.026,CER,'z',18)
    for z in(Z0+.008,Z0+h-.008):p.cyl((x,Y0-.022,z),r+.0012,.016,BR,'z',18)
    p.cyl((x,Y0-.022,Z0+h/2),r+.0006,.008,W[(i*2)%5],'z',18);p.out()
l=P('fb_lever',(.09,Y0-.026,.135));l.box((.09,Y0-.05,.135),(.012,.05,.012),PL,.002);l.box((.09,Y0-.082,.135),(.062,.020,.022),RED,.006);l.out()
# the feed: comes in at the top right, should reach the copper bar. Torn: both ends spring out of the box.
A=[(.205,Y0-.004,.60),(.207,Y0-.03,.55)];B=[(.196,Y0-.012,Z0-.012),(.212,Y0-.032,Z0+.03)]
b=P('fb_torn');e1=Vector((.150,Y0-.235,.455));e2=Vector((.232,Y0-.200,.335))
b.wire(A+[(.196,Y0-.10,.515),(.175,Y0-.17,.50),tuple(e1)],.0072,W[0],10);b.wire(B+[(.226,Y0-.09,Z0+.068),(.236,Y0-.15,Z0+.066),tuple(e2)],.0072,W[0],10)
for e,d in((e1,Vector((-.5,-.6,-.62))),(e2,Vector((-.12,-.75,.35)))):
    d.normalize();s=d.cross(Vector((0,0,1))).normalized();u=d.cross(s)
    b.wire([tuple(e-d*.004),tuple(e+d*.008)],.0056,CU,2)
    for k in range(11):
        t=k*2.399;q=.35+.65*random.random();o=(s*math.cos(t)+u*math.sin(t));b.wire([tuple(e+o*.003),tuple(e+d*.016+o*.006*q),tuple(e+d*(.026+.014*random.random())+o*.017*q)],.0008,CU,4)
b.out()
m=P('fb_join');mid=Vector((.224,Y0-.085,.43));path=A+[(.220,Y0-.065,.50),tuple(mid),(.222,Y0-.070,.35)]+B[::-1];m.wire(path,.0072,W[0],10);m.out()
t=P('fb_tape',tuple(mid));d=Vector((0,-.03,1)).normalized()
for k in range(9):
    c=mid+d*((k-4)*.0092);t.add(lambda bm,c=c,k=k:bmesh.ops.create_cone(bm,cap_ends=True,segments=14,radius1=.0098+.0012*(k%2),radius2=.0104,depth=.0125,matrix=Matrix.Translation(c)@Matrix.Rotation(.16*(1 if k%2 else -.7),4,'Y')),TAPE)
t.wire([tuple(mid+Vector((.009,-.004,.01))),tuple(mid+Vector((.018,-.016,.004))),tuple(mid+Vector((.017,-.028,-.012)))],.0028,TAPE,4);t.out()
bpy.ops.export_scene.gltf(filepath=R+'assets/mdl/fusebox.glb',export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_animations=False)
