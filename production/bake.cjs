// Process the original Cycles frames. Leave opaque hard edges and alpha intact.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const root=path.join(__dirname,'render'),out=path.join(__dirname,'../assets');
function finish(data,w,h){
 const dest=Buffer.from(data);
 const curve=Float32Array.from({length:766},(_,i)=>Math.exp(-0.5*(i/74)**2));
 const stride=w*4;
 const off=[-stride-4,-stride,-stride+4,-4,4,stride-4,stride,stride+4];
 // Edge-aware smoothing in the display colour space for the turntable.
 for(let y=2;y<h-2;y++){
  for(let x=2;x<w-2;x++){
   const i=y*stride+x*4;
   if(data[i+3]<250)continue;
   let a=0,b=0,c=0,d=0,dr=0,dg=0,db=0;
   for(let delta of off){
    const j=i+delta;
    if(data[j+3]<235)continue;
    const r=data[j],g=data[j+1],bl=data[j+2],m=Math.abs(data[i]-r)+Math.abs(data[i+1]-g)+Math.abs(data[i+2]-bl);
    const weight=curve[m];
    a+=r*weight;b+=g*weight;c+=bl*weight;d+=weight;
    dr+=r;dg+=g;db+=bl
   }
   if(d<.002)continue;
   let r=a/d,g=b/d,bl=c/d;
   let amount=Math.min(.86,d*.229);
   const diff=Math.abs(dr/8-data[i])+Math.abs(dg/8-data[i+1])+Math.abs(db/8-data[i+2]);
   if(d<1.35&&diff>104){
     let s=0;
     for(let delta of off){
       let j=i+delta;s+=Math.abs(data[j]-dr/8)+Math.abs(data[j+1]-dg/8)+Math.abs(data[j+2]-db/8)
     }
     if(s<449){r=dr/8;g=dg/8;bl=db/8;amount=.65}
   }
   dest[i]=Math.round(data[i]+(r-data[i])*amount);dest[i+1]=Math.round(data[i+1]+(g-data[i+1])*amount);dest[i+2]=Math.round(data[i+2]+(bl-data[i+2])*amount)
  }
 }
 return dest
}
async function bake(file){
 const dest=path.join(out,path.basename(file).replace(/\.png$/,'.webp'));
 const hero=path.basename(file).includes('hero'),race=path.basename(file).includes('car');
 let raw=sharp(file);
 if(!hero&&!race){
    let {data,info}=await raw.ensureAlpha().raw().toBuffer({resolveWithObject:true});
    data=finish(data,info.width,info.height);
    data=finish(data,info.width,info.height);
    raw=sharp(data,{raw:{width:info.width,height:info.height,channels:4}})
 }
 await raw.webp({quality:hero?94:race?88:86,alphaQuality:90,effort:5,smartSubsample:true}).toFile(dest)
}
if(require.main===module){
 (async()=>{
  const chosen=fs.readdirSync(root).filter(f=>/^[012]_(spin\d+|car-?\d+|hero)\.png$/.test(f));
  if(!chosen.length)throw Error('No vehicle frames in production/render');
  for(const file of chosen)await bake(path.join(root,file));
  console.log('Converted',chosen.length,'renders')
 })()
}
module.exports=bake;
