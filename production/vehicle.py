# Original prototype. Dimensions in metres. +Y is forward.
import bpy, os, sys, math, time
from math import sin,cos,pi,sqrt,radians
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.max_bounces=5
scene.cycles.use_denoising=False
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.film_transparent=True
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=0.45
def mat(name,col,metal=0,rough=.3,emit=0,coat=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*col,1)
    m.use_nodes=True
    s=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',(*col,1)),('Metallic',metal),('Roughness',rough),('Coat Weight',coat),('Coat Roughness',.13),('Emission Color',(*col,1)),('Emission Strength',emit)]:
        s.inputs[k].default_value=v
    return m
white=mat('glacier',(.85,.843,.745),.34,.245,coat=.45)
black=mat('carbon',(.011,.015,.022),.38,.34)
rubber=mat('rubber',(.012,.014,.018),.04,.54)
void=mat('deep',(.001,.002,.004),.03,.48)
metal=mat('steel',(.17,.197,.21),.87,.27)
alloy=mat('aluminium',(.65,.66,.62),.85,.21)
orange=mat('solar',(.99,.099,.009),.27,.26,coat=.4)
gold=mat('anodised',(.68,.27,.045),.76,.25)
window=mat('obsidian',(.009,.025,.038),.58,.155,coat=.7)
red=mat('ruby',(.55,.003,.001),.35,.21,.48)
lamp=mat('led',(1,.009,.001),.15,.24,4.6)
ice=mat('xenon',(.65,.92,1),.04,.17,4)
blue=mat('flag',(.008,.48,.65),.29)
amber=mat('indicator',(.98,.125,.005),.11,.24,1.3)
# Batch shapes by material for fast scene creation
import collections
batches=collections.defaultdict(lambda:[[],[],[]])
def mesh(name,verts,faces,m,bev=0,smooth=False):
    vs,fs,ss=batches[(m,bev)]
    i=len(vs); vs.extend(verts); fs.extend([[i+j for j in f] for f in faces]); ss.extend([smooth]*len(faces))
def join():
    for (m,b),(vs,fs,ss) in batches.items():
        a=bpy.data.meshes.new(m.name); a.from_pydata(vs,[],fs); a.materials.append(m)
        ob=bpy.data.objects.new(m.name,a); scene.collection.objects.link(ob)
        a.update()
        for p,s in zip(a.polygons,ss):p.use_smooth=s
        if b:
            mod=ob.modifiers.new('Radius','BEVEL');mod.width=b;mod.segments=3;mod.limit_method='ANGLE';mod.angle_limit=.42;mod.harden_normals=True;mod.use_clamp_overlap=False
            normal=ob.modifiers.new('Finish','WEIGHTED_NORMAL');normal.keep_sharp=True
def prism(p,q,m,bev=0):
    n=len(p)
    mesh('',list(p)+list(q),[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,n+i) for i in range(n)],m,bev)
def box(c,d,m,b=.0,rot=(0,0,0)):
    from mathutils import Euler
    X,Y,Z=[k/2 for k in d]
    v=[]
    for z in (-Z,Z):
        for x,y in [(-X,-Y),(X,-Y),(X,Y),(-X,Y)]:
            v.append(tuple(Euler(rot).to_matrix()@Vector((x,y,z))+Vector(c)))
    prism(v[:4],v[4:],m,b)
def flat(p,z0,z1,m,b=0):
    prism([(x,y,z0) for x,y in p],[(x,y,z1) for x,y in p],m,b)
def side(p,x0,x1,m,b=0):
    prism([(x0,y,z) for y,z in p],[(x1,y,z) for y,z in p],m,b)
def rear(p,y0,y1,m,b=0):
    prism([(x,y0,z) for x,z in p],[(x,y1,z) for x,z in p],m,b)
def tube(a,b,r,m,n=12,r2=None):
    p=Vector(a);q=Vector(b);d=(q-p).normalized()
    l=d.orthogonal().normalized();u=d.cross(l).normalized()
    pts=[l*cos(i*2*pi/n)+u*sin(i*2*pi/n) for i in range(n)]
    prism([tuple(p+r*x) for x in pts],[tuple(q+(r if r2 is None else r2)*x) for x in pts],m)
def path(points,r,m):
    for a,b in zip(points,points[1:]):tube(a,b,r,m,8)
