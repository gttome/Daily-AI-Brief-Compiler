const LocalCommands = (() => {
 let readyModel;
 function until(promise,deadline){
  return new Promise((resolve,reject)=>{
   deadline.throwIfAborted();
   const ended=()=>reject(deadline.reason);
   deadline.addEventListener('abort',ended,{once:true});
   promise.then(resolve,reject).finally(()=>deadline.removeEventListener('abort',ended));
  });
 }
 async function loadModel(signal, status){
  if(readyModel)return readyModel;
  // Fetch a few files at a time. Temporary blob URLs let the existing recognizer
  // unpack the verified distribution without downloading each file a second time.
  const transfer=new AbortController();
  const bound=AbortSignal.any([signal,transfer.signal,AbortSignal.timeout(180000)]);
  const blobs=[];
  function keep(blob){const url=URL.createObjectURL(blob);blobs.push(url);return url}
  async function get(url){
   const response=await fetch(url,{signal:bound});
   if(!response.ok)throw Error('Could not download the English voice model.');
   return response;
  }
  let model;
  try{
   if(!window.Vosk)await new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=readerRuntime+'commands/speech/vosk.js';
    const finish=error=>{
     bound.removeEventListener('abort',aborted);script.onload=null;script.onerror=null;
     if(error){script.remove();reject(error)}else resolve();
    };
    const aborted=()=>finish(bound.reason);
    bound.throwIfAborted();bound.addEventListener('abort',aborted,{once:true});
    script.onload=()=>finish();script.onerror=()=>finish(Error('Could not load the voice engine.'));
    document.head.append(script);
   });
   const inventory=new URL(readerRuntime+'commands/speech/en-015/model.json',location.href);
   const files=await (await get(inventory)).json();
   let next=0,done=0;
   function progress(){status('Loading English voice files ('+done+' of '+files.length+')…')}
   progress();
   async function download(){
    while(next<files.length){
     const row=files[next++];
     const response=await get(new URL(row[1],inventory));
     const bytes=await response.blob();
     bound.throwIfAborted();
     row[1]=keep(bytes);done++;progress();
    }
   }
   await Promise.all(Array.from({length:Math.min(3,files.length)},download));
   status('Starting on-device voice recognition…');
   const manifest=keep(new Blob([JSON.stringify(files)],{type:'application/json'}));
   model=new Vosk.Model(manifest,-1);
   await new Promise((resolve,reject)=>{
    function finish(error){
     bound.removeEventListener('abort',aborted);model.worker.removeEventListener('error',failed);
     if(error)reject(error);else resolve();
    }
    const failed=()=>finish(Error('The English voice engine could not start.'));
    const aborted=()=>finish(bound.reason);
    bound.throwIfAborted();bound.addEventListener('abort',aborted,{once:true});
    model.worker.addEventListener('error',failed,{once:true});
    model.on('load',message=>message.result?finish():failed());model.on('error',failed);
   });
   bound.throwIfAborted();readyModel=model;
   return model;
  }finally{
   transfer.abort();
   if(model && model!==readyModel)model.worker.terminate();
   blobs.forEach(url=>URL.revokeObjectURL(url));
  }
 }
 async function start({signal,grammar,onText,onSpeech,onFailure,listenHere,deviceId,onDevice,onLevel,onHealth,onStatus=()=>{},player}){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context||!navigator.mediaDevices?.getUserMedia)throw Error('Microphone input is unavailable.');
  const context=new Context();
  let disposed=false;
  let stream,source,capture,recognizer,watchdog,playbackStream,playbackNode,playbackTrack;
  function dispose(){
   if(disposed)return;disposed=true;
   clearInterval(watchdog);playbackNode?.disconnect();playbackStream?.getTracks().forEach(t=>t.stop());capture?.disconnect();source?.disconnect();
   if(capture)capture.port.onmessage=null;
   recognizer?.remove();recognizer=null;
   stream?.getTracks().forEach(t=>t.stop());
   if(context.state!=='closed')context.close().catch(()=>{});
  }
  signal.addEventListener('abort',dispose,{once:true});
  try{
   // Resume in the opt-in click, before awaiting permission or any model assets.
   const resumed=context.resume();
   const permission=navigator.mediaDevices.getUserMedia({audio:{...(deviceId?{deviceId:{exact:deviceId}}:{}),channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false}).then(value=>{
    stream=value;if(disposed||signal.aborted||context.state==='closed')stream.getTracks().forEach(t=>t.stop());
   });
   onStatus('Waiting for microphone access. Choose Allow in your browser’s microphone prompt.');
   const deadline=AbortSignal.any([signal,AbortSignal.timeout(30000)]);
   try{await until(Promise.all([resumed,permission]),deadline)}
   catch(error){
    if(!signal.aborted && error.name==='TimeoutError')throw new DOMException('Microphone setup timed out. Check the site’s microphone permission, then enable voice commands again.','MicrophoneTimeout');
    throw error;
   }
   if(signal.aborted)return;
   onStatus('Loading the English voice engine…');
   const captureScript=context.audioWorklet.addModule(readerRuntime+'commands/speech/capture.js?v=7');
   const workletDeadline=AbortSignal.any([signal,AbortSignal.timeout(30000)]);
   const worklet=until(captureScript,workletDeadline);
   const [model]=await Promise.all([loadModel(signal,onStatus),worklet]);
   if(signal.aborted)return;
   recognizer=new model.KaldiRecognizer(context.sampleRate,JSON.stringify(grammar));
   recognizer.setWords(true);
   let earlyStop=false,partialStopAt=0;
   recognizer.on('result',({result})=>{
    const alreadyStopped=earlyStop;earlyStop=false;partialStopAt=0;
    if(alreadyStopped && /^(stop|pause|stop reading)$/.test(result.text))return;
    if(signal.aborted||!result.text||result.text.includes('[unk]'))return;
    const words=result.result||[];
    if(words.length&&words.some(word=>word.conf<.65))return;
    onText(result.text);
   });
   recognizer.on('partialresult',({result})=>{
    if(signal.aborted||!listenHere())return;
    if(result.partial)onSpeech();
    if(!/^(stop|pause|stop reading)$/.test(result.partial)){partialStopAt=0;return}
    const now=performance.now();
    if(!partialStopAt)partialStopAt=now;
    if(!earlyStop && now-partialStopAt>=220)earlyStop=onText(result.partial)===true;
   });
   recognizer.on('error',()=>{if(!signal.aborted)onFailure()});
   source=context.createMediaStreamSource(stream);
   capture=new AudioWorkletNode(context,'reader-command-capture',{numberOfInputs:2,numberOfOutputs:0});
   const echo=new PlaybackEchoFilter(context.sampleRate);
   function updateReference(){
    if(!player||signal.aborted)return;
    try{
     const capturePlayback=player.captureStream||player.mozCaptureStream;
     if(!capturePlayback)return;
     if(!playbackStream)playbackStream=capturePlayback.call(player);
     const next=playbackStream.getAudioTracks().find(t=>t.readyState==='live');
     if(next===playbackTrack)return;
     playbackNode?.disconnect();playbackNode=null;playbackTrack=next;
     if(next){
      playbackNode=context.createMediaStreamSource(new MediaStream([next]));
      playbackNode.connect(capture,0,1);
     }
    }catch{/* Browser microphone echo cancellation still operates without a playback reference. */}
   }
   updateReference();player?.addEventListener('playing',()=>{
    updateReference();
    if(context.state==='suspended'||context.state==='interrupted')context.resume().catch(()=>{});
   },{signal});
   const track=stream.getAudioTracks()[0];
   onDevice(track);
   let lastPacket=performance.now(),lastSignal=lastPacket,peak=0,levelAt=0;
   let noiseFloor=.00008,tail=0,voicePeak=.01,frameCount=0;
   const levels=[],lookback=[];
   watchdog=setInterval(()=>{
    if(signal.aborted)return;
    updateReference();const now=performance.now();
    const quiet=now-lastSignal>4500;
    onHealth(track.muted?'Microphone is muted':context.state!=='running'||now-lastPacket>2200?
     'Microphone stream is stalled':quiet?'No input detected. Check the selected microphone or its mute switch.':'');
   },800);
   capture.port.onmessage=({data:packet})=>{
    if(signal.aborted||!recognizer)return;
    lastPacket=performance.now();
    const data=echo.clean(packet.mic,packet.ref);
    let energy=0;
    for(let i=0;i<data.length;i+=4)energy+=data[i]*data[i];
    const rms=Math.sqrt(energy/(data.length/4));
    peak=Math.max(peak,rms);
    if(lastPacket-levelAt>=120){
     onLevel(peak);levelAt=lastPacket;peak=0;
    }
    if(rms>.00008)lastSignal=lastPacket;
    if(!listenHere()){lookback.length=0;tail=0;data.fill(0);recognizer.acceptWaveformFloat(data,context.sampleRate);return}
    levels.push(rms);
    if(levels.length>48)levels.shift();
    if(++frameCount%8===0){
     const sorted=[...levels].sort((a,b)=>a-b);
     noiseFloor=sorted[Math.floor((sorted.length-1)*.60)];
    }
    // Adapt to the actual input level. Preserve consonants that precede a word's louder vowels.
    const startLevel=Math.max(.00006,Math.min(.009,Math.max(noiseFloor*3,Math.max(...levels)*.09)), echo.echoLevel*.50);
    const hasVoice=rms>startLevel;
    if(hasVoice){tail=context.sampleRate*.18;onSpeech()}
    const active=hasVoice||tail>0;
    voicePeak=Math.max(rms,voicePeak*.96,.0006);
    const gain=Math.min(48,Math.max(1,.065/voicePeak));
    lookback.push(data);
    if(lookback.length>2){
     const samples=lookback.shift();
     if(active){
      for(let i=0;i<samples.length;i++)samples[i]=Math.max(-1,Math.min(1,samples[i]*gain));
     }else samples.fill(0);
     recognizer.acceptWaveformFloat(samples,context.sampleRate);
    }
    tail-=data.length;
   };
   source.connect(capture);
   // Analysis ends at the worklet. Neither microphone nor narration reference feeds the speakers.
   stream.getAudioTracks()[0].addEventListener('ended',()=>{if(!signal.aborted)onFailure()},{once:true});
  }catch(error){signal.removeEventListener('abort',dispose);dispose();throw error}
 }
 return {start};
})();
