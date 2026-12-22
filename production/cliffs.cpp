#define main skyMain
#include "world.cpp"
#undef main
constexpr int W=800,H=664,D=398;
void rock(int seed){
 vector<F> grid(W*D);
 Img pic(W,H);
 #pragma omp parallel for
 for(int j=0;j<D;j++)for(int i=0;i<W;i++){
   F x=(i-400)/400.,v=(j-205)/205.;
   F n=twist(x*2+seed*13,v*1.63,5);
   F small=twist(11*x+seed*13,7*v,6);
   F grit=fbm(seed*31+36*x,27*v,4);
   F m=0;
   for(int k=0;k<8;k++){
     int id=seed*77+k;
     F center=(rhsh(id,78)-.5)*1.46,depth=(rhsh(id,329)-.54)*1.22;
     F r=sqrt(sq(x-center)+sq(v-depth)*.65);
     F z=1-r/(.26+rhsh(id,84)*.34);
     F hill=sat(z+.48*(n-.45)+.28*(small-.49)+.185*(grit-.49));
     if(!mode&&seed%3!=2)hill=lerp(hill,smooth(.44,.56,hill),.61);
     m=max(m,(.26+rhsh(id,24)*.74)*hill);
   }
   F ridge=pow(max(0.,1-abs(x)),.36)*sat((n*.6+small*.31+grit*.19)*.23);
   grid[j*W+i]=(m*.96+ridge)*smooth(1,.81,abs(x))*smooth(1,.56,abs(v));
 }
 F mx=*max_element(grid.begin(),grid.end());
 for(auto& p:grid)p=p*597/mx;
 for(int i=1;i<W-1;i++){
   int lim=634;
   for(int j=D-2;j>0;j--){
    int o=i+W*j;F v=grid[o];int y=634-int(v);
    if(y>=lim)continue;
    F dx=(grid[o+1]-grid[o-1])*.5,dz=(grid[o+W]-grid[o-W])*.5;
    F L=sat((.43-.849*dx+.184*dz)/sqrt(1+dx*dx+dz*dz));
    F f=fbm(12.*i/W,15.*j/D,4);
    C deep=mode?C(0x29375b):C(0x311f31),shade=mode?C(0x738bbc):C(0xa6503b);
    C lite=mode?C(0xfff1e7):C(0xffa05b);
    C col=lerp(deep,shade,clamp(.185+L*.91+f*.18-.17*F(j)/D,0.,1.));
    col=lerp(col,lite,L*L*.684);
    if(mode)col=lerp(col,lite,sat(.84-.097*abs(dx))*smooth(18,252,v));
    for(int k=y;k<lim;k++){
      F trace=fbm(i*.015,k*.19-.002*i,5);
      F band=(.88+.15*trace+.13*rhsh(i,k));
      pic.put(i,k,col*band,smooth(634,622,k));
    }
    lim=y;
   }
 }
 pic.save("crag"+to_string(seed));
}
int main(){
 for(mode=0;mode<2;mode++)for(int k=0;k<5;k++)rock(k);
 // Semi-transparent film grain for the road surface
 mode=0;Img road(1100,418);
 for(int i=0;i<1100;i++)for(int j=0;j<418;j++){
   F n=fbm(i*.86,j*.32,4),v=twist(i*.133,j*.059,5);
   F p=rhsh(i,j)*.47+n*.42+v*.11-.5;
   road.put(i,j,p>0?C(0xf1e8dc):C(0x0),sat(abs(p)*.55)*smooth(0,151,j));
 }
 road.save("grit");
}