def ring(c,r,mi,m,ax='x',n=54,k=8):
    x,y,z=c;vs=[];fs=[]
    for i in range(n):
        t=i*2*pi/n
        for j in range(k):
            u=j*2*pi/k
            a=mi*sin(u);b=(r+mi*cos(u))*cos(t);d=(r+mi*cos(u))*sin(t)
            vs.append((x+a,y+b,z+d) if ax=='x' else (x+b,y+a,z+d))
            j1=(j+1)%k;i1=(i+1)%n
            fs.append((i*k+j,i1*k+j,i1*k+j1,i*k+j1))
    mesh('',vs,fs,m,0,True)
def patch(rows,m,sm=True):
    k=len(rows[0])
    mesh('',[v for row in rows for v in row],[(i*k+j,i*k+j+1,(i+1)*k+j+1,(i+1)*k+j) for i in range(len(rows)-1) for j in range(k-1)],m,0,sm)
fonts={}
def decal(s,c,size,m,where='rear',wide=1,italic=0):
    data=bpy.data.curves.new('mark','FONT');data.body=s;data.align_x='CENTER';data.align_y='CENTER'
    data.size=size;data.shear=italic;data.resolution_u=4
    if not fonts:fonts[1]=bpy.data.fonts.load('fonts/Montserrat_700Bold.ttf')
    data.font=fonts[1]
    ob=bpy.data.objects.new(s,data);ob.location=c;ob.scale.x=wide
    ob.rotation_euler={'rear':(pi/2,0,0),'side':(pi/2,0,pi/2),'top':(0,0,0),'left':(pi/2,0,-pi/2)}[where]
    data.materials.append(m);scene.collection.objects.link(ob)
def mix(a,b,f):return a+(b-a)*f
def span(a,b,n):return [mix(a,b,i/n) for i in range(n+1)]
# Chassis
box((0,0,.21),(1.60,4.32,.22),black,.05)
flat([(-.93,-2.39),(.93,-2.39),(1.065,-2.18),(1.065,2.15),(.84,2.49),(-.84,2.49),(-1.065,2.15),(-1.065,-2.18)],.088,.132,black,.014)
profile=[(-2.345,.98,.797,.768),(-2.22,1.085,.813,.8),(-1.95,1.13,.835,.814),(-1.44,1.145,.91,.827),(-1.13,1.137,.87,.81),(-.9,1.1,.776,.766),(-.64,1.042,.701,.735),(0,1.005,.658,.717),(.62,1.035,.663,.713),(.89,1.09,.71,.67),(1.22,1.112,.871,.624),(1.48,1.112,.901,.588),(1.82,1.108,.826,.525),(2.03,1.089,.668,.471),(2.3,.985,.492,.415),(2.429,.863,.428,.398)]
def prof(y,p=profile):
    for a,b in zip(p,p[1:]):
        if y<=b[0]:return [mix(v,w,(y-a[0])/(b[0]-a[0])) for v,w in zip(a[1:],b[1:])]
    return p[-1][1:]
def base(y):return .141 if min(abs(y-f) for f in (-1.455,1.435))>.445 else .393+sqrt(max(0,.445**2-min(abs(y-f) for f in (-1.455,1.435))**2))
def wing(y):
    w,h,c=prof(y)
    return max(h,base(y)+.052)
ys=sorted(set(span(-2.345,2.429,95)+[f+sg*.4451 for f in [-1.455,1.435] for sg in [-1,1]]+[f+sg*.44495 for f in [-1.455,1.435] for sg in [-1,1]]+[v[0] for v in profile]))
def deck(y,u,z=.0):
    w,h,c=prof(y);h=wing(y)
    return (w*u,y,c+(h-c)*max(0,min(1,(abs(u)-.47)/.392))**1.3+z)
