// Read-only edition mirror. No user-supplied upstream, branch, credentials or writes.
const root='/Daily-AI-Brief-Compiler/';
const pin='1c79a3ebee69546afe3c9f8b114b239affac05e7';
const raw='https://raw.githubusercontent.com/gttome/Daily-AI-Brief-Compiler/';
const types={html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',
  json:'application/json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',
  mp3:'audio/mpeg',txt:'text/plain',md:'text/markdown',ics:'text/calendar',
  wasm:'application/wasm',onnx:'application/octet-stream',bin:'application/octet-stream',
  xml:'application/xml',enc:'application/octet-stream'};
function fail(status){
 return new Response(null,{status,headers:{'Cache-Control':'no-store'}});
}
export default {
 async fetch(request){
  const {pathname,search,origin}=new URL(request.url);
  if(!['GET','HEAD'].includes(request.method))return fail(405);
  if(pathname==='/'||pathname===root.slice(0,-1))return Response.redirect(origin+root+search,302);
  if(!pathname.startsWith(root))return fail(404);
  let path=pathname.slice(root.length);
  if(path.length>500||path.includes('..')||path.includes('//')||path.startsWith('/')||!/^[a-zA-Z0-9_./-]*$/.test(path))return fail(404);
  if(!path||path.endsWith('/'))path+='index.html';
  const ext=path.split('.').pop();
  if(!Object.hasOwn(types,ext))return fail(404);
  const headers=new Headers();
  const range=request.headers.get('range');
  if(range){
   if(!/^bytes=(?:\d{1,12}-\d{0,12}|-\d{1,12})$/.test(range))return fail(416);
   headers.set('Range',range);
  }
  let upstream;
  try{
   upstream=await fetch(raw+pin+'/site/'+path,{method:request.method,redirect:'error',headers});
  }catch{return fail(503)}
  if(![200,206].includes(upstream.status))return fail([404,416].includes(upstream.status)?upstream.status:503);
  const responseHeaders=new Headers({'Content-Type':types[ext]+(/^text\/|^application\/(json|xml)/.test(types[ext])?'; charset=utf-8':''),
   'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','X-Brief-Revision':pin,
   'Cache-Control':'private, max-age=120, must-revalidate'});
  for(const key of ['Content-Range','Accept-Ranges']){
   const value=upstream.headers.get(key);
   if(value)responseHeaders.set(key,value);
  }
  if(path==='feed.xml')responseHeaders.set('Content-Type','application/atom+xml; charset=utf-8');
  if(path==='daily-feed.xml')responseHeaders.set('Content-Type','application/rss+xml; charset=utf-8');
  return new Response(request.method==='HEAD'?null:upstream.body,{status:upstream.status,headers:responseHeaders});
 }
};
