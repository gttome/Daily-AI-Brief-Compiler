import fs from 'node:fs';
import {preferReadableOriginal} from '../operations/readable-original.mjs';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
try{
 const decision=preferReadableOriginal(read(process.argv[2]),read(process.argv[3]||'config/resource-registry.json'));
 console.log(JSON.stringify(decision,null,2));
}catch{
 console.log(JSON.stringify({action:'KEEP_SIX',publication_blocked:false,reason:'optional_input_unavailable'}));
}