for g in [-1,1]:
    def shell(y):
        w,h,c=prof(y);h=wing(y);b=base(y)
        return [deck(y,g*u) for u in (0,.39,.49,.61,.74,.863)]+[(g*w*.963,y,h-.009),(g*w*.998,y,h-.043),(g*w,y,mix(b,h-.045,.7)),(g*(w-.012),y,b)]
    for i in range(9):
        patch([shell(y)[i:i+2] for y in ys],white)
    for a,b,m in [(.258,.37,orange),(.222,.242,black)]:
        patch([[deck(y,g*u,.004) for u in (a,b)] for y in ys],m)
    # side sill and air intake
    side([(-.99,.115),(.99,.115),(.96,.213),(.58,.213),(-.64,.233),(-.85,.48)],g*.84,g*1.054,black,.009)
    side([(-.98,.131),(.984,.131),(.984,.161),(-.66,.164),(-.828,.336)],g*1.056,g*1.063,orange)
    side([(-.92,.273),(-.605,.243),(-.277,.605),(-.845,.61)],1.005*g,1.083*g,black,.013)
    side([(-.843,.307),(-.634,.269),(-.356,.558),(-.829,.559)],1.088*g,1.09*g,void)
    for j in range(4):box((g*1.095,-.765+j*.034,.34+.05*j),(.011,.168+j*.05,.013),metal,.002)
    side([(-.498,.22),(.977,.22),(.89,.553),(-.207,.588)],.926*g,1.033*g,white,.009)
    side([(-.5,.232),(.98,.232),(.98,.29),(-.435,.29)],1.034*g,1.042*g,orange)
    decal('07',(g*1.04,-.002,.435),.32,black,'side' if g>0 else 'left',1.17,.22)
    decal('M R    /    D Y N A M I C S',(g*1.044,.565,.445),.049,black,'side' if g>0 else 'left',.94,.24)
    decal('VECTOR   //   KZ',(g*1.044,.565,.366),.065,black,'side' if g>0 else 'left',1.22,.18)
    # flared wheel lips
    for fy in [-1.455,1.435]:
        def arch(t,r,add):
            y=fy+r*cos(t)
            return (g*(prof(y)[0]+add),y,.393+r*sin(t))
        ts=span(0,pi,58)
        for r1,r2,add,m in [(.429,.463,.009,black),(.449,.461,.012,orange),(.464,.487,.008,white)]:
            patch([[arch(t,r1,add),arch(t,r2,add)] for t in ts],m)
        for t in (0,pi):
            a=arch(t,.446,.009)
            box((a[0],a[1],.273),(.024,.033,.252),black,.004)
        for t in span(.22,2.91,8):
            a=arch(t,.47,.018)
            tube(a,(a[0]+g*.006,*a[1:]),.009,metal,6)
    # louvres on front arches
    for j in range(6):
        y=1.287+j*.062;z=wing(y)+.006
        box((g*.977,y,z),(.156,.037,.009),black,.003,(.047,0,-g*.095))
# rear deck vents
for i in range(10):
    y=-2.251+i*.068
    h=prof(y)[-1]
    box((0,y,h+.002),(1.003,.066,.019),void,.003)
    box((0,y+.005,h+.017),(.971,.045,.021),black,.004,(-.21,0,0))
    for g in [-1,1]:
        box((g*.423,y,h+.025),(.019,.073,.018),metal,.002)
# Canopy glass and roof
can=[(-1.786,.68,.836,.821),(-1.474,.752,1.003,.824),(-1.08,.776,1.194,.82),(-.759,.787,1.293,.781),(-.4,.787,1.325,.75),(-.02,.791,1.316,.739),(.223,.803,1.266,.727),(.60,.84,1.124,.721),(1.24,.865,.742,.653),(1.344,.838,.626,.627)]
def glass(y,u,offset=0):
    w,h,c=prof(y,can)
    return (w*u,y,h+(c-h)*abs(u)**4+offset)
for g in [-1,1]:
    patch([[glass(y,g*u) for u in span(0,1,26)] for y in span(-1.786,1.344,54)],window)
    patch([[glass(y,g*u,.012) for u in span(.675,.789,6)] for y in span(-1.753,1.264,28)],white)
    patch([[glass(y,g*u,.014) for u in span(.787,.82,3)] for y in span(-1.67,1.248,28)],orange)
    patch([[glass(y,g*u,.014) for u in span(.803,1.016,12)] for y in span(-1.71,-.787,10)],white)
    patch([[glass(y,g*u,.017) for u in span(.786,1,10)] for y in [-.873,-.828]],black)
    path([glass(y,g,.004) for y in span(-1.686,1.261,19)],.019,black)
    path([glass(y,g*.796,.006) for y in span(-1.697,1.224,16)],.013,white)
    tube((g*.819,.648,.77),(g*1.065,.608,.94),.026,black)
    box((g*1.074,.62,.945),(.234,.168,.099),black,.033)
    box((g*1.081,.64,.973),(.231,.141,.068),orange,.027)
    box((g*1.071,.532,.944),(.184,.007,.052),alloy,.003)
    for y in [-1.52,-1.426,-1.332,-1.238,-1.144,-1.05]:
        path([glass(y,g*u,.02) for u in span(0,.668,11)],.023,black)
