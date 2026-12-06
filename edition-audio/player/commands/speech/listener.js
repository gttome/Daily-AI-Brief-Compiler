const LocalCommands = (() => {
 let modelPromise;
 function loadModel(){
  if(!modelPromise){
   modelPromise=(async()=>{
    if(!window.Vosk)await new Promise((resolve,reject)=>{
     const script=document.createElement('script');script.dataset.voiceEngine='';script.src=readerRuntime+readerRuntime+'commands/speech/vosk.js';
     script.onload=resolve;script.onerror=()=>{script.remove();reject(Error('Could not load the voice engine.'))};
     document.head.append(script);
    });
    const model=new Vosk.Model(new URL(readerRuntime+readerRuntime+'commands/speech/en-015/model.json',location.href).href,-1);
    return new Promise((resolve,reject)=>{
     let complete=false;
     const finish=(ok,reason)=>{
      if(complete)return;complete=true;clearTimeout(timer);
      if(ok)resolve(model);else{model.terminate();reject(Error(reason||'English voice commands could not load.'))}
     };
     const timer=setTimeout(()=>finish(false),85000);
     model.on('load',message=>finish(message.result));model.on('error',message=>finish(false,message.error));
    });
   })().catch(error=>{modelPromise=null;throw error});
  }
  return modelPromise;
 }
 async function start({signal,grammar,onText,onSpeech,onFailure,listenHere,deviceId,onDevice,onLevel,onHealth,player}){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context||!navigator.mediaDevices?.getUserMedia)throw Error('Microphone input is unavailable.');
  const context=new Context();
  let stream,source,capture,recognizer,watchdog,playbackStream,playbackNode,playbackTrack;
  function dispose(){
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
    stream=value;if(signal.aborted||context.state==='closed')stream.getTracks().forEach(t=>t.stop());
   });
   await Promise.all([resumed,permission]);
   if(signal.aborted)return;
   const [model]=await Promise.all([loadModel(),context.audioWorklet.addModule(readerRuntime+readerRuntime+'commands/speech/capture.js?v=7')]);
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
