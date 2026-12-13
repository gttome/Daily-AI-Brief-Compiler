import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// Use the existing reader reserve on a new written release. Completed sites
// (image release or a reader correction) use the documented Pages site limit.
const limits={reader:970_000_000,complete:1_000_000_000};

export function measurePages(root,mode,limit=limits[mode]){
 if(!Object.hasOwn(limits,mode)||!Number.isSafeInteger(limit)||limit<1)throw Error('Invalid Pages budget');
 const audio=[]; let total=0, count=0;
 function visit(dir){
  for(const name of fs.readdirSync(dir).sort()){
   const p=path.join(dir,name),stat=fs.lstatSync(p);
   if(stat.isDirectory())visit(p);
   else if(stat.isFile()){
    total+=stat.size;count++;
    if(/\.(mp3|wav|ogg|m4a|opus|flac|aac|webm|enc)$/i.test(name))audio.push({path:path.relative(root,p),bytes:stat.size});
   }else throw Error('Non-regular Pages artifact entry: '+path.relative(root,p));
  }
 }
 visit(root);
 if(!count)throw Error('Empty Pages artifact');
 audio.sort((a,b)=>b.bytes-a.bytes||a.path.localeCompare(b.path));
 return {schema_version:'daily-pages-budget-v1',mode,result:total<=limit?'PASS':'OVER_BUDGET',
   site_bytes:total,budget_bytes:limit,remaining_bytes:limit-total,files:count,largest_audio:audio.slice(0,8)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [root,mode,file,date]=process.argv.slice(2);
 if(!root||!file||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date||''))throw Error('Usage: check-pages-budget SITE MODE RECEIPT EDITION');
 const result={edition_date:date,...measurePages(root,mode)};
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
 if(result.result!=='PASS')process.exitCode=1;
}
