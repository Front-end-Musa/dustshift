// The world is drawn at display resolution. Coordinates in the scenery are metres.
let g,W,H,A={},motion=true,detail=0;
function useScreen(ctx,w,h){g=ctx;W=w;H=h}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function poly(c,...v){
 g.fillStyle=c;g.beginPath();g.moveTo(v[0],v[1]);for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);g.closePath();g.fill()
}
function line(x,y,a,b,w,c){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()}
function gradient(x,y,u,v,...colors){
 const gr=g.createLinearGradient(x,y,u,v);for(let i=0;i<colors.length;i+=2)gr.addColorStop(colors[i],colors[i+1]);return gr
}
function glow(x,y,rx,ry,color,opacity=1,angle=0){
 if(rx<=0||ry<=0||opacity<=.002)return;
 g.save();g.globalAlpha*=clamp(opacity);g.translate(x,y);if(angle)g.rotate(angle);g.scale(rx,ry);
 const gr=g.createRadialGradient(0,0,0,0,0,1);
 gr.addColorStop(0,color);gr.addColorStop(.45,color+'84');gr.addColorStop(1,color+'00');rect(-1,-1,2,2,gr);g.restore()
}
function decal(text,x,y,size,c,align='center',font='Race'){
 g.fillStyle=c;g.font=size+'px '+font+', sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(text,x,y);
}
function pic(key,x,y,w,h,opacity=1){
 const im=A[key];if(!im||!im.width||!w||!h)return;
 let alpha=g.globalAlpha;
 if(opacity!==1)g.globalAlpha=alpha*clamp(opacity);
 g.drawImage(im,x,y,w,h);g.globalAlpha=alpha;
}
let colLut=new Map();
function rgb(c){if(colLut.has(c))return colLut.get(c);const v=parseInt(c.slice(1),16),r=[v>>16,v>>8&255,v&255];colLut.set(c,r);return r}
function mixC(a,b,amt){
 let l=rgb(a),r=rgb(b),n=0;
 for(let i=0;i<3;i++)n=n*256+(mix(l[i],r[i],clamp(amt))|0);
 return '#'+(0x1000000+n).toString(16).slice(1);
}
function mast(x,base,h,t,id,shade='#202434',opacity=1){
 g.save();g.translate(x,base);g.scale(h,h);g.globalAlpha*=opacity;
 const angle=t*.39+id*11.39;
 poly(shade,-.019,0,.019,0,.009,-1,-.009,-1);
 line(.012,0,.008,-.974,.005,'#ffc49582');
 g.translate(0,-1);g.rotate(angle);
 for(let k=0;k<3;k++){
   poly(shade,-.008,0,-.03,-.131,.005,-.807,.018,-.806,.013,-.142,.01,0);
   poly('#ff8059',.002,-.806,.018,-.808,.018,-.737,.001,-.741);
   g.rotate(TAU/3)
 }
 rect(-.024,-.026,.048,.052,shade);g.restore()
}
function tower(x,b,h,w,id,t,accent,small=false){
 if(w<.5||h<1)return;
 const c1=t.id===0?'#3d2b36':t.id===1?'#274058':'#1a112d';
 const c2=t.id===0?'#a95640':t.id===1?'#7087a1':'#4c1c51';
 const side=hash(id+337)>.5?1:-1,top=b-h;
 g.save();g.translate(x,b);g.scale(w*side,h);
 poly(c1,-.49,0,-.49,-.945,.218,-1,.486,-.971,.486,0);
 poly(c2,.225,-1,.49,-.971,.49,0,.225,0);
 rect(-.33,-.94,.05,.9,'#070e1d90');rect(.1,-.958,.035,.82,'#0c122591');
 rect(-.473,-.932,.037,.43,accent);
 rect(-.416,-.922,.024,.138,'#ffedcd');rect(.215,-.99,.02,.766,accent+'90');
 if(hash(id)>.47){
  rect(.02,-1.119,.012,.15,c1);rect(-.03,-1.028,.11,.068,c1);rect(.008,-1.12,.039,.012,'#ff6449')
 }
 if(!small){
  for(let j=0;j<11;j++){
    let y=-.89+j*.068;rect(-.23,y,.371,.019,'#09071766');
    if(hash(4*id+j)>.56)rect(-.181,y,.238,.006,j%3?accent:'#ffe7ce')
  }
  poly('#111523',-.63,0,-.63,-.46,-.31,-.389,-.31,0);rect(-.58,-.429,.026,.331,accent);
 }
 g.restore();
}
function sky(t,hy,unit,mid,pan,time,city=true){
 const skyX=mid-unit*1.8+pan*unit;
 pic('sky'+t.id,skyX,hy-unit*.92,unit*3.6,unit);
 if(skyX>0)rect(0,0,skyX+1,hy+1,gradient(0,0,0,hy,0,'#071020',1,t.sky));
 if(skyX+3.6*unit<W)rect(skyX+3.6*unit-1,0,W,hy+1,gradient(0,0,0,hy,0,'#071020',1,t.sky));
 for(let i=0;i<3;i++){
   let lx=mid+pan*unit*(1.4+.4*i)-unit*1.8;
   if(i===1&&city&&detail<2){
     let left=lx+unit*1.8;
     let n=t.id===2?(detail?39:81):15;
     for(let j=0;j<n;j++){
       let dx=(hash(j*43+23)-.5)*3.24,hh=unit*(.07+hash(93+j)*.21);
       if(abs(dx)<.24||abs(dx-.53)<.18)hh*=.34;
       if(t.id===1)hh*=.29;
       if(t.id===0)hh*=.72;
       let tx=left+dx*unit;if(tx>-.1*unit&&tx<W+.1*unit)tower(tx,hy+2,hh,hh*(.073+.152*hash(2*j+27)),42+j,t,t.hue,true)
     }
   }
   const u=unit*(i===2?.87:1);
   pic('land'+i+t.id,lx,hy-u*.35,unit*3.6,u*.46);
   if(lx>0)pic('land'+i+t.id,lx-unit*3.6,hy-u*.35,unit*3.6,u*.46);
   if(lx+unit*3.6<W)pic('land'+i+t.id,lx+unit*3.6,hy-u*.35,unit*3.6,u*.46);
 }
 if(t.id!==2)glow(mid+pan*unit+.598*unit,hy-.048*unit,.24*unit,.115*unit,'#ffb567',.29);
}
function particles(time,t,unit,amount=42){
 for(let i=0;i<amount;i++){
   let u=hash(i*17+7),v=hash(i*17+2);
   const x=W*rem(u+time*(.008+v*.021),1),y=H*(.4+.42*hash(i*5+111)+.021*sin(1.08*time+i*12.34));
   let a=.58*pow(.5+.5*sin(time*1.98+i*12.35),2);
   if(a>.04){
    g.save();g.globalAlpha*=a;
    line(x,y,x+unit*(.0006+.006*v*v),y-unit*.00057,unit*(.00074+.00094*u),t.id===1?'#ebffff':'#ffd19a');g.restore()
   }
 }
}
function studio(t,which,time,turn=-1,camera=0,zoom=1,clean=false){
 const portrait=W<H*1.06,garage=turn!==-1;
 const unit=max(W*.516,portrait?W*1.52:H);
 const hy=garage?(portrait?.525:.577)*H:portrait?H*.52:H*.566;
 const mid=portrait?W*.468:W*.559;
 rect(0,0,W,H,'#0a1422');
 sky(t,hy,max(hy*1.11,unit),mid,camera*.015,time);
 const border=hy+unit*.008;
 rect(0,border-1,W,H,'#151923');pic('apron',0,border-1,W,H-border+2);
 if(t.id)rect(0,border-1,W,H-border+1,gradient(0,border,0,H,0,t.id===1?'#709ed776':'#db1a8566',1,'#09132600'));
 for(let k=0;k<2;k++){
   const pos=(portrait?.081:.316)+.013*k,h=unit*(.133-k*.049);
   if(t.id!==2)mast(pos*W+.1*h*k,border,h,time,k,'#302736',.76);
 }
 let px=portrait?.938:.951;
 for(let i=0;i<5;i++){
   let h=unit*(.159+hash(i+43)*.164)*(portrait?.61:.87);
   let x=W*px+(i-2)*unit*.037+unit*camera*.024;
   if(t.id!==1)tower(x,border,h,i===2?unit*.038:unit*.019,61+i,t,t.hue,true);
   else if(i%2===0)mast(x,border,h*.733,time,i);
 }
 let p=unit*.003;
 for(let i=0;i<31;i++){
   let x=W*hash(i+509),h=unit*(.002+hash(i*7+44)*.022);
   rect(x,border-h,h*.14,h,'#282436');rect(x,border-h,h*.14,p*.48,t.hue)
 }
 rect(0,border-3,W,p*1.45,'#131829');rect(0,border+unit*.006,W,1,'#e6966975');
 let auto=motion?sin(time*.24):0;
 const cx=W*(garage?.5:portrait?.502:.653)+camera*unit*.009;
 let span=(garage?min(W*.956,H*1.349):portrait?W*1.177:min(W*.742,H*1.45))*zoom*(1+auto*.006);
 if(garage&&portrait)span=W*1.036*zoom;
 const bottom=H*(garage?(portrait?.65:.76):portrait?.658:.823);
 const yBase=bottom+unit*.003,bb=span;
 if(!garage){
   glow(cx-.018*bb,yBase-.049*bb,bb*.518,bb*.076,'#00010a',.97,-.106);
   glow(cx-.049*bb,yBase-.042*bb,bb*.477,bb*.051,'#02040b',.97,-.095);
   glow(cx-.33*bb,yBase-.023*bb,bb*.207,bb*.058,'#fd4523',.31,.15);
   glow(cx-.366*bb,yBase+.023*bb,bb*.142,bb*.032,'#fb361b',.19,.148);
   glow(cx-.047*bb,yBase-.011*bb,bb*.13,bb*.021,'#000000',1,-.16);
   glow(cx+.282*bb,yBase-.085*bb,bb*.078,bb*.019,'#000000',.94,-.16);
   const X=cx-bb*.482,Y=bottom-bb*.4315;
   pic(which+'_hero',X,Y,bb,bb*.522);
   const alpha=.64+.099*sin(time*2);
   glow(X+bb*.226,Y+bb*.299,bb*.182,bb*.046,'#ff2210',alpha*.55,.13);
   glow(X+bb*.326,Y+bb*.311,bb*.077,bb*.0024,'#ff5127',alpha);
   if(!clean&&!portrait)rect(0,0,W*.582,H,gradient(0,0,W*.582,0,0,'#070d18cc',.34,'#07111d94',.79,'#0b102000',1,'#0b102000'));
 }else{
   const r=rem(Math.round(turn),48),a=r*TAU/48;
   const width=bb*(.24+.247*abs(sin(a))),shift=-.11*sin(2*a);
   glow(cx,yBase-bb*.036,width,bb*(.055+.052*abs(cos(a))),'#00020b',.99,shift);
   glow(cx,yBase-bb*.02,width*.879,bb*.045,'#000108',.98,shift);
   glow(cx,yBase+.01*bb,.28*bb,.036*bb,t.hue,.12,shift);
   pic(which+'_spin'+r,cx-bb*.5,bottom-.436*bb,bb,.5*bb);
 }
 if(motion)particles(time,t,unit,50);
 if(!clean){
  rect(0,0,W,H,gradient(0,0,0,H,0,'#06091250',.22,'#04081100',.73,'#06091300',.92,'#060b14d9',1,'#060b14f7'));
 }
}

