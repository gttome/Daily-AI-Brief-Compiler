// Play the requested phrases in the edition's narrator voice without seeking the article.
const TimeVoice=(()=>{
 let context,bank;
 async function speak(keys,signal){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)throw Error('Audio output unavailable');
  if(!context || context.state==='closed'){context=new Context();bank=null}
  const ready=context.resume();
  if(!bank){
   bank=Promise.all(['mp3','json'].map(async extension=>{
    const res=await fetch(readerRuntime+'../ba11eda93c350c97/media/time-voice.'+extension);
    if(!res.ok)throw Error('Time voice unavailable');
    return extension==='json'?res.json():context.decodeAudioData(await res.arrayBuffer());
   })).catch(e=>{bank=null;throw e});
  }
  const [[clips,index]]=await Promise.all([bank,ready]);
  if(signal.aborted)return;
  const spans=keys.map(key=>index[key]);
  if(spans.some(span=>!span))throw Error('Time outside recorded range');
  const hz=clips.sampleRate,pause=Math.round(hz*.075);
  const samples=spans.map(([at,len])=>clips.getChannelData(0).subarray(Math.round(at*hz),Math.round((at+len)*hz)));
  const buffer=context.createBuffer(1,samples.reduce((sum,s)=>sum+s.length,0)+pause*(samples.length-1),hz);
  let cursor=0;
  for(const part of samples){buffer.copyToChannel(part,0,cursor);cursor+=part.length+pause}
  const source=context.createBufferSource();source.buffer=buffer;source.connect(context.destination);
  await new Promise(resolve=>{
   const stop=()=>{source.disconnect();try{source.stop()}catch{}};
   source.onended=()=>{signal.removeEventListener('abort',stop);source.disconnect();resolve()};
   signal.addEventListener('abort',stop,{once:true});source.start();
  });
 }
 return {speak};
})();
