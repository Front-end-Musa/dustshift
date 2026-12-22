const fs=require('fs'),{once}=require('events');
let arr=[],stack=[];
const RGBA=c=>parseInt(c.length===7?c.slice(1)+'ff':c.slice(1),16);
function printer(str){arr.push(str.length);for(let c of str)arr.push(c.charCodeAt(0))}
function brush(type,coords){
 return {type,coords,stops:[],addColorStop(k,v){this.stops.push(k,RGBA(v))}}
}
const native={
 globalAlpha:1,fillStyle:'#000000',strokeStyle:'#000000',lineWidth:1,
 save(){stack.push([this.globalAlpha,this.fillStyle,this.strokeStyle,this.lineWidth]);arr.push(0)},
 restore(){[this.globalAlpha,this.fillStyle,this.strokeStyle,this.lineWidth]=stack.pop();arr.push(1)},
 translate(x,y){arr.push(2,x,y)},scale(x,y){arr.push(3,x,y)},rotate(a){arr.push(4,a)},
 paint(c){arr.push(this.globalAlpha);if(typeof c==='string')arr.push(0,RGBA(c));else arr.push(c.type,...c.coords,c.stops.length/2,...c.stops)},
 fillRect(x,y,a,b){arr.push(5,x,y,a,b);this.paint(this.fillStyle)},
 beginPath(){arr.push(6)},moveTo(x,y){arr.push(7,x,y)},lineTo(x,y){arr.push(8,x,y)},closePath(){arr.push(9)},
 fill(){arr.push(10);this.paint(this.fillStyle)},stroke(){arr.push(11,this.lineWidth);this.paint(this.strokeStyle)},
 createLinearGradient(...c){return brush(1,c)},createRadialGradient(...c){return brush(2,c)},
 drawImage(obj,x,y,a,b){arr.push(12);printer(obj.path);arr.push(x,y,a,b,this.globalAlpha)},
 fillText(text,x,y){arr.push(13,x,y,parseFloat(this.font),this.textAlign==='left'?0:this.textAlign==='right'?1:.5,this.font.includes('Race')?0:1);printer(text);this.paint(this.fillStyle)}
};
for(const f of fs.readdirSync('assets'))if(f.endsWith('.webp')){const path=f.split('.')[0];A[path]={path,width:1}}
async function printFrame(){
 if(stack.length)throw new Error('Stack');
 if(arr.some(n=>!Number.isFinite(n)))throw new Error('Missing coordinate at '+arr.findIndex(n=>!Number.isFinite(n)));
 const output=Buffer.allocUnsafe(arr.length*8+4);output.writeUInt32LE(arr.length);Buffer.from(Float64Array.from(arr).buffer).copy(output,4);arr=[];
 if(!process.stdout.write(output))await once(process.stdout,'drain');
}
useScreen(native,+process.argv[2],+process.argv[3])
;
