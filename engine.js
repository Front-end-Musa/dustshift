/* DUSTSHIFT | fixed-step time trial and replay engine */
const PI=Math.PI, TAU=2*PI, {sin,cos,abs,floor,min,max,sqrt,pow}=Math;
const clamp=(a,l=0,h=1)=>min(h,max(l,a)), mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>(x=clamp(x),x*x*(3-2*x)), rem=(n,d)=>n-d*floor(n/d);
function hash(i){i=(Math.imul(i,374761393)+1442695041)|0;i=Math.imul(i^(i>>>13),1274126177);return ((i^(i>>>16))>>>0)/4294967296}
const names=['Porcelain','Carbon','Solar'];
// Each course stores distance, heading tangent and elevation at its landmarks.
const routes=[
 {name:'Ember Pass',length:4200,level:'Easy',zones:[51,58,65],hue:'#ff742e',boost:'#54f7f5',road:'#353441',dirt:'#90544a',fog:'#ffab7a',rim:'#fb6331',line:'#fce0ae',sky:'#553948',grip:1,sections:[[0,0,0],[200,0,0],[490,0.68,11],[840,-.38,2],[1140,-.82,-9],[1490,.43,19],[1830,.1,4],[2090,-.61,-7],[2310,-.58,1],[2610,.68,14],[2860,.54,6],[3150,-.33,3],[3430,-.73,-15],[3730,.63,9],[3980,0,2],[4200,0,2]],tunnels:[[1110,1305],[2690,2910]],pads:[0,1,-1,-1,1,0,-1,1,1,0,1,-1,0,1]},
 {name:'Polar Run',length:5100,level:'Medium',zones:[61,70,78],hue:'#65eaff',boost:'#60ffda',road:'#293949',dirt:'#8da6c7',fog:'#9abacf',rim:'#35bddd',line:'#edfcff',sky:'#30465f',grip:.84,sections:[[0,0,0],[182,0,0],[400,-.58,6],[650,.61,18],[923,.81,-4],[1190,-.55,-23],[1430,-.64,-9],[1730,.32,16],[1940,-.31,22],[2160,.63,9],[2460,-.61,3],[2700,-.8,-20],[3010,.71,-2],[3260,-.47,12],[3480,-.74,2],[3780,.61,9],[4090,.17,-17],[4350,-.64,-16],[4550,.31,2],[4740,.67,13],[4930,0,2],[5100,0,2]],tunnels:[[715,860],[2645,2910],[4130,4290]],pads:[0,-1,1,1,-1,0,1,-1,-1,0,1,1,-1,-1,1,0,1]},
 {name:'Neon Divide',length:6000,level:'Hard',zones:[71,81,94],hue:'#ff5eaa',boost:'#45faff',road:'#29233d',dirt:'#321a3c',fog:'#a84274',rim:'#fe4081',line:'#f9c3da',sky:'#271335',grip:.96,sections:[[0,0,0],[155,0,0],[380,.91,11],[561,-.39,1],[763,-.78,-15],[990,.62,4],[1200,.82,9],[1450,-.84,-24],[1630,-.76,-20],[1910,.66,5],[2130,-.59,19],[2365,.71,0],[2580,.67,-4],[2830,-.78,-9],[3010,.28,10],[3210,.52,11],[3450,-.92,1],[3650,-.54,-23],[3870,.84,-14],[4100,-.42,2],[4360,.64,6],[4580,-.87,12],[4800,.24,2],[5060,.68,-25],[5280,-.62,-16],[5450,-.85,-1],[5660,.45,11],[5860,0,2],[6000,0,2]],tunnels:[[480,720],[1530,1810],[3050,3260],[4285,4560],[5350,5530]],pads:[0,1,-1,1,1,-1,0,1,0,-1,1,-1,0,1,1,-1,0,-1,1,0]}
];
const STEP=4, ROAD=7.8, RATE=60, REWIND=5*RATE;
const format=sec=>{
 if(!Number.isFinite(sec)||sec<=0)return '00:00.000';
 let ms=Math.round(sec*1000);
 return String(floor(ms/60000)).padStart(2,'0')+':'+String(floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
};
function routeAt(index){
 const t=routes[index];if(t.data)return t;
 t.id=index;t.data=[];t.charges=[];t.gates=[];
 const sect=t.sections;
 let j=0,x=0;
 for(let i=0;i<=t.length+1200;i++){
  while(j<sect.length-2&&sect[j+1][0]<i)j++;
  const [s,a,y]=sect[j],[end,b,q]=sect[j+1],u=clamp((i-s)/(end-s));
  const dir=mix(a,b,ease(u)),bend=(b-a)*6*u*(1-u)/(end-s);
  x+=dir;
  t.data.push({x,y:mix(y,q,ease(u)),dir,bend,grade:6*u*(1-u)*(q-y)/(end-s)});
 }
 const N=t.length/300;
 for(let k=0;k<N;k++) t.charges.push({s:132+k*300,x:t.pads[k]*4.55});
 for(let i=1;i<3;i++)t.gates.push(Math.round(t.length*i/3/4)*4);
 return t;
}
function at(t,s){
 s=clamp(s,0,t.data.length-2);let i=floor(s),a=t.data[i],b=t.data[i+1],r=s-i;
 return {x:mix(a.x,b.x,r),y:mix(a.y,b.y,r),dir:mix(a.dir,b.dir,r),bend:mix(a.bend,b.bend,r),grade:mix(a.grade,b.grade,r)};
}
function startState(){return {s:0,x:0,v:0,steer:0,lat:0,power:.48,boost:0,pads:0,last:-1,edge:0,flash:0,brake:0,impact:0,top:0}}
function advance(t,state,ctrl){
 const p={...state}, dt=1/RATE,grip=t.grip;
 const road=at(t,p.s+6),bend=road.bend;
 const brake=!!ctrl.brake,boost=ctrl.boost&&p.power>0&&!brake;
 const edge=abs(p.x)>6.92;
 p.flash=max(0,p.flash-.035);p.impact=max(0,p.impact-.05);
 p.steer=mix(p.steer,clamp(ctrl.steer,-1,1),.235*grip);
 p.brake=mix(p.brake,+brake,.26);
 p.boost=mix(p.boost,+boost,.126);
 p.power=clamp(p.power+(boost?-.248:ctrl.boost?0:.009)*dt);
 const target=(boost?109:74.8)-(edge?33:0);
 let accel=brake?-36:p.v<target?(boost?25:13+9*(1-p.v/target)):-min((p.v-target)*2.8,edge?36:18);
 p.v=clamp(p.v+accel*dt,brake?min(14,p.v):0,109);
 p.edge=mix(p.edge,+edge,.16);
 p.top=max(p.v,p.top);
 // Lateral inertia and corner load both depend on speed.
 let side=p.steer*(14.2+min(10,p.v*.134))*min(1,p.v/26);
 let outward=bend*p.v*p.v*.213;
 const friction=grip*(brake?1.28:1);
 p.lat=mix(p.lat,side-outward-(p.x*.12),.116*friction);
 p.x+=p.lat*dt;
 if(abs(p.x)>7.18){
   if(!p.impact&&abs(p.lat)>3.55){p.v*=.91;p.impact=1}
   p.x=Math.sign(p.x)*7.17;p.lat*=-.19;
 }
 p.s+=p.v*dt;
 let i=floor((p.s-132)/300),pad=t.charges[i];
 if(pad&&p.last!==i&&p.s<pad.s+27&&abs(p.x-pad.x)<2.34){
   p.power=clamp(p.power+.34);p.pads++;p.flash=1;p.last=i;
   p.v=min(109,p.v+6.2);
 }
 return p;
}
function eventAt(p,color){return [Math.round(p.s*100),Math.round(p.x*100),Math.round(p.v*10),Math.round(p.steer*100),Math.round(p.boost*100),Math.round(p.lat*10),Math.round(p.power*100),p.pads,Math.round(p.edge*100),Math.round(p.brake*100),color]}
function encode(states,t,color,time){
 let list=[];
 for(let i=0;i<states.length;i+=3)list.push(eventAt(states[i],color));
 if((states.length-1)%3)list.push(eventAt(states[states.length-1],color));
 return {time,color,list,route:t.id};
}
function sample(tape,sec){
 const list=tape.list,frame=clamp(sec*20,0,list.length-1);
 let a=list[floor(frame)],b=list[min(floor(frame)+1,list.length-1)];
 const k=i=>mix(a[i],b[i],frame%1);
 return {s:k(0)/100,x:k(1)/100,v:k(2)/10,steer:k(3)/100,boost:k(4)/100,lat:k(5)/10,power:k(6)/100,pads:a[7],edge:k(8)/100,brake:k(9)/100,impact:0,flash:0};
}
function findTime(frames,s,step=.05){
 let a=0,b=frames.length-1;while(a+1<b){const p=(a+b)>>1;if(frames[p][0]<s*100)a=p;else b=p}
 return (a+clamp((s*100-frames[a][0])/max(.0001,frames[b][0]-frames[a][0])))*step
}
function place(t,time){return t.zones.findIndex(z=>time<=z)}
const awards=['Gold','Silver','Bronze'];
class Run{
 constructor(t,color,best=null){
 this.track=t;this.color=color;this.best=best;this.frames=[startState()];this.rewind=REWIND;this.reversing=false;this.done=false;this.finish=0;this.splits=[];this.marks=[];
 }
 get p(){return this.frames[this.frames.length-1]}
 get time(){return this.finish||(this.frames.length-1)/RATE}
 tick(ctrl){
 if(this.done)return;
 this.reversing=ctrl.back&&this.rewind>0;
 if(this.reversing){
   let n=min(this.frames.length-1,2,this.rewind);this.rewind-=n;this.frames.length-=n;
   while(this.splits.length&&this.splits[this.splits.length-1].time>this.time)this.splits.pop();
   while(this.marks.length&&this.marks[this.marks.length-1].time>this.time)this.marks.pop();
   return;
 }
 const a=this.p,b=advance(this.track,a,ctrl),t=this.track;
 this.frames.push(b);
 if(b.pads>a.pads)this.marks.push({s:b.s,time:this.time});
 const gate=t.gates[this.splits.length];
 if(gate!==undefined&&b.s>=gate){
   const target=this.best?findTime(this.best.list,gate):t.zones[0]*(this.splits.length+1)/3;
   this.splits.push({time:this.time,delta:this.time-target});
 }
 if(b.s>=t.length){
   this.finish=this.time-(b.s-t.length)/max(.001,b.s-a.s)/RATE;
   this.done=true;this.tape=encode(this.frames,t,this.color,this.time);
 }
 }
}
// Reference driver used to choreograph demonstration shots and stress-test the course.
function driver(t,p){
 const target=t.charges.find(a=>a.s+20>p.s),goal=target?target.x:0;
 const bend=at(t,p.s+min(28,p.v*.29)).bend;
 const command=(goal-p.x)*2.84-p.lat*.22;
 return {steer:clamp((command+ (p.x*.12)+bend*p.v*p.v*.209)/(14.2+min(10,p.v*.134)),-1,1),boost:p.power>.18||p.boost>.34&&p.power>.006,brake:false}
}