function paletteAt(t){
 if(t.tints)return t.tints;
 const colors={dirt1:t.dirt,dirt2:mixC(t.dirt,'#ffffff',.042),road1:t.road,road2:mixC(t.road,'#070916',.074),line:t.line,white:'#ffedce',side1:t.rim,side2:'#eee8cd',wall:'#151928',rail:'#5b5360',lamp:t.hue,outer:mixC(t.road,'#08091a',.43),inner:mixC(t.road,'#090d19',.25),stripe:mixC(t.line,t.road,.34),reflection:mixC(t.road,t.line,.06),mark:mixC(t.road,t.line,.21),shoulder:mixC(t.road,t.dirt,.48)};
 return t.tints=Array.from({length:34},(_,i)=>{
   let q={};for(let k in colors)q[k]=mixC(colors[k],t.fog,.93*(i/33)**1.31);return q
 })
}
function band(a,b,l,r,col){
 const a0=a.x+l*a.s,a1=a.x+r*a.s,b0=b.x+l*b.s,b1=b.x+r*b.s;
 poly(col,b0,b.y-.73,b1,b.y-.73,a1,a.y+.86,a0,a.y+.86)
}
function bar(a,b,l,h0,h1,c){
 const x=a.x+a.s*l,y=b.x+b.s*l;
 poly(c,y,b.y-b.s*h0+.44,y,b.y-b.s*h1-.38,x,a.y-a.s*h1-.38,x,a.y-a.s*h0+.44)
}
function checker(x,y,w,h,cols=18){
 let len=w/cols;
 for(let j=0;j<2;j++)for(let i=0;i<cols;i++)
   rect(x+i*len,y+j*h/2,len+.33,h*.5+.21,((i+j)&1)?'#10111f':'#f9eee0')
}
function arch(t,x,y,u,id,kind='normal'){
 if(u<.27)return;
 g.save();g.translate(x,y);g.scale(u,u);
 const primary=t.hue,c=kind==='finish'?'#fff1cf':kind==='start'?t.hue:kind==='gate'?t.boost:t.hue;
 for(let d of [-1,1]){
  g.save();g.scale(d,1);
  poly('#101423',8.34,0,9.67,0,9.67,-6.21,7.21,-8.69,5.729,-7.268,8.34,-5.037);
  poly('#4a3d53',9,0,9.59,0,9.59,-6.1,7.36,-8.343,6.98,-8.01,9,-5.957);
  poly(c,8.27,-.2,8.5,-.21,8.5,-5.361,6.37,-7.55,6.16,-7.32,8.27,-5.16);
  for(let j=0;j<3;j++)poly(c,8.729,-2.51-j*.643,9.41,-3.05-j*.643,9.41,-3.33-j*.643,8.73,-2.8-j*.643);
  if(kind!=='normal')rect(9.3,-10.45,.1,4.15,'#303143');
  if(kind!=='normal')rect(9.206,-10.51,.28,.107,'#ff8056');
  g.restore()
 }
 rect(-7.322,-8.672,14.644,1.572,'#141521');rect(-7.16,-7.193,14.32,.163,c);
 if(kind==='normal'){
   rect(-6.74,-8.531,13.48,.14,'#545466');
   rect(-4.72,-7.833,9.44,.208,primary);rect(-4.22,-7.793,8.44,.074,'#ffeacc');
 }else{
   if(u>2){
     let label=kind==='finish'?'FINISH':kind==='start'?'DUSTSHIFT':'SECTOR   0'+id;
     decal(label,0,-7.93,1.202,'#fff6dc');
     if(kind!=='gate'){checker(-6.586,-8.26,2.628,.736,7);checker(3.958,-8.26,2.628,.736,7)}
     else for(let d of [-1,1])for(let j=0;j<4;j++)line(d*(4.1+j*.55),-7.52,d*(4.5+j*.55),-8.36,.34,c)
   }
 }
 g.restore()
}
function roadObject(t,o,time,distance,dir,k,running){
 const {x,y,s:u}=o;let i=Math.round(distance/STEP),id=t.id;
 if(u<.55||x+u*105<-W*.02||x-u*105>W*1.02)return;
 for(let l of [-1,1]){
   const outside=x+l*u*8.29;
   if(i%6===0){
     const height=i%12===0?1.75:1.08;
     rect(outside-u*.089,y-u*height,.178*u,height*u,'#211e32');
     rect(outside-u*.116,y-u*height,.232*u,.44*u,i%12===0?t.hue:t.line);
     if(u>13&&i%12===0)glow(outside,y-u*height,u*.634,u*.455,t.hue,.675)
   }
   let ix=i+(l<0?119:0);
   if(ix%2===0&&u>(detail?5.2:1.642)){
    const j=hash(ix+16),xx=x+l*u*(10.21+j*23.79),w=u*(.68+6.4*hash(ix+97));
    const h=.37*u*hash(ix+244);
    if(xx>-w&&xx<W+w){
      poly(id===1?'#def2ff77':'#27182b51',xx-w*1.42,y,xx-w*.185,y-h*.46,xx+w*.53,y-h,xx+w*.95,y-h*.6,xx+w,y);
      if(j>.48)line(xx,y-.12*u,xx+w*.65,y-.12*u,.051*u,id===1?'#e9ffff':'#de897f');
    }
   }
   if(id!==2&&ix%11===0){
    let seed=floor(5*hash(ix+5)),w=u*(16+hash(ix+112)*35),h=w*(.134+.63*hash(ix+63)**2);
    let xx=x+l*(u*(13.42+hash(ix+83)*39)+w*.479);
    if(xx>-w*.82&&xx<W+w*.82){
     poly('#190d2335',xx-w*.98,y+u*.151,xx-w*.33,y-u*.49,xx+w*.42,y-u*.131,xx+w*.21,y+.13*u);
     pic('crag'+seed+id,xx-w*.5,y-h*.951,w,h);
    }
   }
   if(id!==2&&ix%5===0&&u>(detail?7:2)){
    const seed=floor(5*hash(ix+155)),w=u*(1.8+6.84*hash(ix+828)),h=w*(.155+.27*hash(ix+62)),xx=x+l*(u*(10.5+hash(ix+202)*7.1)+w*.44);
    if(xx>-w&&xx<W+w)pic('crag'+seed+id,xx-w*.5,y-h*.953,w,h);
   }
   if(id===2&&ix%4===0&&u>1){
     const xx=x+l*u*8.67;
     line(xx,y,xx+l*u*27,y,.071*u,'#fa3a8b66');
     line(xx+u*5*l,y,xx+u*9*l,y,.13*u,'#f487a9a3')
   }


   if(ix%19===0){
     let h=5.7+hash(ix*44)*2.9,bx=x+u*l*10.58;
     line(bx,y,bx,y-h*u,u*.16,'#292235');line(bx,y-h*u,bx-l*u*1.48,y-(h+.794)*u,u*.149,'#393347');
     line(bx-l*u*1.48,y-(h+.794)*u,bx-l*u*2.72,y-(h+.794)*u,u*.169,t.line);
     if(u>5)glow(bx-l*u*2.1,y-(h+.794)*u,u*1.37,u*.26,t.hue,.75);
   }
   if(i%7===0&&abs(dir)>.0032&&l*dir<0){
     let xp=x+u*l*9.134,h=2.72*u;
     rect(xp-.116*u,y-h,.232*u,h,'#1d1827');
     rect(xp-1.164*u,y-h,2.328*u,1.16*u,'#100e19');
     for(let j=-1;j<=1;j++){
       let x1=xp+u*.68*j;
       line(x1+u*.139*l,y-h+.129*u,x1-u*.222*l,y-h+.579*u,u*.23,t.hue);
       line(x1-u*.222*l,y-h+.576*u,x1+u*.14*l,y-h+1.039*u,u*.23,t.hue)
     }
   }
   if(ix%(id===0?47:23)===0){
     let z=hash(ix+9281),h=(7+28*z)*u,xp=x+u*l*(23+31*hash(ix-76));
     if(id===1)mast(xp,y,h*.83,time,ix,'#283353');
     else tower(xp,y,h,h*(.095+.21*hash(i)),ix,t,t.hue)
   }
   if(ix%(id===2?8:43)===0){
     let z=hash(ix-127),height=(8+z*(id===2?47:21))*u,xp=x+u*l*(18+hash(ix)*23);
     tower(xp,y,height,u*(3.26+z*4.17),ix+67,t,t.hue,u<3);
   }
   if(ix%37===0){
     let xp=x+l*11.73*u,yp=y-5.38*u;
     rect(xp-.062*u,yp,.124*u,5.38*u,'#181628');
     poly(t.hue,xp,yp,xp+l*1.5*u,yp+.265*u,xp+l*1.28*u,yp+3.915*u,xp,yp+4.305*u);
     for(let j=0;j<3;j++)line(xp+l*.162*u,yp+(.55+j*.468)*u,xp+l*1.267*u,yp+(1.21+j*.468)*u,.254*u,'#1c1a2c')
   }
 }
 if(distance===t.length)arch(t,x,y,u,3,'finish');
 else if(distance===28)arch(t,x,y,u,1,'start');
 else if(t.gates.includes(distance))arch(t,x,y,u,t.gates.indexOf(distance)+2,'gate');
 else if(i%5===0&&t.tunnels.some(([a,b])=>distance>a&&distance<b))arch(t,x,y,u,i)
}
function boostPad(t,a,b,i){
 const j=floor((i-132)/300),pad=t.charges[j];
 if(!pad||i>pad.s+24)return;
 const x=pad.x;
 band(a,b,x-1.92,x+1.92,'#073648');band(a,b,x-1.81,x+1.81,'#0a747a');
 for(let l of [-1,1]){
   band(a,b,x+l*1.739-.062,x+l*1.739+.062,t.boost);
   const mid=a.y+(b.y-a.y)*.475;
   let lo=a.s*.41+b.s*.59,xx=(a.x*.41+b.x*.59)+lo*x;
   poly('#a1fff4',a.x+a.s*(x+1.48*l),a.y,xx+lo*1.43*l,mid,b.x+b.s*x,b.y,xx,mid)
 }
}
function sprite(t,p,x,y,pix,color,time,alpha=1,ghost=false,rew=false){
 let yaw=clamp(Math.round((p.steer*13+p.lat*.62+at(t,p.s).bend*693)/3),-8,8)*3;
 const key=color+'_car'+yaw;
 let width=pix*1.974;
 if(width<2)return;
 g.save();g.globalAlpha*=alpha;
 glow(x,y-pix*.039,pix*.83,pix*.146,'#030511',.95);
 glow(x,y-pix*.017,pix*.62,pix*.074,'#03040a',.95);
 const dx=-yaw/24*.063*pix,cy=y-(.09+.006*sin(time*18))*pix,sy=y-width*.541;
 glow(x+dx,cy+pix*.105,pix*.68,pix*.135,rew?'#49fcff':p.boost>.34?t.boost:'#ff2525',.3+p.brake*.55);
 pic(key,x-width*.5,sy,width,width*396/552);
 let tail=x-yaw/24*.194*pix;
 if(ghost){
   glow(tail,y-.35*pix,.72*pix,.125*pix,'#35fcff',.66);
   rect(tail-.37*pix,y-.35*pix,.74*pix,.007*pix,'#ccffff');
   g.restore();return
 }
 const lightsX=tail+.002*pix;
 for(let l of [-1,1]){
   let xp=lightsX+l*.338*pix;
   glow(xp,y-.326*pix,.326*pix,.094*pix,'#ff2015',.427+p.brake*.574);
   glow(xp,y-.324*pix,.441*pix,.014*pix,'#ff391a',.36+p.brake*.581);
   if(p.boost>.025||p.flash>.06){
     for(let j=0;j<2;j++){
      let xx=tail+l*pix*(.173+j*.079),yy=y-.208*pix;
      let len=pix*(p.boost*.295+p.flash*.095)*(.68+hash(floor(time*31)+j)*.6);
      g.save();g.globalAlpha*=clamp(p.boost*1.5+p.flash);
      let streak=gradient(xx,yy,xx+len*l*.23,yy+len,0,'#eeffff',.2,'#74fff9',.69,'#08adff8d',1,'#07b4ff00');
      poly(streak,xx-pix*.029,yy,xx+pix*.029,yy,xx+l*len*.29,yy+len);
      glow(xx,yy+.031*pix,.139*pix,.125*pix,'#26dfff',.821);
      glow(xx,yy,.05*pix,.04*pix,'#f4ffff',1);
      g.restore()
     }
   }
 }
 if(p.edge>.04||p.impact>.01){
   const l=p.x<0?-1:1;
   for(let i=0;i<25;i++){
     let life=rem(hash(i+44)+time*(1.72+hash(81+i)),1);
     const endx=x+l*pix*(.41+life*(hash(i-28)*.55)), endy=y+pix*(.33*life-.41*sin(PI*life)*hash(i*18+5));
     g.save();g.globalAlpha*=clamp((1-life)*(p.edge+p.impact));
     line(endx,endy,endx+pix*.079*l,endy+pix*.044,max(1,pix*.009*(1-life)),i%2?'#ff892b':'#ffe282');g.restore()
   }
 }
 g.restore()
}

