const OnDemandArticle=(()=>{
 const root=new URL('../heart-v1/',new URL(readerRuntime,location.href));
 // Publisher-maintained revision matching the December 2 page used by the compiler.
 const berkeleySource='https://bair.berkeley.edu/blog/2026/12/02/fcs2/';
 const markdownParser=new URL('vendor/marked.mjs',document.currentScript.src);
 const berkeleyRevision='5e17d7422af78c84fcbab4b8c3980a98c2f9f976';
 async function rawBerkeleyText(signal){
  const url='https://raw.githubusercontent.com/bairblog/bairblog.github.io/'+berkeleyRevision+'/_posts/2026-12-02-fcs2.md';
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',
   signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
  if(!response.ok)throw Error('Publisher source unavailable.');
  const raw=await response.text();
  const {marked}=await import(markdownParser.href);
  const template=document.createElement('template');
  template.innerHTML=marked.parse(raw.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/,''));
  return checkedBerkeleyLines(template.content);
 }
 async function reviewedBerkeleyText(signal){
  const url='https://api.github.com/repos/bairblog/bairblog.github.io/contents/_posts/2026-12-02-fcs2.md?ref=5e17d7422af78c84fcbab4b8c3980a98c2f9f976';
  const response=await fetch(url,{headers:{Accept:'application/vnd.github.html+json'},credentials:'omit',
   referrerPolicy:'no-referrer',signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
  if(!response.ok)throw Error('Publisher revision unavailable.');
  const template=document.createElement('template');
  template.innerHTML=await response.text();
  const article=template.content.querySelector('article.markdown-body');
  if(!article)throw Error('Publisher revision is missing the article.');
  article.querySelector(':scope > markdown-accessiblity-table:first-child')?.remove();
  return checkedBerkeleyLines(article);
 }
 async function checkedBerkeleyLines(article){
  const lines=[...article.querySelectorAll('h2,h3,p,li,figcaption,pre,th,td')].map(node=>node.textContent.trim());
  const normalized=lines.map(line=>(line.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+|_/gu)||[]).join(' ')).join('\n');
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalized)));
  if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!=='70bc46fe452d6edbc560ed22074885205adeac89e96b93204210b267f9b59ea4')
   throw Error('Publisher revision differs from the editorial copy.');
  return ['Delete the Paper, Beat the Authors: Introducing FrontierCS 2',...lines].join('\n');
 }
 async function read(url,signal){
  if(url===berkeleySource){
   try{return await rawBerkeleyText(signal)}catch(error){if(signal.aborted)throw error}
   try{return await reviewedBerkeleyText(signal)}catch(error){if(signal.aborted)throw error}
  }
  return readPublisher(url,signal);
 }
 async function readPublisher(url,signal){
  const target=new URL(url);
  if(target.protocol!=='https:')throw Error('HTTPS source required.');
  const response=await fetch(target,{credentials:'omit',referrerPolicy:'no-referrer',
   signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
  if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))throw Error('Publisher page unavailable.');
  const template=document.createElement('template');
  template.innerHTML=await response.text();
  const body=template.content.querySelector('article')||template.content.querySelector('main');
  if(!body)throw Error('Article body unavailable.');
  for(const el of body.querySelectorAll('nav,aside,footer,form,script,style,figure[aria-hidden],button,[hidden],[aria-hidden="true"],.ltx_page_footer'))el.remove();
  const nodes=[...body.querySelectorAll('h1,h2,h3,h4,p,li,figcaption,blockquote,pre,th,td')];
  const text=nodes.filter(n=>!n.querySelector('h1,h2,h3,h4,p,li,figcaption,blockquote,pre,th,td')).map(n=>n.textContent.trim()).filter(Boolean).join('\n');
  if(text.length<240)throw Error('Full article body unavailable.');
  return text;
 }
 function pieces(text){
  const result=[];
  for(const paragraph of text.split(/\n+/)){
   const line=paragraph.replace(/\s+/g,' ').trim();if(!line)continue;
   let part='';
   for(const word of line.split(' ')){
    if(part && (part.length+word.length>310 || (part.length>135 && /[.!?][”’"']?$/.test(part)))){result.push(part);part=''}
    if(word.length>4000)continue;
    part+=(part?' ':'')+word;
   }
   if(part)result.push(part);
  }
  if(!result.length)throw Error('No readable text.');
  return result;
 }
 class Reading{
  constructor(audio,signal,hooks){
   this.audio=audio;this.signal=signal;this.hooks=hooks;this.text=[];this.clips=new Map();this.lengths=[];
   this.index=0;this.offset=0;this.active=-1;this.pending=null;this.playing=true;this.worker=null;
   signal.addEventListener('abort',()=>{this.worker?.terminate();for(const url of this.clips.values())URL.revokeObjectURL(url);this.clips.clear()},{once:true});
  }
  start(text,at=0,offset=0){
   if(this.signal.aborted)return;
   this.text=pieces(text);this.index=Math.min(at,this.text.length-1);this.offset=offset;
   this.worker=new Worker(new URL('worker.mjs',root),{type:'module'});
   this.worker.onerror=()=>this.fail();
   this.worker.onmessage=({data})=>{
    if(this.signal.aborted||!this.worker)return;
    clearTimeout(this.timer);this.pending=null;
    if(data.error){this.fail();return}
    this.clips.set(data.id,URL.createObjectURL(new Blob([data.buffer],{type:'audio/wav'})));this.lengths[data.id]=data.duration;
    if(this.active!==this.index&&this.clips.has(this.index))this.activate();
    this.pump();
   };
   this.signal.addEventListener('abort',()=>clearTimeout(this.timer),{once:true});
   this.pump();
  }
  fail(){
   clearTimeout(this.timer);this.worker?.terminate();this.worker=null;this.playing=false;
   this.audio.pause();this.hooks.error('Heart could not generate the audio on this device. Select the article again to retry.');
  }
  pump(){
   if(!this.worker||this.pending!==null||this.signal.aborted)return;
   const i=[this.index,...(this.playing?[this.index+1,this.index+2]:[])].find(i=>i<this.text.length&&!this.clips.has(i));
   if(i===undefined)return;
   this.pending=i;this.timer=setTimeout(()=>this.fail(),180000);this.worker.postMessage({id:i,text:this.text[i]});
  }
  activate(){
   if(this.signal.aborted)return;
   const i=this.index;
   if(this.offset>=this.lengths[i] && i+1<this.text.length){this.select(i+1,this.offset-this.lengths[i]);return}
   this.active=i;this.audio.src=this.clips.get(i);
   this.audio.playbackRate=this.hooks.rate();this.hooks.part(this.text[i],i+1,this.text.length);
   this.audio.onloadedmetadata=()=>{
    if(this.active!==i||this.signal.aborted)return;
    this.audio.currentTime=Math.min(this.offset,Math.max(0,this.audio.duration-.03));this.offset=0;
    if(this.playing)this.audio.play().catch(()=>{if(!this.signal.aborted&&this.active===i){this.playing=false;this.hooks.error('Select Continue to start Heart playback.')}});
   };
   this.audio.onended=()=>{
    if(this.signal.aborted||this.active!==i||!this.playing)return;
    if(i+1===this.text.length){this.hooks.end();return}
    this.select(i+1,0);
   };
   for(const [key,url] of this.clips)if(key<i-5||key>i+3){URL.revokeObjectURL(url);this.clips.delete(key)}
  }
  select(i,offset){
   this.audio.pause();this.index=i;this.offset=offset;this.active=-1;
   if(this.clips.has(i))this.activate();else this.hooks.wait();
   this.pump();
  }
  pause(){this.playing=false;this.audio.pause()}
  resume(){this.playing=true;if(this.active===this.index)this.audio.play().catch(()=>this.hooks.error('Select Continue to resume.'));this.pump()}
  jump(seconds){
   if(!this.text.length)return false;
   let i=this.index,t=(this.active===i?this.audio.currentTime:this.offset)+seconds;
   while(t<0&&i>0&&this.lengths[i-1]){i--;t+=this.lengths[i]}
   while(i+1<this.text.length&&this.lengths[i]&&t>=this.lengths[i]){t-=this.lengths[i];i++}
   this.playing=true;this.select(i,Math.max(0,t));return true;
  }
 }
 return {read,Reading};
})();
