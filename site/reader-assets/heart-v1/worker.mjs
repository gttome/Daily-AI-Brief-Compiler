import * as ort from './ort.wasm.min.mjs';
import {phonemize} from './phonemizer.mjs';

ort.env.wasm.numThreads=1;
const base=new URL('./',import.meta.url);
ort.env.wasm.wasmPaths=base.href;
let engine;
async function read(name,kind){
 const response=await fetch(new URL(name,base));
 if(!response.ok)throw Error('Heart voice component unavailable: '+name);
 return response[kind]();
}
async function initialize(){
 const [session,styles,vocab,pron]=await Promise.all([
  ort.InferenceSession.create(new URL('model.onnx',base).href,{executionProviders:['wasm']}),
  read('heart.bin','arrayBuffer'),read('vocab.json','json'),read('pronunciation.json','json')
 ]);
 return {session,styles:new Float32Array(styles),vocab,pron};
}
function normalize(text,pron){
 const pattern=new RegExp('(?<![a-zA-Z0-9])(Open|Gen)?('+pron.initialisms.join('|')+')(s)?(?![a-zA-Z])','g');
 return text.replace(/\b\d{1,3}(?:,\d{3})+\b/g,n=>n.replaceAll(',',''))
  .replaceAll('TWIML','Twimble').replaceAll('Qwen4','Kwen four').replaceAll('7:15','seven fifteen')
  .replace(pattern,(_,pre,term,plural)=>((pre||'')+' '+Array.from(term,c=>pron.letters[c]).join(' ')+(plural||'')).trim())
  .replace(/\bpre[- ]?training\b/gi,'pree, training');
}
async function phones(text){
 // eSpeak's JavaScript interface omits punctuation. Restore the original
 // punctuation between phrases, as the development phonemizer does.
 const result=[];
 for(const part of text.split(/([,;:!?.…—]+)/u)){
  if(!part.trim())continue;
  if(/^[,;:!?.…—]+$/u.test(part))result.push(part);
  else result.push(' '+(await phonemize(part.trim(),'en-us')).join(' ')+' ');
 }
 return result.join('').replace(/\s+([,;:!?.…—])/gu,'$1').replace(/\s+/g,' ').trim();
}
async function render(text){
 const {session,styles,vocab,pron}=await (engine??=initialize());
 const words=(await phones(normalize(text,pron))).split(/\s+/u);
 const groups=[];let tokens=[];
 for(const word of words){
  const ids=Array.from(word,c=>vocab[c]).filter(x=>x!==undefined);
  if(tokens.length+ids.length+1>510 && tokens.length){groups.push(tokens);tokens=[]}
  if(tokens.length)tokens.push(vocab[' ']);
  for(const id of ids){if(tokens.length===510){groups.push(tokens);tokens=[]}tokens.push(id)}
 }
 if(tokens.length)groups.push(tokens);
 const blocks=[];
 for(const ids of groups){
  const start=(ids.length-1)*256;
  const feeds={tokens:new ort.Tensor('int64',BigInt64Array.from([0,...ids,0],BigInt),[1,ids.length+2]),
   style:new ort.Tensor('float32',styles.subarray(start,start+256),[1,256]),
   speed:new ort.Tensor('float32',Float32Array.of(.99),[1])};
  const outputs=await session.run(feeds);
  const wave=outputs.audio.data;
  if(!wave.length)throw Error('Empty Heart audio.');
  const pcm=new Int16Array(wave.length+7680);
  for(let i=0;i<wave.length;i++){
   if(!Number.isFinite(wave[i]))throw Error('Invalid Heart audio.');
   pcm[i]=Math.trunc(32767*Math.max(-1,Math.min(1,.93*wave[i])));
  }
  blocks.push(pcm);Object.values(outputs).forEach(t=>t.dispose());Object.values(feeds).forEach(t=>t.dispose());
 }
 const samples=blocks.reduce((sum,b)=>sum+b.length,0);
 if(!samples)throw Error('No speakable text.');
 const buffer=new ArrayBuffer(44+samples*2),h=new DataView(buffer);
 function tag(off,s){for(let i=0;i<s.length;i++)h.setUint8(off+i,s.charCodeAt(i))}
 tag(0,'RIFF');h.setUint32(4,buffer.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');
 h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);
 h.setUint32(24,24000,true);h.setUint32(28,48000,true);h.setUint16(32,2,true);h.setUint16(34,16,true);
 tag(36,'data');h.setUint32(40,samples*2,true);
 let offset=0;const out=new Int16Array(buffer,44);
 for(const block of blocks){out.set(block,offset);offset+=block.length}
 return {buffer,duration:samples/24000};
}
self.onmessage=async ({data})=>{
 try{const clip=await render(data.text);self.postMessage({...clip,id:data.id},[clip.buffer])}
 catch(e){self.postMessage({id:data.id,error:String(e.message||e)})}
};
