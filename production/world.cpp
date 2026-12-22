#include <algorithm>
#include <cmath>
#include <cstdio>
#include <string>
#include <vector>
#include <cstdint>
using namespace std;
using F=double;
constexpr F pi=M_PI;
F sat(F a){return clamp(a,0.,1.);}
F sq(F a){return a*a;}
F sm(F k){k=sat(k);return k*k*(3-2*k);}
F smooth(F a,F b,F x){return sm((x-a)/(b-a));}
F fract(F x){return x-floor(x);}
struct C{
 F r,g,b;
 C():r(0),g(0),b(0){}
 C(F x,F y,F z):r(x),g(y),b(z){}
 C(uint32_t i):r((i>>16)&255),g((i>>8)&255),b(i&255){}
 C operator+(C m)const{return {r+m.r,g+m.g,b+m.b};}
 C operator-(C m)const{return {r-m.r,g-m.g,b-m.b};}
 C operator*(F v)const{return {r*v,g*v,b*v};}
};
template<class T>T lerp(T a,T b,F t){return a+(b-a)*t;}
C grad(initializer_list<pair<F,C>> v,F x){
 auto it=v.begin();auto prev=*it;
 if(x<=prev.first)return prev.second;
 for(; it!=v.end();++it){
   if(x<=it->first)return lerp(prev.second,it->second,(x-prev.first)/(it->first-prev.first));
   prev=*it;
 }
 return prev.second;
}
F rhsh(int x,int y){
 uint32_t m=x*0x85ebca6bu+y*0x12345671u+725461u;
 m^=m>>16;m*=0x7feb352du;m^=m>>15;m*=0x846ca68bu;m^=m>>16;return m/4294967296.;
}
F noise(F x,F y){
 int u=(int)floor(x),v=(int)floor(y);F dx=sm(x-u),dy=sm(y-v);
 return lerp(lerp(rhsh(u,v),rhsh(u+1,v),dx),lerp(rhsh(u,v+1),rhsh(u+1,v+1),dx),dy);
}
F fbm(F x,F y,int n=6,F a=.5){
 F v=0,p=1-a;for(int i=0;i<n;i++){v+=p*noise(x,y);p*=a;x=x*2.02+23.31;y=y*2.02-16.22;}return v;
}
F twist(F x,F y,int n=6){
 F v=0,p=.5;for(int i=0;i<n;i++){v+=p*noise(x,y);p*=.51;F x1=1.59*x+1.25*y+31.51;y=-1.25*x+1.59*y-15.807;x=x1;}return v;
}
int mode;
C colors(C a,C b,C c){return mode==0?a:mode==1?b:c;}
struct Img{
 int w,h;
 vector<unsigned char> dat;
 Img(int w1,int h1):w(w1),h(h1),dat(w*h*4){}
 void put(int i,int j,C c,F alpha=1){
   if(j<0||j>=h||i<0||i>=w)return;
   int n=(i+j*w)*4;dat[n]=clamp(c.r+.5,0.,255.);dat[n+1]=clamp(c.g+.5,0.,255.);dat[n+2]=clamp(c.b+.5,0.,255.);dat[n+3]=sat(alpha)*255;
 }
 C get(int i,int j){
  if(i<0||i>=w||j<0||j>=h)return C(0);
  int n=(i+j*w)*4;return {1.*dat[n],1.*dat[n+1],1.*dat[n+2]};
 }
 void save(string path){
  path="render/"+path+to_string(mode)+".rgba";FILE *f=fopen(path.c_str(),"wb");fwrite(dat.data(),1,dat.size(),f);fclose(f);
 }
};
C baseSky(F x,F h){
 F l=.16*cos(x*2.4)+.115*(twist(x*3+77,h*3,4)-.5);
 F e=h*(1-l);
 if(mode==1)return grad({{0,0xfff2cb},{.045,0xffbb9b},{.102,0xb08dbc},{.16,0x566f9c},{.28,0x194864},{.52,0x08233d},{.77,0x061020},{1.,0x020812}},e);
 if(mode==2)return grad({{0,0xff8c64},{.063,0xff5364},{.122,0xb02a66},{.206,0x542261},{.32,0x291849},{.54,0x130e29},{.95,0x040916}},e);
 return grad({{0,0xffbf7b},{.052,0xff9960},{.116,0xf2744d},{.17,0xc35e4e},{.273,0x64445b},{.40,0x25344b},{.61,0x102237},{1.,0x071226}},e);
}
C planet(C bg,F dx,F dy,F rad,F angle,F opening,bool rings,int kind){
 F x=(dx*cos(angle)+dy*sin(angle))/rad,y=(dy*cos(angle)-dx*sin(angle))/rad;
 F r2=x*x+y*y;F r=sqrt(r2);
 F q=sqrt(x*x+sq(y/opening));
 C light=colors(0xffd79f,0xcfffff,0xff8094);
 F ill=sat((x*.931+y*.37)*.5+.5);
 C col=bg+light*((.115+.4*ill)*exp(-max(0.,r-1)*18)+.1*ill*exp(-max(0.,r-1)*3));
 if(r<=1.002){
    F z=sqrt(max(0.,1-r2)),lat=y*.958-z*.28;
    F norm=x*.787+y*.51-z*.3;
    F edge=pow(max(0.,1-z),3);
    F lit=pow(sat(norm+.20),.66);
    F s=twist(7*x+21,lat*16,6)-.5;
    F a=fbm(x*6+s,lat*24+2.5*s)-.5;
    F u=lat+.042*s+.018*a;
    F layers=fbm(47+3*x,53*u,7,.48),l2=fbm(20*x+15,241*u,4,.53);
    F t=sat((fbm(x*.6+14,9*u,5)-.41)*1.85+.31+(layers-.53)*1.27+.6*(l2-.5));
    C body;
    if(kind==0){
        body=grad({{0,0x914235},{.22,0xbd6650},{.45,0xe98f62},{.69,0xfbc38a},{.82,0xffdda9},{.96,0xffefd4}},t);
    }else{
        F rock=twist(7*x+z+2.6,8*lat+z+5,8);
        F valleys=twist(x*22+1.5*rock,lat*22+z,6);
        body=lerp(C(0x527fb9),C(0xf2fbff),sat((rock-.36)*3+.9*(valleys-.4)));
        lit=sqrt(sat(norm+.095))*(.8+valleys*.4);
    }
    if(rings){
      F shadow=y-opening*z;
      lit*=1-.38*smooth(.17,0.,abs(shadow+.135))*smooth(.12,.43,z);
    }
    C night=colors(0x161e34,0x0b2146,0x1a0d2e)*(.87+.28*t);
    C face=lerp(night,body,.03+lit*.95);
    face=face+light*(edge*(.15+1.28*ill)*(.45+.55*lit)+.4*exp(-abs(1-r)*195));
    col=lerp(col,face,smooth(1.002,.997,r));
 }
 if(rings&&q>1.118&&q<2.83&&(y>0||r>1)){
   F grain=rhsh((int)floor(q*475+11),73);
   F grains=noise(q*58,12);
   F density=grad({{1.118,C(0)},{1.25,C(0x757575)},{1.31,C(0x424242)},{1.4,C(0x757575)},{1.69,C(0xd0d0d0)},{1.78,C(0xdedede)},{1.804,C(0x111111)},{1.865,C(0x111111)},{1.875,C(0xc4c4c4)},{1.99,C(0x939393)},{2.16,C(0x535353)},{2.19,C(0x484848)},{2.204,C(0x060606)},{2.22,C(0x999999)},{2.23,C(0x060606)},{2.45,C(0)}},q).r/255;
   F occ=smooth(-.38,.37,x+1.8-y/opening)*.74+.235;
   if(y<0)occ=.35+.65*smooth(-.85,.23,x);
   if(y>0)occ=lerp(.17+.81*smooth(1.35,2.8,q),occ,smooth(-.82,.1,x));
   C dust=lerp(C(0x40394d),C(0xffd5a6),occ);
   if(mode==1)dust=C(0xcdffff)*occ;
   F fine=(q>2.53&&q<2.536)?.29:(q>2.601&&q<2.605)?.19:0;
   col=lerp(col,dust*(.871+.33*grains+.12*grain),sat(density*(.5+.51*grains+.29*grain)+fine));
 }
 return col;
}
void sky(){
 // 1000 pixels is a single design height. y=920 is the horizon.
 int W=3600,H=1000;
 Img im(W,H);
 #pragma omp parallel for schedule(dynamic,10)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  F x=(i-1800)/1000.,h=(920-j)/1000.;
  C bg=baseSky(x,h);
  F milky=exp(-sq((h-.51-.31*x)/.225));
  F m1=twist(x*4,h*4,6);
  F m=twist(29*x+4*m1,24*h+m1,6);
  F detail=twist(123*x,125*h,4);
  F mist=milky*sat((m1-.28)*2.1)*(.28+m*.94);
  bg=bg+colors(0x4b5661,0x246887,0x633057)*(mist*(.3+m+detail*.39)*.51*smooth(.12,.34,h));
  F star=rhsh(i,j);
  F bright=sat((star-.997)*333.);
  bg=bg+C(0xd0e5ff)*(bright*bright*(.64+.91*mist)*smooth(.16,.47,h));
  for(int k=0;k<2;k++){
      F size=k?63:14;
      int u=floor(i/size),v=floor(j/size);
      F sx=fract(i/size)-rhsh(u+7,v+21),sy=fract(j/size)-rhsh(u,v+55);
      F d2=(sx*sx+sy*sy)*size*size;
      F a=rhsh(u+113,v+k*11);
      if(a<.27 && d2<220)bg=bg+lerp(C(0xa2deff),C(0xffd5a4),rhsh(u+24,v))*(smooth(.14,.5,h)*((k?.14:.07)*exp(-sqrt(d2)*.39)+(.3+3*a)*exp(-d2/(k?2:.52))));
  }
  C raw=bg;
  if(mode==0){
    bg=planet(bg,x-.18,.314-h,.308,-.269,.186,true,0);
    bg=planet(bg,x-.632,.316-h,.038,-.671,.16,false,1);
  }else if(mode==1){
    bg=planet(bg,x-.308,.322-h,.212,-.44,.27,false,1);
    bg=planet(bg,x+.049,.242-h,.059,.29,.14,true,0);
    for(int k=0;k<2;k++){
      F band=.19+.101*sin(3.7*x+k*.68)+.245*(noise(x*3.6+k*11,3)-.42)+.08*(fbm(x*9+k,9,5)-.5)+.09*k;
      F d=h-band;
      F u=x+h*.17;
      F stripes=.14+.81*fbm(u*74,u*15+3*k,5);
      F v=exp(-max(0.,d)*7)*smooth(-.014,.023,d)*stripes;
      bg=bg+lerp(C(0x29ffb3),C(0x4d5de6),sat(d*3))*(v*(.64+.34*sin(x*9+2*k))*(.72-.16*k));
    }
  }else{
    F dx=x-.192,dy=h-.291;
    F r=sqrt(dx*dx+dy*dy),a=atan2(dy,dx),radius=.237;
    F corona=fbm(x*19,h*19,6);
    F d=(r-radius);
    F f=exp(-abs(d)*12)*(1+corona*.8);
    bg=bg+C(0xff4054)*(f*.67);
    if(r<radius)bg=lerp(bg,C(0x150d29)+C(0xac244d)*exp(d*22),smooth(radius,radius-.004,r));
    bg=bg+C(0xffbb65)*(1.22*exp(-abs(d)*290)+.21*exp(-abs(d)*73))*(.69+.5*sin(a+1.773)+.55*corona);
    F spot=exp(-sqrt(sq(dx-.217)+sq(dy+.092))*17);
    bg=bg+C(0xffc478)*(spot*2.4);
  }
  F haze=mode==2?.87*smooth(.268,.017,h):.9*smooth(.326,.007,h);
  bg=lerp(bg,raw,haze);
  F sunx=mode==0?.602:mode==1?.573:.422;
  F sx=x-sunx,sy=h-(mode==2?.019:.069);
  F dist=sqrt(sq(sx)+sq(sy));
  F rad=mode==1?.036:.053;
  if(mode!=2){
   bg=bg+C(0xffc17b)*(.55*exp(-dist*5.8)+.79*exp(-dist*15.7));
   bg=lerp(bg,C(0xffffff),smooth(rad+.004,rad-.005,dist));
  }
  F bump=twist(3*x,9*h,4);
  F ycloud=h-.042*sin(2.8*x+1.4*h)-.029*bump;
  F cl=fbm(x*4.9+21,33*ycloud,7,.53)+.24*fbm(x*22,121*ycloud,5);
  F cover=smooth(.705,.91,cl)*smooth(.37,.122,h)*smooth(.012,.076,h);
  C col=lerp(colors(0x553952,0x4c6484,0x4c1e5d),colors(0xffca86,0xfda7b8,0xff4f6f),sat(1.3-(cl-.63)*5+.12*noise(54*x,87*h)+.78*exp(-dist*6)));
  bg=lerp(bg,col,cover*.67);
  bg=bg+C(0xffffff)*((rhsh(i+37,j+49)-.5)*.023);
  im.put(i,j,bg);
 }
 im.save("sky");
}

int main(int argc,char**argv){mode=atoi(argv[1]);sky();return 0;}
