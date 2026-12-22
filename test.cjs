'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict');
const source=files=>files.map(f=>fs.readFileSync(f,'utf8')).join('\n');
const api=new Function(source(['engine.js','paint.js','model.js','type.js'])+'\nreturn {routeAt,Run,Model,driver,findTime,place,sample,format,cars:3};')();
const {routeAt,Run,Model,driver,findTime,place,sample,format}=api;
const asset=name=>fs.existsSync('assets/'+name);
const html=source(['dist/index.html']);
assert(!html.includes('/*#'));
assert(!html.includes('src="http'));
assert(!html.match(/\bfetch\s*\(|\bXMLHttpRequest\b|<audio|<video|<iframe/));
assert(html.includes("connect-src 'none'"));
const scripts=html.split('<script>')[1].split('</script>')[0];
new Function(scripts);
assert.equal((html.match(/<script>/g)||[]).length,1);
const ids=new Set([...html.matchAll(/\bid="([\w-]+)"/g)].map(d=>d[1]));
const missing=[...scripts.matchAll(/\b(?:by|show|textIn|widthOf|click)\('([a-zA-Z]+)'/g)].map(d=>d[1]).filter(k=>!ids.has(k));
assert.deepEqual(missing,[]);
assert.equal(format(59.9997),'01:00.000');
const bytes=fs.readFileSync('assets/astra.bin');
const mesh=new Model(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
const trial=(n,auto)=>{
 const track=routeAt(n),r=new Run(track,n);
 while(!r.done&&r.time<145){
   const ctrl=auto?driver(track,r.p):{steer:0};
   r.tick(ctrl);
   assert(Math.abs(r.p.x)<=7.18 && r.p.s>=0 && r.p.power>=0 && r.p.power<=1 && r.p.v<=109);
 }
 assert(r.done);return r
};
for(let i=0;i<3;i++){
 for(let k=0;k<48;k++)assert(asset(i+'_spin'+k+'.webp'));
 for(let a=-24;a<=24;a+=3)assert(asset(i+'_car'+a+'.webp'));
 for(let k=0;k<3;k++)assert(asset('land'+k+i+'.webp'));
 assert(asset(i+'_hero.webp')&&asset('sky'+i+'.webp'));
 const t=routeAt(i),r=trial(i,true),neutral=trial(i,false);
 assert.equal(r.p.pads,t.charges.length);assert.equal(place(t,r.time),0);
 assert.equal(place(t,neutral.time),-1);
 assert.equal(r.splits.length,2);
 const archive=JSON.parse(JSON.stringify(r.tape));
 assert(archive.list.every((x,i)=>i===0||x[0]>=archive.list[i-1][0]));
 assert(Math.abs(sample(archive,r.time).s-t.length)<2.5);
 for(let frame=0;frame<r.frames.length-3;frame+=37){
    const p=r.frames[frame],q=sample(archive,frame/60);
    assert(Math.abs(p.s-q.s)<.09&&Math.abs(p.x-q.x)<.16)
 }
 const retry=new Run(t,i,archive);
 while(retry.splits.length<1)retry.tick(driver(t,retry.p));
 for(let k=0;k<36;k++)retry.tick(driver(t,retry.p));
 const p=retry.p,prevTime=retry.time;
 for(let j=0;j<150;j++)retry.tick({back:true});
 assert.equal(retry.rewind,0);
 assert.equal(retry.splits.length,0);
 assert(Math.abs(prevTime-retry.time-5)<1e-6);
 for(let j=0;j<300;j++)retry.tick(driver(t,retry.p));
 assert.deepEqual(retry.p,p);
 while(!retry.done)retry.tick(driver(t,retry.p));
 assert.deepEqual(retry.tape,r.tape);
 console.log(t.name,'all pads',r.p.pads,'reference',format(r.time),'no steering',format(neutral.time),'replay',JSON.stringify(archive).length,'bytes');
}
for(let i=-1;i<8;i++){
 mesh.id=i;mesh.isolate=i!==-1;mesh.amount=1;mesh.yaw=-.93;
 let data=mesh.render(810,480,0);
 let n=0;for(let k=3;k<data.length;k+=4)n+=data[k]>0;
 assert(n>1500,'No geometry on assembly '+i);
 if(mesh.isolate)assert(mesh.parts.every(id=>id===255||id===i))
}
console.log('Verified all 8 assembly groups and',mesh.fcount,'triangles.');
console.log('Build, asset, driving, rewind and replay checks passed.');
