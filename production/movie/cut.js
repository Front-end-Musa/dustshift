const sim=routes.map((t,i)=>{let r=new Run(routeAt(i),i);while(!r.done)r.tick(driver(t,r.p));return r});
const timeline=[0,3.6,6.6,9.6,11,13.8,16.6,18.0,20.8,23.6,27.6];
function still(t){
 let shot=timeline.findIndex(n=>n>t)-1;
 if(shot<0)shot=timeline.length-2;
 let local=t-timeline[shot],a=clamp(local/(timeline[shot+1]-timeline[shot])),v=ease(a);
 let id=shot<3?0:shot<6?1:shot<9?2:0;
 let r=sim[id],track=r.track;
 let time=local,car,drawHUD=false;
 function focus(x,y,zoom){
   g.translate(W/2,H/2);g.scale(zoom,zoom);g.translate(-x*W,-y*H);
 }
 function pass(begin,speed,cam){
    let secs=typeof begin==='number'?findTime(r.tape.list,begin):r.time-begin.end;
    time=secs+local*speed;
    car=sample(r.tape,time);highway(track,car,id,time,cam);drawHUD=true
 }
 g.save();
 switch(shot){
   case 0:
     focus(mix(.487,.552,v),mix(.607,.57,v),2.06-1.02*v);
     studio(track,id,local,-1,1-v*2,1.11,true);break;
   case 1:pass(16,1.16,{lens:1.002+.142*(1-v),rise:.91,follow:.82+.217*v,slide:-1.36*(1-v),tilt:.018*(1-v)});break;
   case 2:pass(923,1.14,{rise:.942+.11*v,slide:.73*sin(a*PI),tilt:-.014,follow:1.022});break;
   case 3:
     focus(.557-.049*v,.501,1.36-.34*v);studio(track,id,t,6,v,1.013,true);break;
   case 4:pass(408,.991,{rise:.917-.193*v,lens:1.035,follow:.792+.18*v,slide:1.061*(1-v)});break;
   case 5:pass(2480,1.41,{lens:1.031,slide:-.72*v,follow:.963,tilt:.018*(1-v)});break;
   case 6:
     focus(.463+.038*v,.532,1.4-.38*v);studio(track,id,t,42,-1+v,1.011,true);break;
   case 7:pass(1341,1.16,{lens:1.039,slide:.091-.491*v,tilt:.016*sin(v*TAU),follow:.903});break;
   case 8:pass({end:2.946},1.064,{rise:.89,follow:.984-.31*v,slide:.638*(1-v)});break;
   case 9:
     focus(.501,.541,1.071-.069*v);studio(track,id,local,-1,.54-v,1);break;
 }
 g.restore();
 if(drawHUD){
   const x=.061*W,y=.811*H,unit=H/900;
   rect(0,H*.66,W,H*.34,gradient(0,H*.66,0,H,0,'#060b1600',1,'#060b16a9'));
   g.save();g.translate(x,y);g.scale(unit,unit);
   decal(String(Math.floor(car.v*3.6)),0,-15,79,'#fff4e7','left');
   decal('KM/H',112,0,21,'#feefdd','left');
   for(let j=0;j<18;j++)poly(j/18<car.power?track.boost:'#ececf053',j*9,24,j*9+6,24,j*9+11,14,j*9+5,14);
   g.restore();
   const l=.94*W;
   g.save();g.translate(l,y);g.scale(unit,unit);
   decal(track.name.toUpperCase(),0,1,34,'#fff8ed','right');
   rect(-172,21,172,3,'#f9f3dc58');rect(-172,21,172*car.s/track.length,3,track.hue);
   g.restore()
 }
 if(shot===9){
   g.save();g.globalAlpha=ease(a/.151);
   filmLogo(W*.065-W*.045*(1-ease(a/.19)),H*.224,W*.331);
   g.restore()
 }
 if([3,6,9].includes(shot)&&a<.106){
    g.save();g.globalAlpha=.594*pow(1-a/.106,2);rect(0,0,W,H,id===1?'#bcfffc':'#ffd1aa');g.restore();
 }
 if(shot===9&&a>.95){g.save();g.globalAlpha=ease((a-.95)/.05);rect(0,0,W,H,'#060916');g.restore()}
 const bars=H*.046;
 rect(0,0,W,bars,'#06080e');rect(0,H-bars,W,bars+1,'#06080e');
}
(async()=>{
 const test=process.argv[4]==='test',fps=30;
 for(let j=0;j<(test?20:Math.round(fps*timeline.at(-1)));j++){
   let i=floor(j/2);
   still(test?mix(timeline[i],timeline[i+1],j%2?.865:.12):j/fps);
   await printFrame();
 }
})();