function highway(t,p,color,sec,opt={}){
 const portrait=W/H<1.1;
 const unit=max(W*.481,H),fscale=portrait?min(H*.9,W*1.029):min(W*.713,H*1.081);
 const f=fscale*(opt.lens||1)*(1-p.boost*(motion?.119:.046));
 const D=(opt.follow||1)*(portrait?8.08:9.38);
 const o=at(t,p.s),slope=at(t,p.s+11);
 const tick=floor(sec*39),camAngle=(motion?(p.steer*.012+o.bend*1.79)*clamp(p.v/70):0)+(opt.tilt||0);
 const vibration=motion?(p.edge+p.impact*2)*.006:0;
 const cx=W*.5+(hash(tick+51)-.5)*W*vibration;
 const anchor=H*(portrait?.449:.414),hy=anchor+H*clamp((slope.grade+.5*o.grade)*.24,-.046,.046)+(hash(tick+966)-.5)*H*vibration;
 const camShift=(p.x*.862+(opt.slide||0));
 const carHeight=(opt.rise||1)*D*(portrait?.269:.348)*H/fscale;
 const carY=hy+f*carHeight/D;
 const carX=cx+f*(p.x-camShift)/D;
 const back=floor((p.s-D+.75)/STEP)*STEP;
 const far=back+STEP*(detail===2?75:detail?102:145);
 const forward=at(t,p.s+20),dir=mix(o.dir,forward.dir,.69);
 const pan=clamp(-o.dir*.47-p.x*.006,-.533,.533);
 const shades=paletteAt(t);
 g.save();g.translate(W/2,H/2);g.rotate(camAngle);g.translate(-W/2,-H/2);
 rect(-.1*W,-.12*H,W*1.2,H*1.24,t.sky);
 sky(t,hy,unit,W*.5,pan,sec);
 rect(-.1*W,hy-1,1.2*W,H-hy+H*.087,gradient(0,hy,0,hy+H*.14,0,t.fog,1,t.dirt));
 function project(s){
   let node=t.data[max(0,s)],dz=s-p.s+D;
   const q=f/max(.65,dz);
   return {x:cx+(node.x-o.x-camShift-dir*(s-p.s))*q,y:hy+(carHeight-(node.y-o.y)+slope.grade*(s-p.s))*q,s:q,d:dz,curve:node.bend};
 }
 let b=project(far);
 let rival=opt.ghost,visible=rival&&rival.s>p.s-.45&&rival.s<p.s+500&&abs(rival.s-p.s)+abs(rival.x-p.x)>.95;
 let rivalD=visible?floor(rival.s/STEP)*STEP:-100;
 for(let i=far-STEP;i>=back;i-=STEP){
   const a=project(i),idx=i/STEP,z=a.d;
   const c=shades[clamp(floor((z-29)*33/(detail===2?259:detail?365:518)),0,33)];
   if(a.y>b.y&&b.y<H*1.16){
     rect(-.09*W,b.y-.55,1.18*W,a.y-b.y+1.01,idx%6<3?c.dirt1:c.dirt2);
     band(a,b,-9.4,9.4,c.shoulder);
     band(a,b,-ROAD,ROAD,idx%6<3?c.road1:c.road2);
     if(z<(detail?97:227)){
       band(a,b,-7.47,-6.18,c.outer);band(a,b,6.18,7.47,c.outer);
       if(z<(detail?65:123)){
        band(a,b,-.69,.69,c.reflection);
        for(let d of [-1,1]){
          band(a,b,2.62*d,2.84*d,c.inner);band(a,b,5.5*d,5.74*d,c.inner)
        }
       }
     }
     for(let d of [-1,1]){
      band(a,b,d*7.437,d*8.06,(idx&2)?c.side1:c.side2);
      band(a,b,d*6.743,d*6.907,c.line);
      if(rem(idx,5)<2)band(a,b,d*2.205,d*2.361,c.stripe);
      if(z<115)band(a,b,d*6.38,d*6.425,c.mark)
     }
     if(z<340)boostPad(t,a,b,i);
     if(z<175&&idx%17===0)band(a,{x:mix(a.x,b.x,.017),s:mix(a.s,b.s,.017),y:mix(a.y,b.y,.017)},-7.4,7.4,c.inner);
     if(t.gates.includes(i)||i===28||i===t.length){
       for(let j=0;j<16;j++)band(a,b,-7.31+j*.912,-7.31+(j+1)*.912,j%2?c.line:c.inner)
     }
   }
   for(let d of [-1,1]){
    bar(a,b,8.31*d,0,.67,c.wall);if(z<(detail?96:211))bar(a,b,8.31*d,.37,.53,c.rail);
    bar(a,b,8.31*d,.668,.756,rem(idx,5)===0?c.white:c.lamp)
   }
   if(z<139&&i%12===0){
     for(let side of [-1,1]){
        let u=a.s,pos=a.x+u*side*8.199;
        if(pos>-u*25&&pos<W+u*25)
          poly('#090e2440',pos,a.y,pos+u*side*1.15,a.y-.048*u,pos+u*side*28.5,a.y+.089*u,pos+u*side*14.5,a.y+.151*u)
     }
   }
   if(z<(detail===2?283:detail?365:479)){
     g.save();g.globalAlpha*=clamp(1-(z-68)/(detail===2?221:detail?310:436));roadObject(t,a,sec,i,a.curve,idx,true);g.restore()
   }
   if(i===rivalD){
     const scale=f/(rival.s-p.s+D),ro=at(t,rival.s);
     const X=cx+(ro.x-o.x-camShift+rival.x-dir*(rival.s-p.s))*scale;
     const Y=hy+(carHeight-(ro.y-o.y)+slope.grade*(rival.s-p.s))*scale;
     const vpix=2.37*scale;
     sprite(t,rival,X,Y,vpix,opt.ghostColor,sec,.54,true);
     if(vpix>20){let fs=clamp(vpix*.143,H*.014,H*.026);decal(opt.ghostLabel || 'BEST',X,Y-vpix*.757-fs*.45,fs,'#abffff')}
   }
   b=a
 }
 if(detail<2)pic('grit',0,hy,W,H-hy,.271);
 // road grit and velocity streaks
 const speed=p.v/109;
 for(let i=0;i<(detail?47:115);i++){
    let phase=rem(hash(154+i)+p.s*.018,1),xx=hash(31+i)*14-7;
    const z=mix(54,3,phase),fac=f/z;
    let x=cx+(xx-p.x*.84)*fac,y=hy+carHeight*fac;
    if(y>H*1.14||x<-H*.02||x>W*1.02)continue;
    line(x,y,x+(x-cx)*.002*speed,y+(y-hy)*.032*speed,max(.5,fac*.0075),i%4?'#01061730':'#f9debb36')
 }
 const pix=f/D*2.43;
 if(!opt.nocar){
   sprite(t,p,carX,carY,pix,color,sec,1,false,opt.reverse);
 }
 if(motion&&detail<2&&(p.boost>.02||p.edge>.3||speed>.5||opt.reverse)){
    for(let i=0;i<72;i++){
       let v=rem(hash(i*2+6)+sec*(hash(i+31)+1)*1.3,1),d=i%2?1:-1,amount=v*v*(opt.reverse?-1:1);
       let x=cx+W*d*(.235+.41*v),y=hy+(hash(2*i+811)-.36)*H*v;
       let color=opt.reverse?'#5afffc65':p.boost>.6?'#c4fffc76':'#fff8e746';
       g.save();g.globalAlpha=clamp((p.boost+.09*speed+(opt.reverse?1:0))*v);
       line(x,y,x+amount*(x-cx)*.32,y+amount*(y-hy)*.32,max(.56,H*.00123),color);g.restore()
    }
 }
 g.restore();
 let fog=opt.reverse?'#00f8ff':p.impact>.14?'#fc3b31':'#49faff';
 let fx=clamp((opt.reverse?.6:0)+p.impact*.39+p.flash*.29+p.boost*.117);
 if(fx>.003){
    let fl=g.createRadialGradient(W*.5,H*.49,H*.234,W*.5,H*.5,Math.hypot(W*.51,H*.5));
    fl.addColorStop(0,fog+'00');fl.addColorStop(.665,fog+'12');fl.addColorStop(1,fog+'e2');
    g.save();g.globalAlpha=fx;rect(0,0,W,H,fl);g.restore()
 }
 rect(0,0,W,H,gradient(0,0,0,H,0,'#02081799',.188,'#02081700',.757,'#05091900',1,'#030714a9'))
}