patch([[glass(y,u,.014) for u in span(-.71,.71,30)] for y in span(-.842,.184,21)],white)
patch([[glass(y,u,.017) for u in span(-.218,.218,8)] for y in span(-.842,.184,18)],orange)
box((0,-.475,1.336),(.304,.698,.081),black,.029,(.035,0,0))
box((0,-.232,1.388),(.32,.329,.035),white,.017,(.03,0,0))
# nose cap
box((0,2.366,.26),(1.735,.125,.269),black,.04)
for s in [-1,1]:
    box((s*.698,2.405,.368),(.375,.045,.062),ice,.016)
    box((s*.68,2.396,.177),(.459,.13,.088),orange,.013)

# rear
rear([(-1.03,.284),(-1.083,.563),(-.99,.775),(.99,.775),(1.083,.563),(1.03,.284),(.721,.17),(-.721,.17)],-2.207,-2.341,black,.018)
box((0,-2.343,.602),(1.998,.042,.306),void,.02)
box((0,-2.368,.757),(1.966,.044,.056),white,.011)
box((0,-2.388,.73),(1.987,.05,.027),black,.005)
box((0,-2.37,.641),(1.966,.028,.139),red,.009)
box((0,-2.392,.69),(1.94,.016,.019),lamp,.005)
box((0,-2.391,.603),(1.91,.013,.014),lamp,.004)
box((0,-2.397,.646),(.937,.01,.057),black,.004)
decal('A  S  T  R  A     / /     0  7',(0,-2.405,.65),.052,alloy,'rear',1.38,.18)
# registration plate
box((0,-2.368,.42),(.533,.041,.162),metal,.012)
box((0,-2.394,.42),(.513,.017,.14),white,.008)
box((-.218,-2.406,.42),(.067,.008,.133),blue,.003)
decal('KZ',(-.219,-2.412,.396),.037,white)
decal('MUSA',(.031,-2.405,.424),.133,void,'rear',1.01)
for g in [-1,1]:
    for i in range(15):
        box((g*(.52+.03*i),-2.393,.645),(.009,.014,.058),lamp,.001,(0,g*-.36,0))
    for i in range(7):
        box((g*(.708+.037*i),-2.381,.414),(.021,.026,.176),metal,.003,(.14,g*-.29,0))
    box((g*1.001,-2.296,.494),(.119,.157,.464),white,.031,(0,g*.114,0))
    box((g*.99,-2.365,.472),(.091,.036,.361),orange,.01,(0,g*.114,0))
    for i in range(3):
        box((g*1.022,-2.378,.567+.036*i),(.038,.02,.018),lamp,.002)
    for j in [0,1]:
        x=g*(.391+.182*j)
        tube((x,-2.36,.401),(x,-2.465,.401),.096,metal,40,.087)
        tube((x,-2.463,.401),(x,-2.47,.401),.079,void,40)
        ring((x,-2.473,.401),.083,.007,alloy,'y')
        ring((x,-2.476,.401),.055,.005,red,'y')
    box((g*.779,-2.382,.273),(.409,.069,.043),white,.005)
    box((g*.814,-2.343,.233),(.435,.119,.04),orange,.006)
    box((g*.252,-2.425,.245),(.457,.037,.018),orange,.004)
    for i in range(5):
        x=g*(.125+i*.129)
        side([(-2.493,.081),(-2.479,.233),(-2.29,.275),(-1.81,.157),(-1.915,.066)],x-.014,x+.014,black,.006)
    for j in range(5):
        box((g*.488,-2.355,.498+j*.012),(.393,.03,.006),metal)
# rear aerofoil
for g in [-1,1]:
    x=g*.689
    side([(-2.317,.791),(-2.079,.803),(-1.874,1.004),(-1.933,1.17),(-2.087,1.17),(-2.087,1.036)],x-.026,x+.026,black,.006)
    tube((x,-2.238,.775),(g*.823,-2.249,1.187),.021,metal)
    box((x,-2.225,.821),(.142,.176,.065),black,.014)
    for j in range(3):
        tube((x+.032,-2.176+j*.065,.849+j*.063),(x+.037,-2.176+j*.065,.849+j*.063),.012,alloy,8)
    x=g*1.136
    side([(-2.409,1.042),(-1.987,1.036),(-1.8,1.168),(-1.829,1.222),(-2.38,1.307)],x-.021,x+.021,black,.009)
    side([(-2.39,1.096),(-2.065,1.09),(-1.921,1.182),(-2.39,1.258)],x-.024,x+.024,orange,.002)
    decal('07',(x+g*.028,-2.219,1.17),.129,white,'side' if g>0 else 'left',1.09,.22)
