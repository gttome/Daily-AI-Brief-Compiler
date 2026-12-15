// The same immutable model is present at both release commits. Never send reader text.
const heartDigest='6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb';
const heartReleases=['1c79a3ebee69546afe3c9f8b114b239affac05e7','e7058bf0e5a8402ca887829465c9401f2732583d'];
async function verifiedHeartModel(){
 const key=new URL('verified-'+heartDigest+'.onnx',base).href;
 let cache;
 try{cache=await caches.open('brief-heart-v1')}catch{}
 async function verify(response){
  if(!response?.ok)throw Error('Missing model');
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length!==92361271)throw Error('Incomplete voice model');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==heartDigest)throw Error('Voice model checksum mismatch');
  return bytes;
 }
 if(cache){
  try{return await verify(await cache.match(key))}catch{}
 }
 for(const rev of heartReleases){
  try{
   const url='https://raw.githubusercontent.com/gttome/Daily-AI-Brief-Compiler/'+rev+'/site/reader-assets/heart-v1/model.onnx';
   const bytes=await verify(await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(75000)}));
   if(cache)try{await cache.put(key,new Response(bytes))}catch{}
   return bytes;
  }catch{}
 }
 throw Error('Verified Heart voice model unavailable');
}
