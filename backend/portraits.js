'use strict';
const path=require('node:path');
function sharp(){try{return require('sharp');}catch{try{return require(path.resolve(path.dirname(process.execPath),'../node_modules/sharp'));}catch{throw Object.assign(Error('Photo processing is unavailable. Install project dependencies with npm install.'),{status:503});}}}
let processing=0;
async function portrait(file,crop={}){
 if(!file||typeof file.name!=='string'||! /\.(jpe?g|png|webp)$/i.test(file.name)||typeof file.base64!=='string'||file.base64.length>7*1024*1024||file.base64.length%4!==0||! /^[A-Za-z0-9+/]*={0,2}$/.test(file.base64))throw Object.assign(Error('Choose a JPEG, PNG or WebP image up to 5 MB.'),{status:400});
 const bytes=Buffer.from(file.base64,'base64');if(!bytes.length||bytes.length>5*1024*1024||bytes.toString('base64')!==file.base64)throw Object.assign(Error('Choose an image up to 5 MB.'),{status:400});
 if(!crop||typeof crop!=='object'||Array.isArray(crop)||Object.keys(crop).some(k=>!['x','y','zoom'].includes(k)))throw Object.assign(Error('Use valid crop position and zoom controls.'),{status:400});const {x=.5,y=.5,zoom=1}=crop;if(![x,y,zoom].every(Number.isFinite)||x<0||x>1||y<0||y>1||zoom<1||zoom>3)throw Object.assign(Error('Use a valid photo crop and zoom from 1 to 3.'),{status:400});
 if(processing>=2)throw Object.assign(Error('Photo processing is busy. Try again shortly.'),{status:429});processing++;
 try{const S=sharp(),options={limitInputPixels:16000000,failOn:'warning'},meta=await S(bytes,options).metadata();if(!['jpeg','png','webp'].includes(meta.format)||meta.pages>1||meta.width>8192||meta.height>8192||meta.width<32||meta.height<32)throw Error('Unsupported image');
  const normalized=await S(bytes,options).rotate().png().toBuffer({resolveWithObject:true}),{width,height}=normalized.info,side=Math.max(1,Math.floor(Math.min(width,height)/zoom)),left=Math.round((width-side)*x),top=Math.round((height-side)*y);
  const full=await S(normalized.data,options).extract({left,top,width:side,height:side}).resize(384,384).webp({quality:82}).toBuffer(),thumb=await S(full).resize(64,64).webp({quality:78}).toBuffer();return {full,thumb};
 }catch(e){if(e.status)throw e;throw Object.assign(Error('This image could not be decoded safely. Use a still JPEG, PNG or WebP, 32–8192 pixels per side and at most 16 megapixels.'),{status:400});}finally{processing--;}
}
module.exports={portrait,sharp};