box((0,-2.109,1.188),(2.249,.452,.059),black,.016,(-.127,0,0))
box((0,-2.321,1.229),(2.233,.06,.052),orange,.009,(-.14,0,0))
box((0,-2.352,1.259),(2.245,.017,.036),black,.004)
for x in [-.849,-.749,.749,.849]:
    box((x,-2.105,1.219),(.049,.397,.008),white,.001,(-.127,0,.187))
# Wheels
for g in [-1,1]:
    for y in (-1.455,1.435):
        z=.397
        def disk(a,b,r,m,nn=56):tube((g*a,y,z),(g*b,y,z),r,m,nn)
        disk(.755,1.091,.362,rubber)
        ring((g*1.067,y,z),.359,.039,rubber)
        ring((g*.774,y,z),.359,.039,rubber)
        disk(.775,1.067,.398,rubber,80)
        for xx in span(.809,1.04,4):ring((g*xx,y,z),.397,.004,void)
        disk(1.073,1.106,.342,rubber)
        ring((g*1.106,y,z),.327,.0035,black)
        ring((g*1.104,y,z),.307,.008,alloy)
        disk(1.095,1.109,.303,void)
        disk(1.109,1.115,.251,metal)
        ring((g*1.115,y,z),.222,.014,black)
        box((g*1.123,y+.178,z),(.021,.083,.24),orange,.01)
        def pt(t,r):return (y+cos(t)*r,z+sin(t)*r)
        for i in range(12):
            t=i*pi/6
            side([pt(t-.075,.058),pt(t-.005,.291),pt(t+.17,.30),pt(t+.236,.043)],g*1.121,g*1.145,black,.005)
            side([pt(t+.07,.109),pt(t+.089,.294),pt(t+.144,.30),pt(t+.163,.084)],g*1.145,g*1.15,alloy,.002)
            a,b=pt(t,.266)
            tube((g*1.146,a,b),(g*1.154,a,b),.008,metal,6)
        ring((g*1.136,y,z),.293,.012,black)
        ring((g*1.148,y,z),.29,.005,orange)
        disk(1.129,1.154,.091,metal)
        disk(1.152,1.17,.059,gold,6)
        disk(1.169,1.176,.039,black,10)
        for j in [-1,1]:
            for k in range(3):
                t=j*1.57-.34+k*.155; a,b=pt(t,.352)
                box((g*1.111,a,b),(.008,.041,.019),white,.001,(t+pi/2,0,0))
            a,b=pt(j*1.57+.241,.355)
            decal('GRID',(g*1.112,a,b),.029,white,'side' if g>0 else 'left',.81)
# intake core and running lights
box((0,2.421,.28),(1.708,.054,.224),void,.018)
for x in span(-.434,.434,16):
    box((x,2.454,.268),(.014,.021,.156),metal,.003,(0,x*.75,0))
for j in range(5):
    box((0,2.465,.203+.03*j),(.846,.01,.007),black,.002)
box((0,2.459,.37),(.195,.026,.041),black,.008)
for g in [-1,1]:
    box((g*.474,2.444,.273),(.046,.07,.231),white,.008,(0,g*-.288,0))
    box((g*.74,2.457,.363),(.44,.063,.09),black,.014)
    box((g*.72,2.466,.231),(.378,.04,.107),void,.004)
    for j in range(4):
        box((g*.714,2.489,.205+.022*j),(.319,.009,.009),metal,.002)
    for j in range(2):
        box((g*.73,2.495,.348+.029*j),(.37,.009,.014),ice,.003)
    for k in range(3):
        box((g*(.674+.107*k),2.497,.362),(.019,.014,.061),black,.002,(0,.36*g,0))
    box((g*.936,2.49,.36),(.015,.015,.051),amber,.002)
    box((g*.75,2.496,.148),(.504,.054,.034),orange,.009)
    box((g*.583,2.035,prof(2.035)[-1]+.036),(.061,.235,.022),black,.006,(-.187,-.17*g,0))
    for k in range(5):
        y=1.49+k*.072
        box((g*.137,y,prof(y)[-1]+.008),(.216,.047,.021),black,.003,(-.18,0,0))
    for i in range(4):
        y=-2.17+i*.041;h=wing(y)
        box((g*1.106,y,.484),(.009,.017,.083),black,.003,(-.34,0,0))
