// Server-side adapter for an isolated reader. No network, credential handling,
// new origin or public mount. A caller supplies the trusted last-good key and
// a revision-bound resolver for unchanged resources outside the edition pack.
import {openEdition} from './edition-store.mjs';
const prefix='/Daily-AI-Brief-Compiler/';
const error=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
export function editionReader(stores,key,resolveHistory){
 let snapshot;
 for(const root of stores){
  try{snapshot=openEdition(root,key);break}catch{/* try only a matching replica */}
 }
 return async request=>{
  if(!snapshot)return error(503);
  if(!['GET','HEAD'].includes(request.method))return error(405);
  const {pathname}=new URL(request.url);
  if(!pathname.startsWith(prefix))return error(404);
  let p=pathname.slice(prefix.length);
  if(p.length>500||!/^[\w./-]*$/.test(p)||p.includes('..')||p.startsWith('/')||p.includes('//'))return error(404);
  if(!p||p.endsWith('/'))p+='index.html';
  const {meta,files}=snapshot;
  if(!files.has(p)){
   // The callback must use the fixed history tree, never the caller's URL.
   // Do not forward a cookie, authorization header, query or arbitrary host.
   const range=request.headers.get('range');
   if(range&&!/^bytes=(?:\d{1,12}-\d{0,12}|-\d{1,12})$/.test(range))return error(416);
   try{return await resolveHistory(meta.requires_history,p,request.method,range)}
   catch{return error(503)}
  }
  const data=files.get(p);
  const type=p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':
   p.endsWith('.json')?'application/json':'text/markdown';
  return new Response(request.method==='HEAD'?null:data,{headers:{
   'Content-Type':type+'; charset=utf-8','Content-Length':String(data.length),
   'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow',
   'X-Content-Type-Options':'nosniff','X-Brief-Revision':meta.requires_history}});
 };
}
