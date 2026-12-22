#define main skymain
#include "world.cpp"
#undef main
const int W=3600, H=460, D=470;
void mountains(int k){
 vector<double> z(W*D);Img im(W,H);F avg=(k==0?.99:k==1?.79:.405)*(mode==1?1.21:1.);
 #pragma omp parallel for
 for(int i=0;i<W;i++){
   F horizon=(i-1800)/1000., sx=horizon-(mode==0?.61:.48);
   F valley=1-.782*exp(-sq(sx/.161))-.183*exp(-sq(horizon/.219));
   for(int j=0;j<D;j++){
     F x=i/251.+43*k+1.8+34*mode,v=j/255.+4*k;
     F warp=twist(x*2,v*2,3);
     F r=0,scale=.5, s=x+warp*.36,t=v-.28*warp;
     for(int b=0;b<9;b++){
       F n=1-abs(noise(s,t)*2-1);
       r+=scale*n*n;
       scale*=.535;
       F u=1.71*s+1.14*t;t=-1.14*s+1.71*t;s=u;
     }
     F small=twist(x*6,v*8,5);
     F h= (575*pow(.223+r*.78,2.19)+42*small+17);
     if(mode==0&&k==1)h=26+310*smooth(.04,.74,r*.673+.23*warp)+14*small;
     F depth=j*1./D;
     z[j*W+i]=316*tanh((mode==1?.52:mode==0?.565:.411)*avg*h*(.624+.417*noise(x*.67,v*.9))*valley*sin(pi*depth+.094)/316)-32*depth;
   }
 }
 #pragma omp parallel for
 for(int i=0;i<W;i++){
   F sx=(i-1800)/1000.-(mode==0?.602:.56);
   int top=H;
   for(int j=D-2;j>=1;j--){
     int idx=j*W+i;F h=z[idx];int y=350-int(h);
     if(y>=top)continue;
     F dx=(z[j*W+min(i+1,W-1)]-z[j*W+max(i-1,0)])*.5;
     F dz=(z[idx+W]-z[idx-W])*.5;
     F L=sat((.22-.95*dx+.20*dz)/sqrt(1+sq(dx)+sq(dz)));
     F deep=colors(0x252036,0x192445,0x170e29).b;
     C shadow=colors(0x241e33,0x121e3d,0x140e2a);
     C shade=colors(0x6f4040,0x345677,0x532051);
     C highlight=colors(0xff985c,0xffcfca,0xf64864);
     C fog=colors(0xec805a,0xd98dac,0xc02660);
     C c=lerp(shadow,shade,L);
     F snow=sat(1.154-abs(dx)*.325)*smooth(23,79,h+42*twist(i*.02,j*.056,3));
     F fill=(k==0?.47:k==1?.34:.11)*(1-j*1./D);
     c=lerp(c,highlight,L*L*(.655-k*.119));
     if(mode==1)c=lerp(c,lerp(C(0x5375aa),C(0xffede4),L),snow);
     F density=.022+.19*(2-k)+.046*(1-j*1./D)+.23*exp(-max(h,0.)/58.);
     if(k==2)density*=.51;
     c=lerp(c,fog,density);
     c=c+colors(0xffb066,0xffc3be,0xff4b68)*(exp(-abs(sx)*5.7)*(.56+fill)*(1-.28*k));
     for(int p=max(y,0);p<top;p++)im.put(i,p,c+(C(0xffffff)*((rhsh(i,p)-.5)*.043)));
     top=y;
   }
 }
 im.save("land"+to_string(k));
}
void apron(){
 int w=2400,h=840;Img im(w,h);
 #pragma omp parallel for
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){
   F x=i*1./w,y=(j+1.)/h;
   F u=(x-.5)/(y+.052),v=1/(y+.052),s=u*.53+v*.22,t=v*.56-u*.41;
   F field=twist(2*s,2*t,6), grain=fbm(s*89,t*89,5);
   F prime=.39*twist(40*u,49*v,4)+.61*grain;
   F d=.05+.90*pow(1-y,3.4);
   F g=exp(-sq((x-.787)/(.102+.35*y)))*exp(-y*4.4);
   F cloud=field*.3+prime*.57+rhsh(i,j)*.13;
   F speckle=(rhsh(i+212,j+391)-.5)*.044+.1*(grain-.5);
   F refl=smooth(.315,.7,cloud);
   C c=lerp(C(0x0a0e17),C(0x3a3f4a),d+speckle+cloud*.289);
   c=c+C(0xffc484)*(g*(.27+.8*refl)+.074*exp(-y*5));
   F seam=fract(2.76*s+.003*prime);
   F edge=fract(t*2.21+.005*prime);
   F ra=.76*smooth(.003,.0008,seam)+.56*smooth(.003,.0005,edge);
   c=c*(1-ra);
   if(seam>.995)c=c*1.12;
   if((s>1.06&&s<1.101)||(s>1.115&&s<1.13))c=lerp(c,C(0xd69973),.22+refl*.56);
   F line=fract(s*34);
   if(line<.27&&s>.76&&s<.99&&edge<.14)c=lerp(c,C(0xe3c2ad),.3);
   if(rhsh(i+494,j+9661)>.9988)c=c*1.39;
   c=c+C(0xffffff)*((rhsh(i,j)-.5)*(.062+refl*.052));
   im.put(i,j,c);
 }
 im.save("apron");
}
int main(int argc,char**argv){
 mode=atoi(argv[1]);if(mode==0)apron();
 for(int k=0;k<3;k++)mountains(k);
 return 0;
}
