const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const https=require('https');
const ROOT=__dirname;
function cloudinaryConfigured(){return !!(process.env.CLOUDINARY_CLOUD_NAME&&process.env.CLOUDINARY_API_KEY&&process.env.CLOUDINARY_API_SECRET);}
function uploadCloudinary(buffer,ext){return new Promise((resolve,reject)=>{
  const cloud=process.env.CLOUDINARY_CLOUD_NAME, key=process.env.CLOUDINARY_API_KEY, secret=process.env.CLOUDINARY_API_SECRET;
  const folder=(process.env.CLOUDINARY_FOLDER||'nexora-restaurant').replace(/^\/+|\/+$/g,'');
  const timestamp=Math.floor(Date.now()/1000), publicId='menu-'+crypto.randomUUID();
  const params=`folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`;
  const signature=crypto.createHash('sha1').update(params+secret).digest('hex');
  const boundary='----Nexora'+crypto.randomBytes(12).toString('hex');
  const mime=ext==='.png'?'image/png':ext==='.webp'?'image/webp':'image/jpeg';
  const fields={api_key:key,timestamp:String(timestamp),folder,public_id:publicId,signature};
  const parts=[];
  for(const [name,value] of Object.entries(fields))parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${publicId}${ext}"\r\nContent-Type: ${mime}\r\n\r\n`));
  parts.push(buffer,Buffer.from(`\r\n--${boundary}--\r\n`));
  const payload=Buffer.concat(parts);
  const req=https.request({hostname:'api.cloudinary.com',path:`/v1_1/${cloud}/image/upload`,method:'POST',headers:{'Content-Type':`multipart/form-data; boundary=${boundary}`,'Content-Length':payload.length}},res=>{let raw='';res.setEncoding('utf8');res.on('data',c=>raw+=c);res.on('end',()=>{let data;try{data=JSON.parse(raw)}catch{return reject(new Error('Réponse Cloudinary invalide.'))}if(res.statusCode<200||res.statusCode>=300)return reject(new Error(data.error?.message||'Échec du stockage Cloudinary.'));resolve({url:data.secure_url,publicId:data.public_id,provider:'cloudinary'});});});
  req.on('error',reject);req.write(payload);req.end();
});}
function deleteCloudinary(publicId){return new Promise((resolve,reject)=>{if(!cloudinaryConfigured())return resolve();const cloud=process.env.CLOUDINARY_CLOUD_NAME,key=process.env.CLOUDINARY_API_KEY,secret=process.env.CLOUDINARY_API_SECRET,timestamp=Math.floor(Date.now()/1000),params=`public_id=${publicId}&timestamp=${timestamp}`,signature=crypto.createHash('sha1').update(params+secret).digest('hex'),boundary='----Nexora'+crypto.randomBytes(12).toString('hex'),fields={public_id:publicId,timestamp:String(timestamp),api_key:key,signature},parts=[];for(const [name,value] of Object.entries(fields))parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));parts.push(Buffer.from(`--${boundary}--\r\n`));const payload=Buffer.concat(parts),req=https.request({hostname:'api.cloudinary.com',path:`/v1_1/${cloud}/image/destroy`,method:'POST',headers:{'Content-Type':`multipart/form-data; boundary=${boundary}`,'Content-Length':payload.length}},res=>{let raw='';res.setEncoding('utf8');res.on('data',c=>raw+=c);res.on('end',()=>{let data;try{data=JSON.parse(raw)}catch{return reject(new Error('Réponse Cloudinary invalide.'))}if(res.statusCode<200||res.statusCode>=300)return reject(new Error(data.error?.message||'Suppression Cloudinary échouée.'));resolve(data);});});req.on('error',reject);req.write(payload);req.end();});}
async function saveImage(buffer,ext){
 if(cloudinaryConfigured())return uploadCloudinary(buffer,ext);
 const dir=path.join(ROOT,'uploads');fs.mkdirSync(dir,{recursive:true});const filename=crypto.randomUUID()+ext;fs.writeFileSync(path.join(dir,filename),buffer,{flag:'wx'});return {url:`/uploads/${filename}`,publicId:null,provider:'local'};
}
module.exports={saveImage,cloudinaryConfigured,deleteCloudinary};
