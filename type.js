// A slanted, two-line wordmark drawn in its own 100-unit grid.
const glyph={
 'D':[[0,0,83,0,100,19,100,79,81,100,0,100],[30,26,30,74,63,74,70,67,70,32,64,26]],
 'U':[[0,0,30,0,30,69,36,75,64,75,70,69,70,0,100,0,100,83,84,100,16,100,0,83]],
 'S':[[16,0,100,0,100,24,34,24,29,29,29,35,34,40,85,40,100,55,100,84,84,100,0,100,0,76,66,76,71,71,71,65,67,61,15,61,0,46,0,16]],
 'T':[[0,0,100,0,100,26,65,26,65,100,35,100,35,26,0,26]],
 'H':[[0,0,30,0,30,37,70,37,70,0,100,0,100,100,70,100,70,62,30,62,30,100,0,100]],
 'I':[[0,0,30,0,30,100,0,100]],
 'F':[[0,0,100,0,100,25,30,25,30,42,87,42,87,66,30,66,30,100,0,100]]};
const letters=(str,wid,h,x,y)=>{
 let factor=wid/(str.length*107-(str.includes('I')?70:0)-7),result=[];
 for(const char of str){
  result.push(glyph[char].map(v=>v.map((a,i)=>i%2===0?x+a*factor+(100-(v[i+1]*h/100+y))*.298:y+a*h/100)));
  x+=factor*(char==='I'?37:107)
 }
 return result;
};
function logoLines(wide=false){
 return wide?[letters('DUST',415,100,0,0),letters('SHIFT',452,100,423,0)]:[letters('DUST',440,100,32.3,0),letters('SHIFT',445,100,32.3,108)]
}
function logoSVG(wide=false){
 let lines=logoLines(wide);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(wide?905:503)+'" height="'+(wide?100:208)+'" viewBox="0 0 '+(wide?'905 100':'503 208')+'" role="img" aria-label="Dustshift">'+lines.map((xs,i)=>'<path fill="'+(i?'#ff672d':'#fff4df')+'" fill-rule="evenodd" d="'+xs.map(r=>r.map(v=>'M'+v.map(n=>n.toFixed(2)).join(' ')+'Z').join('')).join('')+'"/>').join('')+'</svg>'
}
function filmLogo(x,y,width,wide=false){
 const lines=logoLines(wide);
 g.save();g.translate(x,y);g.scale(width/(wide?905:503),width/(wide?905:503));
 lines.forEach((row,i)=>{
   g.fillStyle=i?'#ff672d':'#fff4df';
   for(const paths of row){
     g.beginPath();
     for(const v of paths){g.moveTo(v[0],v[1]);for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);g.closePath()}
     g.fill();
   }
 });
 g.restore()
}
