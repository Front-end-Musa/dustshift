// Software rasteriser for the assembly viewer. The mesh data is quantised to 0.25 mm.
const units=['Frame & powertrain','Bodywork','Canopy','Front assembly','Rear assembly','Rear wing','Wheels','Side intakes'];
const separation=[
 [0,0,-.76],[0,0,.16],[0,.08,1.34],[0,1.04,0],[0,-1.095,-.18],[0,-.715,1.042],
 [-1.03,-.13,-.39],[1.03,-.13,-.39],[-1.03,.13,-.39],[1.03,.13,-.39],[-1.212,0,-.162],[1.212,0,-.162]
];
class Model{
 constructor(bytes){
  let dims=new Uint32Array(bytes,0,2);
  this.vcount=dims[0];this.fcount=dims[1];
  this.verts=new Int16Array(bytes,8,this.vcount*4);
  this.faces=new Uint16Array(bytes,8+this.vcount*8,this.fcount*4);
  this.rotated=new Float32Array(this.vcount*3);
  this.yaw=.872;this.pitch=.403;this.amount=0;this.zoom=1;
  this.id=-1;this.width=0;this.height=0;this.spin=false;
  this.scratch=new Float32Array(9);this.colorId=-1;
 }
 pixels(w,h){
  if(this.width!==w||this.height!==h){
   this.width=w;this.height=h;
   this.z=new Float32Array(w*h);this.parts=new Uint8Array(w*h);
   this.out=new Uint32Array(w*h);
  }
  this.z.fill(-50000);this.out.fill(0);this.parts.fill(255)
 }
 materials(index){
  if(this.colorId===index)return;
  this.colorId=index;
  this.paints=new Uint32Array(16*64);
  let main=['#e6e7dc','#394c64','#ffa836'][index],trim=['#ff6228','#35faff','#332d36'][index];
  let colors=[main,'#232d3d','#253143','#0f1e29','#718399','#bbd0d2',trim,'#d49644','#173347','#f4432a','#ff4436','#c3ffff','#32bacf','#ff7933','#ea5e2f','#304553'];
  for(let k=0;k<colors.length;k++){
    let [r,m,b]=rgb(colors[k]);
    for(let l=0;l<64;l++){
      let z=l/63,light=[10,11,13,14].includes(k)?1:.39+z*.745;
      let spec=pow(z,9)*([4,5,8].includes(k)?89:k===2?9:28);
      const channel=c=>clamp((c*light+spec)|0,0,255);
      this.paints[k*64+l]=(255<<24)|((clamp(channel(b)+Math.floor(19*(1-z)),0,255))<<16)|(clamp(channel(m)+5,0,255)<<8)|channel(r)
    }
  }
 }
 render(width,height,paintIndex){
  this.pixels(width,height);this.materials(paintIndex);
  const solo=this.isolate&&this.id>=0;
  const amount=solo?0:this.amount,theta=this.yaw,phi=this.pitch,ca=cos(theta),sa=sin(theta),cp=cos(phi),sp=sin(phi);
  const v=this.verts,pts=this.rotated,faces=this.faces,buffer=this.z,dst=this.out,part=this.parts,table=this.paints;
  const scale=(solo?[1.03,1,1.43,1.94,1.84,1.92,1,2.07][this.id]:1)*min(width/(5.998+amount*2.366),height/(4.34+amount*2.69))*this.zoom;
  const centerX=width*.5,centerY=height*.5;
  const a=solo?[.336,.553,1.01,.3,.457,1.079,.411,.357][this.id]:.694+.344*amount;
  const offY=solo?[0,0,-.19,2.22,-2.38,-2.08,0,0][this.id]:0;
  for(let i=0,j=0;i<v.length;i+=4,j+=3){
    let e=separation[v[i+3]],x=v[i]*.00025+e[0]*amount,y=v[i+1]*.00025+e[1]*amount-offY,z=v[i+2]*.00025+e[2]*amount-a;
    let d=sa*x-ca*y;
    pts[j]=centerX+scale*(ca*x+sa*y);
    pts[j+1]=centerY-scale*(z*cp-d*sp);
    pts[j+2]=scale*(z*sp+d*cp)
  }
  const selected=this.id;
  for(let i=0;i<faces.length;i+=4){
   let p=faces[i]*3,q=faces[i+1]*3,r=faces[i+2]*3,m=faces[i+3]&255,id=faces[i+3]>>8;
   if(solo&&id!==this.id)continue;
   if(pts[p+1]>pts[q+1]){let tmp=p;p=q;q=tmp}
   if(pts[q+1]>pts[r+1]){let tmp=r;r=q;q=tmp}
   if(pts[p+1]>pts[q+1]){let tmp=p;p=q;q=tmp}
   let px=pts[p],py=pts[p+1],pz=pts[p+2],qx=pts[q],qy=pts[q+1],qz=pts[q+2],rx=pts[r],ry=pts[r+1],rz=pts[r+2];
   const start=max(0,Math.ceil(py)),end=min(height,Math.ceil(ry));
   if(end<=start)continue;
   let dx=qx-px,dy=qy-py,dz=qz-pz,ex=rx-px,ey=ry-py,ez=rz-pz;
   let area=dx*ey-dy*ex;
   if(abs(area)<.00008)continue;
   const dzdx=(dz*ey-ez*dy)/area,dzdy=(dx*ez-ex*dz)/area;
   const nx=-dzdx,ny=-dzdy,nz=1/Math.sqrt(1+nx*nx+ny*ny);
   let l=clamp(.285+(.376*nx-.734*ny+.456)*nz*.766+pow(1-nz,4)*.32);
   if(m===8)l=clamp(.17+.78*max(0,-ny*nz)+.28*sin(ny*nz*7));
   if(!solo&&selected!==-1){
     if(selected===id){if(![2,3,8].includes(m))m=14;l=.5+.5*l}
     else {m=15;l*=.613}
   }
   const ink=table[m*64+floor(l*63)];
   const mid=min(end,max(start,Math.ceil(qy)));
   let sl=ex/ey,short=dy>0?dx/dy:0;
   for(let k=0;k<2;k++){
     const from=k?mid:start,upto=k?end:mid;
     if(from>=upto)continue;
     if(k)short=(rx-qx)/(ry-qy);
     let left=px+(from-py)*sl,right=k?qx+(from-qy)*short:px+(from-py)*short;
     for(let y=from;y<upto;y++,left+=sl,right+=short){
       let x=max(0,Math.ceil(min(left,right))),last=min(width,Math.ceil(max(left,right)));
       let dep=pz+dzdy*(y-py)+(x-px)*dzdx;
       for(let j=y*width+x,jmax=y*width+last;j<jmax;j++,dep+=dzdx){
         if(dep>buffer[j]){buffer[j]=dep;dst[j]=ink;part[j]=id}
       }
     }
   }
  }
  // Silhouette ink is computed in screen space at real depth breaks.
  const threshold=scale*.107;
  for(let j=width+1;j<dst.length-width-1;j++){
    let group=part[j];if(group===255)continue;
    let depth=buffer[j];
    let boundary=group!==part[j-1]||group!==part[j+1]||group!==part[j+width]||group!==part[j-width];
    if(boundary||depth-buffer[j-1]>threshold||depth-buffer[j-width]>threshold){
      dst[j]=selected===group?0xff8de6ff:boundary?0xffceb38e:0xff674139
    }
  }
  return new Uint8ClampedArray(dst.buffer)
 }
}
