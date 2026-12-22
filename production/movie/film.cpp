// Minimal offline renderer for the title sequence, consuming the game's drawing stream.
#include <cmath>
#include <cstdio>
#include <string>
#include <vector>
#include <algorithm>
#include <unordered_map>
#include <cstdint>
using namespace std;
using P=void*;
extern "C" {
P cairo_image_surface_create(int,int,int);
P cairo_image_surface_create_for_data(unsigned char*,int,int,int,int);
P cairo_create(P);
P cairo_get_source(P);
P cairo_pattern_create_radial(double,double,double,double,double,double);
P cairo_pattern_create_linear(double,double,double,double);
void cairo_pattern_add_color_stop_rgba(P,double,double,double,double,double);
void cairo_set_source(P,P);void cairo_pattern_set_filter(P,int);void cairo_pattern_destroy(P);
void cairo_set_source_rgba(P,double,double,double,double);void cairo_set_source_surface(P,P,double,double);
void cairo_rectangle(P,double,double,double,double);
void cairo_set_line_width(P,double);void cairo_paint_with_alpha(P,double);void cairo_clip(P);
void cairo_new_path(P);void cairo_save(P);void cairo_restore(P);void cairo_move_to(P,double,double);
void cairo_line_to(P,double,double);void cairo_close_path(P);void cairo_stroke(P);void cairo_fill(P);
void cairo_translate(P,double,double);void cairo_scale(P,double,double);void cairo_rotate(P,double);void cairo_surface_flush(P);
unsigned char* cairo_image_surface_get_data(P);
void cairo_select_font_face(P,const char*,int,int);
void cairo_set_font_size(P,double);void cairo_text_extents(P,const char*,double*);void cairo_show_text(P,const char*);
void cairo_set_antialias(P,int);void cairo_set_tolerance(P,double);
void cairo_surface_destroy(P);void cairo_destroy(P);
unsigned char* WebPDecodeBGRA(const uint8_t*,size_t,int*,int*);
void WebPFree(void*);
}
struct Frame{int w=0,h=0;P surf=nullptr;unsigned char* pixels=nullptr;};
unordered_map<string,Frame> store;
Frame& image(string path){
 auto& f=store[path]; if(f.surf)return f;
 FILE *in=fopen(("assets/"+path+".webp").c_str(),"rb");
 if(!in){fprintf(stderr,"Could not open %s\n",path.c_str());exit(1);}
 fseek(in,0,2);long n=ftell(in);rewind(in);
 vector<uint8_t> buf(n);fread(buf.data(),1,n,in);fclose(in);
 f.pixels=WebPDecodeBGRA(buf.data(),n,&f.w,&f.h);
 for(int i=0;i<f.w*f.h*4;i+=4)if(f.pixels[i+3]!=255)for(int k=0;k<3;k++)f.pixels[i+k]=int(f.pixels[i+k])*f.pixels[i+3]/255;
 f.surf=cairo_image_surface_create_for_data(f.pixels,0,f.w,f.h,4*f.w);
 return f;
}
P g;
double *pos;
double get(){return *pos++;}
string readStr(){int n=get();string s;for(int i=0;i<n;i++)s+=(char)get();return s;}
void color(uint32_t c,double a,P gr=nullptr,double stop=0){
 double r=(c>>24)/255.,green=((c>>16)&255)/255.,b=((c>>8)&255)/255.,alpha=a*(c&255)/255.;
 if(!gr)cairo_set_source_rgba(g,r,green,b,alpha);
 else cairo_pattern_add_color_stop_rgba(gr,stop,r,green,b,alpha);
}
void paint(){
 double alpha=get();int type=get();
 if(type==0){color(get(),alpha);return;}
 double x=get(),y=get(),r=type==2?get():0,u=get(),v=get(),s=type==2?get():0;
 P gradient=type==2?cairo_pattern_create_radial(x,y,r,u,v,s):cairo_pattern_create_linear(x,y,u,v);
 int n=get();
 while(n--){double offset=get();color(get(),alpha,gradient,offset);}
 cairo_set_source(g,gradient);cairo_pattern_destroy(gradient);
}
int main(int argc,char**argv){
 int w=atoi(argv[1]),h=atoi(argv[2]);
 P canvas=cairo_image_surface_create(0,w,h);
 g=cairo_create(canvas);cairo_set_tolerance(g,.24);cairo_set_antialias(g,4);
 vector<double> arr;int count=0;
 uint32_t total=0;
 while(fread(&total,4,1,stdin)){
   arr.resize(total);
   if(fread(arr.data(),8,total,stdin)!=total)return 7;
   pos=arr.data();auto last=pos+total;
   while(pos<last){
     int k=get();
     switch(k){
     case 0: cairo_save(g);break;
     case 1: cairo_restore(g);break;
     case 2:{auto x=get(),y=get();cairo_translate(g,x,y);break;}
     case 3:{auto x=get(),y=get();cairo_scale(g,x,y);break;}
     case 4:cairo_rotate(g,get());break;
     case 5:{double x=get(),y=get(),a=get(),b=get();paint();cairo_rectangle(g,x,y,a,b);cairo_fill(g);break;}
     case 6:cairo_new_path(g);break;
     case 7:{auto x=get(),y=get();cairo_move_to(g,x,y);break;}
     case 8:{auto x=get(),y=get();cairo_line_to(g,x,y);break;}
     case 9:cairo_close_path(g);break;
     case 10:paint();cairo_fill(g);break;
     case 11:cairo_set_line_width(g,get());paint();cairo_stroke(g);break;
     case 12:{
       auto path=readStr();auto &f=image(path);
       double x=get(),y=get(),a=get(),b=get(),opacity=get();
       cairo_save(g);cairo_translate(g,x,y);cairo_scale(g,a/f.w,b/f.h);
       cairo_set_source_surface(g,f.surf,0,0);cairo_pattern_set_filter(cairo_get_source(g),4);
       cairo_rectangle(g,0,0,f.w,f.h);cairo_clip(g);cairo_paint_with_alpha(g,opacity);cairo_restore(g);
       break;
     }
     case 13:{
       double x=get(),y=get(),size=get(),align=get();int f=get();auto text=readStr();paint();
       cairo_select_font_face(g,f==0?"Barlow Condensed":"Montserrat",0,1);
       cairo_set_font_size(g,size);
       double ext[6];cairo_text_extents(g,text.c_str(),ext);
       cairo_move_to(g,x-align*ext[2]-ext[0],y-.5*ext[3]-ext[1]);cairo_show_text(g,text.c_str());
       break;
     }
     default:fprintf(stderr,"bad command %d\n",k);return 9;
     }
   }
   cairo_surface_flush(canvas);fwrite(cairo_image_surface_get_data(canvas),4,w*h,stdout);
   if(++count%90==0)fprintf(stderr,"frame %d\n",count);
 }
 cairo_destroy(g);cairo_surface_destroy(canvas);
 for(auto &v:store){cairo_surface_destroy(v.second.surf);WebPFree(v.second.pixels);}
}

