import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [previous, staged, out, date='2026-12-08'] = process.argv.slice(2);
const ownerRepair=date==='2026-12-13';
if(!['2026-12-08','2026-12-09','2026-12-13'].includes(date))throw Error('Unexpected audio recovery edition');
const dated='briefs/'+date;
const dir=dated+'/audio/';
const pages=['index.html','latest.html',dated+'/index.html'];
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const read=(root,route)=>fs.readFileSync(path.join(root,route));
const assert=(ok,message)=>{if(!ok)throw new Error(message);};
const receipt=JSON.parse(read(staged,dir+'readiness.json'));
assert(receipt.date===date&&receipt.in_practice?.length===6&&receipt.private_source_recordings===0,'Expected six dated original companion tracks and no private source recordings');
assert(new Set(receipt.in_practice.map(t=>t.file)).size===6&&receipt.in_practice.every(t=>t.duration>=120&&t.duration<=180),'Six unique planned-duration tracks are required');
assert(/^edition-[a-f0-9]{16}\.js$/.test(receipt.manifest),'Unexpected audio catalog');
const manifest=read(staged,dir+receipt.manifest).toString('utf8');
const runtime=JSON.parse(manifest.split('\n')[0].slice('const readerRuntime='.length,-1));
assert(/^\/Daily-AI-Brief-Compiler\/reader-assets\/[a-f0-9]{16}\/$/.test(runtime),'Unexpected reader runtime');
const runtimePath=runtime.slice('/Daily-AI-Brief-Compiler/'.length);
if(ownerRepair){
 assert(JSON.stringify(receipt.versions)===JSON.stringify(['short','full'])&&receipt.podcasts?.length===6&&
   new Set(receipt.podcasts.map(t=>t.file)).size===6&&receipt.podcasts.every(t=>t.duration>=180)&&
   receipt.article_recordings?.length===6,'A complete two-mode edition reader and six article podcasts are required');
 const runtimeFiles=['commands/reader-commands.js','commands/speech/echo.js','commands/speech/listener.js',
   'commands/answers.js','commands/time-voice.js','on-demand.js','reader.js'];
 const includes=[`<link rel="stylesheet" href="${runtime}reader.css">`,
   `<script defer src="/Daily-AI-Brief-Compiler/${dir}${receipt.manifest}"></script>`,
   ...runtimeFiles.map(s=>`<script defer src="${runtime}${s}"></script>`)].join('\n')+'\n';
 const baseUi=fs.readFileSync(new URL('../edition-audio/player/controls.html',import.meta.url),'utf8');
 const without=(text,fragment)=>{const pos=text.indexOf(fragment);assert(pos>=0&&pos===text.lastIndexOf(fragment),'Reader layer missing or duplicated');return text.slice(0,pos)+text.slice(pos+fragment.length);};
 for(const page of pages){
  const source=read(previous,page).toString('utf8');
  const observedDates=new Set([...source.matchAll(/data-feedback-brief-date="([0-9-]+)"/g)].map(r=>r[1]));
  assert(observedDates.size===1&&observedDates.has(date),'Published feedback dates do not match the exact December 13 edition: '+page);
  let recovered=read(staged,page).toString('utf8');
  recovered=without(recovered,includes);
  const privatePanel=recovered.match(/<!-- private-article-audio:start -->[^]*?<!-- private-article-audio:end -->\n/);
  assert(privatePanel?.length===1,'Expected one edition-bound private availability notice');
  recovered=without(recovered,privatePanel[0]);
  const ui=page==='index.html'?baseUi.replace('id="reader-shell"','id="reader-shell" data-reader-home'):baseUi;
  recovered=without(recovered,ui+'\n');
  assert(recovered===source,'Unexpected non-reader HTML change: '+page);
 }
}
const allowed=route=>pages.includes(route)||route.startsWith(dir)||route.startsWith(runtimePath)||route.startsWith('reader-assets/heart-v1/');
function files(root,subdir=''){
 const out=[];
 for(const e of fs.readdirSync(path.join(root,subdir),{withFileTypes:true})){
  const name=path.posix.join(subdir,e.name);
  if(e.isDirectory())out.push(...files(root,name));
  else {assert(e.isFile(),'Nonfile output not permitted: '+name);out.push(name);}
 }
 return out;
}
const before=new Set(files(previous)), after=new Set(files(staged));
assert([...before].every(p=>after.has(p)),'Reader correction may not remove any published files');
const changed=[];
for(const route of after){
 const current=read(staged,route);
 if(before.has(route)&&current.equals(read(previous,route)))continue;
 assert(allowed(route)&&/^[a-z0-9._/-]+$/i.test(route)&&!route.includes('..'),'Out-of-scope reader change: '+route);
 if(before.has(route))assert(pages.includes(route),'Existing non-page bytes must stay untouched: '+route);
 changed.push({route,current_sha256:hash(current)});
}
assert(changed.length<=(ownerRepair?220:150)&&pages.every(p=>changed.some(x=>x.route===p)),'Three edition player surfaces must be activated and route count bounded');
fs.writeFileSync(out,JSON.stringify({schema_version:ownerRepair?'dec13-reader-audio-recovery-v1':date==='2026-12-08'?'dec08-reader-audio-recovery-v1':'dec09-reader-audio-recovery-v1',edition_date:date,result:'PASS',files_changed:changed.length,changed,in_practice:receipt.in_practice,...(ownerRepair?{podcasts:receipt.podcasts,original_html_byte_preserved_after_removing_reader:true,accepted_png_files_untouched:true}:{})},null,2)+'\n');
