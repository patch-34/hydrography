// Build only when the palette, shading or input DEM changes.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,ImageData}=require('@napi-rs/canvas');
const [input,output]=process.argv.slice(2);
const source=fs.readFileSync(path.join(__dirname,'../src/terrain.js'),'utf8').split('const terrain=')[0];
const {reliefPixels,groundStep}=Function(source+';return {reliefPixels,groundStep}')();
const packs={},index={};
fs.mkdirSync(output,{recursive:true});
for(const f of fs.readdirSync(input).sort()){
 if(!f.endsWith('.grid'))continue;
 const key=f.split('.')[0],[z,x,y]=key.split('-').map(Number),group=[z,x>>2,y>>2].join('-');
 const d=fs.readFileSync(path.join(input,f)),a=new Int16Array(d.buffer,d.byteOffset,d.length/2),s=Math.sqrt(a.length),n=s-18;
 const canvas=createCanvas(2*n,n);
 const pixels=reliefPixels(a,s,9,n,groundStep(z,y,n));
 canvas.getContext('2d').putImageData(new ImageData(pixels,2*n,n),0,0);
 const compact=process.argv.includes('--compact');
 const webp=canvas.toBuffer('image/webp',compact?(z<=6?53:63):(z<=6?69:75));
 const pack=packs[group]??={parts:[],offset:0};
 index[key]=[pack.offset,webp.length];
 pack.parts.push(webp);pack.offset+=webp.length;
}
for(const [group,p] of Object.entries(packs))fs.writeFileSync(path.join(output,group+'.bin'),Buffer.concat(p.parts));
fs.writeFileSync(path.join(output,'index.json'),JSON.stringify(index));
console.log(Object.keys(index).length,'tiles in',Object.keys(packs).length,'packs')
