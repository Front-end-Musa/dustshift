# Generates the compact geometry stream for the live model view.
# Run from this directory with blender -b --python mesh.py
from pathlib import Path
import struct
from array import array
src=Path("vehicle.py").read_text()
src=src[:src.index("\njoin()\n")]
src=src.replace("batches[(m,bev)]","batches[(assembly,m)]")
markers=[
 ('# Chassis',0),
 ('profile=[(',1),
 ('    # side sill',7),
 ('    # flared wheel lips',1),
 ('# rear deck vents',1),
 ('# Canopy glass',2),
 ('# nose cap',3),
 ('# rear\n',4),
 ('# rear aerofoil',5),
 ('# Wheels',6),
 ('# intake core',3)]
for where,n in markers:
    space=' '*(len(where)-len(where.lstrip()))
    src=src.replace(where,space+"assembly="+str(n)+"\n"+where)
exec(src)
# Extra frame details for the open assembly view.
assembly=0
for y in [-1.455,1.435]:
    tube((-.994,y,.397),(.994,y,.397),.054,alloy,20)
    box((0,y,.41),(.53,.313,.283),metal)
    for l in (-1,1):
        for d in (-1,1):tube((l*.576,y+d*.437,.24),(l*.895,y,.385),.029,alloy)
        tube((l*.622,y,.49),(l*.946,y,.397),.063,black,18)
        tube((l*.635,y,.315),(l*.7,y,.573),.033,orange,10)
for d in (-1,1):
    tube((d*.704,-1.9,.476),(d*.704,1.9,.41),.059,metal)
    tube((d*.704,1.24,.42),(d*.28,2.036,.389),.049,orange)
    tube((d*.704,-1.26,.42),(d*.25,-2.081,.329),.049,metal)
    box((d*.641,.038,.409),(.099,1.86,.241),black)
    for j in range(8):
        box((d*.307,j*.186-.611,.375),(.511,.171,.153),metal)
        box((d*.307,j*.186-.611,.459),(.436,.114,.018),black)
        box((d*.307,j*.186-.611,.47),(.273,.019,.007),orange)
    for j in range(5):
        box((d*.27,-1.772+j*.155,.506),(.277,.103,.212),metal)
box((0,.027,.475),(.117,2.68,.156),orange)
box((0,-1.465,.632),(.414,.829,.089),black)
for j in range(8):box((0,-1.782+j*.085,.692),(.298,.045,.05),alloy)

mats=[white,black,rubber,void,metal,alloy,orange,gold,window,red,lamp,ice,blue,amber]
pts=[];tris=[];info={};keys={}
for (j,m),(vs,fs,_) in batches.items():
    a=bpy.data.meshes.new('batch')
    a.from_pydata(vs,[],fs)
    a.calc_loop_triangles()
    for f in a.loop_triangles:
        if f.area<.0000004:continue
        inds=[]
        coord=[a.vertices[i].co for i in f.vertices]
        left=1 if sum(v.x for v in coord)>0 else -1
        front=1 if sum(v.y for v in coord)>0 else -1
        for v in coord:
            k=j
            if j==6:k=6+(1 if left>0 else 0)+(2 if front>0 else 0)
            if j==7:k=10+(1 if left>0 else 0)
            key=tuple(round(x*4000) for x in v)+(k,)
            if key not in keys:
                keys[key]=len(pts);pts.append(key)
            inds.append(keys[key])
        if len(set(inds))==3:tris.append((*inds,mats.index(m),j))
    bpy.data.meshes.remove(a)
print(len(pts),"vertices",len(tris),"triangles")
assert len(pts)<65536
with open("../assets/astra.bin","wb") as bin:
    bin.write(struct.pack("<II",len(pts),len(tris)))
    for v in pts:bin.write(struct.pack("<4h",*v))
    for f in tris:bin.write(struct.pack("<HHHBB",*f))
