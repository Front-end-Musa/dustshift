let model=null,orbit=null,slideStart=0,destination=1,source=0,settle=0;
const display=by('assembly'),ctx=display.getContext('2d');
function updateModel(){
 const m=model;
 by('parts').value=String(m.id);by('amount').value=Math.round(m.amount*100);by('amount').disabled=!!m.isolate;
 textIn('amountText',Math.round(m.amount*100)+'%');
 by('solo').disabled=m.id<0;by('solo').setAttribute('aria-pressed',!!m.isolate);
 by('modelSpin').setAttribute('aria-pressed',m.spin);by('modelMinus').disabled=m.zoom<.65;by('modelPlus').disabled=m.zoom>=2.6;
 by('animateParts').disabled=!!m.isolate;
 textIn('countFaces',m.isolate?units[m.id]:m.fcount.toLocaleString('en-US')+' triangles');
 dirty=true;
}
function selectPart(n){
 model.id=n;
 if(n<0)model.isolate=false;
 updateModel()
}
function separate(n){
 source=model.amount;destination=n;
 if(!motion){model.amount=n;slideStart=0}else slideStart=performance.now();
 updateModel()
}
function resetModel(){
 const m=model;
 m.isolate=false;m.id=-1;m.spin=false;m.yaw=-.935;m.pitch=.389;m.zoom=1.11;m.amount=0;
 separate(1)
}
function viewModel(){
 if(pending)return;
 ++busySpin;autoSpin=false;
 if(!model){
  model=new Model(Uint8Array.from(atob(shape),ch=>ch.charCodeAt(0)).buffer);
  by('parts').innerHTML=['Full assembly',...units].map((name,i)=>'<option value="'+(i-1)+'">'+name+'</option>').join('')
 }
 setMode('inspection');resetModel()
}
function closeModel(){setMode('garage');orbit=null;paintUI()}
function modelZoom(n){model.zoom=clamp(model.zoom+n,.6,2.6);updateModel()}
function drawModel(time,dt){
 if(!model)return;
 if(slideStart){
   const a=clamp((time-slideStart)/1200);
   model.amount=mix(source,destination,ease(a));if(a===1)slideStart=0;updateModel()
 }
 if(model.spin){model.yaw+=dt*.46;dirty=true}
 if(!dirty&&(!settle||time<settle))return;
 const r=display.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const moving=orbit||slideStart||model.spin;
 const ratio=moving?min(1,876/max(r.width,r.height)):min(2,2080/max(r.width,r.height));
 const width=Math.round(r.width*ratio),height=Math.round(r.height*ratio);
 if(display.width!==width||display.height!==height){display.width=width;display.height=height}
 const img=model.render(width,height,paintIndex);
 ctx.putImageData(new ImageData(img,width,height),0,0);
 dirty=false;settle=moving?time+130:0;
}
function inspectKey(k){
 if(k==='Escape'||k==='KeyX'){closeModel();return}
 let m=model;
 if(k==='ArrowLeft'||k==='ArrowRight')m.yaw+=k==='ArrowLeft'?-.125:.125;
 if(k==='ArrowUp'||k==='ArrowDown')m.pitch=clamp(m.pitch+(k==='ArrowUp'?.085:-.085),-1.48,1.48);
 if(k==='Equal'||k==='Minus')modelZoom(k==='Equal'?.12:-.12);
 if(k==='Space'&&!m.isolate)separate(m.amount>.53?0:1);
 updateModel()
}
display.onpointerdown=e=>{
 if(orbit)return;
 display.setPointerCapture(e.pointerId);
 orbit={x:e.clientX,y:e.clientY,yaw:model.yaw,pitch:model.pitch,id:e.pointerId,moved:false};
 model.spin=false;updateModel()
};
display.onpointermove=e=>{
 if(!orbit||orbit.id!==e.pointerId)return;
 const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y;
 if(abs(dx)+abs(dy)<4&&!orbit.moved)return;
 orbit.moved=true;model.yaw=orbit.yaw+dx*TAU/min(850,screenWidth*1.28);model.pitch=clamp(orbit.pitch+dy*PI/min(570,screenHeight*.86),-1.49,1.49);dirty=true
};
display.onpointerup=e=>{
 if(!orbit||orbit.id!==e.pointerId)return;
 if(!orbit.moved){
   const r=display.getBoundingClientRect(),x=floor((e.clientX-r.left)*model.width/r.width),y=floor((e.clientY-r.top)*model.height/r.height);
   let n=model.parts[y*model.width+x];
   selectPart(n===255||n===model.id||n==null?-1:n)
 }
 orbit=null;dirty=true
};
display.onlostpointercapture=()=>{orbit=null;dirty=true};
display.onwheel=e=>{e.preventDefault();modelZoom(-Math.sign(e.deltaY)*.1)};
by('amount').oninput=e=>{slideStart=0;model.amount=+e.target.value/100;updateModel()};
by('parts').onchange=e=>selectPart(+e.target.value);
click('modelSpin',()=>{model.spin=!model.spin;updateModel()});
click('modelMinus',()=>modelZoom(-.18));click('modelPlus',()=>modelZoom(.18));
click('modelReset',resetModel);click('solo',()=>{model.isolate=!model.isolate;if(model.isolate){slideStart=0}updateModel()});
click('animateParts',()=>separate(model.amount>.53?0:1));click('toGarage',closeModel);click('explode',viewModel);