join()
def aim(o,c):o.rotation_euler=(Vector(c)-o.location).to_track_quat('-Z','Y').to_euler()
def panel(p,target,power,col,w,h):
    data=bpy.data.lights.new('softbox','AREA');data.energy=power;data.shape='RECTANGLE';data.size=w;data.size_y=h;data.color=col
    ob=bpy.data.objects.new('softbox',data);scene.collection.objects.link(ob);ob.location=p;aim(ob,target)
# twilight studio
world=bpy.data.worlds.new('Sky');scene.world=world;world.use_nodes=True
nt=world.node_tree
bg=nt.nodes.get('Background')
coord=nt.nodes.new('ShaderNodeTexCoord');separate=nt.nodes.new('ShaderNodeSeparateXYZ')
nt.links.new(coord.outputs['Normal'],separate.inputs[0])
maprange=nt.nodes.new('ShaderNodeMapRange');maprange.inputs[1].default_value=-1;maprange.inputs[2].default_value=1
nt.links.new(separate.outputs['Z'],maprange.inputs[0])
ramp=nt.nodes.new('ShaderNodeValToRGB');r=ramp.color_ramp
r.elements[0].color=(.047,.144,.28,1);r.elements[1].color=(.018,.022,.045,1)
for t,c in [(.29,(.41,.658,.9)),(.445,(.98,.901,.679)),(.489,(1.86,.721,.312)),(.499,(.037,.045,.06)),(.56,(.065,.079,.098))]:
    el=r.elements.new(t);el.color=(*c,1)
nt.links.new(maprange.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],bg.inputs[0])
bg.inputs[1].default_value=.66
panel((1,2.2,5),(0,0,.35),355,(1,.838,.687),5.5,3.3)
panel((-.45,6,1.3),(0,0,.54),725,(1,.461,.16),5,.65)
panel((-4.1,-.29,2.41),(0,-1,.71),515,(1,.568,.255),1,6)
panel((4,-2,2.9),(0,0,.33),260,(.57,.781,1),5,.85)
panel((.6,-5,1.69),(0,-2,.38),105,(.55,.755,1),4,.72)
panel((3.9,2,1.33),(0,0,.33),173,(1,.613,.345),3.5,.359)
camdata=bpy.data.cameras.new('camera');cam=bpy.data.objects.new('camera',camdata);scene.collection.objects.link(cam);scene.camera=cam
def photo(name,yaw,el,dist,targetZ,focal,width,height,samples,ycenter=0):
    yaw=radians(yaw);cam.location=(dist*sin(yaw),-dist*cos(yaw)+ycenter,el)
    aim(cam,(0,ycenter,targetZ))
    camdata.lens=focal
    scene.render.resolution_x=width
    scene.render.resolution_y=height
    scene.cycles.samples=samples
    scene.render.filepath=os.path.abspath('render/'+name+'.png')
    bpy.ops.render.render(write_still=True)
args=sys.argv[sys.argv.index('--')+1:]
if 'test' in args:
    photo('test',42,1.49,8.33,.645,50,1100,574,6,-.32)
    photo('rear',0,1.68,6.49,.64,52,580,422,5,-1)
if 'front' in args:
    photo('front',145,1.7,8.64,.645,50,960,490,6,.29)
if 'save' in args:
    cam.location=(5.68,-6.55,1.49);aim(cam,(0,-.32,.645));camdata.lens=50
    scene.render.resolution_x=1740;scene.render.resolution_y=906
    scene.render.filepath='//render/Astra.png'
    scene.cycles.samples=32
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Astra.blend'))
def paint(mat,color,met,rgh):
    n=mat.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=(*color,1)
    n.inputs['Metallic'].default_value=met
    n.inputs['Roughness'].default_value=rgh
    mat.diffuse_color=(*color,1)
if 'prod' in args:
    for i in range(3):
        if i==1:
            paint(white,(.029,.052,.085),.54,.24)
            paint(orange,(.03,.795,.974),.35,.24)
        if i==2:
            paint(white,(.98,.509,.009),.38,.214)
            paint(orange,(.058,.044,.063),.54,.24)
        pre=str(i)+'_'
        photo(pre+'hero',42,1.49,8.33,.645,50,2000,1044,30,-.32)
        for angle in [0]+[n for n in range(-24,25,3) if n]:
            photo(pre+'car'+str(angle),angle,2,7.6,.64,49,552,396,13,-1)
        for j in range(48):
            photo(pre+'spin'+str(j),j*7.5,1.77,8.46,.645,51,960,480,10,-.075*cos(radians(j*7.5)))
