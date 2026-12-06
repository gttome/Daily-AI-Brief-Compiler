// Compare microphone input with the actual playback signal. Leave unrelated speech intact.
class PlaybackEchoFilter {
 constructor(sampleRate){
  this.reference=new Float32Array(65536);
  this.maxLag=Math.min(44000,Math.ceil(sampleRate*.40));
  this.end=0;this.lag=0;this.scale=0;this.frame=0;this.echoLevel=0;
 }
 clean(mic,ref){
  const ring=this.reference,mask=ring.length-1,start=this.end;
  for(let i=0;i<ref.length;i++)ring[(start+i)&mask]=ref[i];
  this.end+=ref.length;
  const prev=this.pending;this.pending={mic,start};
  if(!prev)return new Float32Array(mic.length);
  const input=prev.mic,base=prev.start;this.echoLevel=0;
  let energy=0;
  for(let i=0;i<input.length;i+=16)energy+=input[i]*input[i];
  const fit=(lag,stride)=>{
   let dot=0,rr=0,mm=0;
   for(let i=0;i<input.length;i+=stride){
    const r=ring[(base+i-lag)&mask],m=input[i];
    dot+=r*m;rr+=r*r;mm+=m*m;
   }
   return rr>1e-8&&mm>1e-9?{lag,score:dot*dot/(rr*mm),scale:dot/rr}:{lag,score:0,scale:0};
  };
  let aligned=fit(this.lag,8);
  if(energy>1e-8 && this.scale){
   for(let step=-4;step<=4;step++){
    const adjusted=fit(this.lag+step,8);if(adjusted.score>aligned.score)aligned=adjusted;
   }
   if(aligned.score>.65)this.lag=aligned.lag;
  }
  if(energy>1e-8 && aligned.score<.85 && ++this.frame%2===1){
   let best=aligned;
   for(let lag=-ref.length;lag<=this.maxLag;lag+=8){
    const item=fit(lag,32);
    if(item.score>best.score)best=item;
   }
   const coarse=best.lag;best=fit(coarse,8);
   for(let lag=coarse-7;lag<=coarse+7;lag++){
    const item=fit(lag,8);if(item.score>best.score)best=item;
   }
   if(best.score>.68 && Math.abs(best.scale)<3){
    this.lag=best.lag;this.scale=best.scale;
   }
  }
  if(this.scale && energy>1e-10){
   const observed=fit(this.lag,4);
   // Never inject a reference signal into a quiet microphone or subtract unrelated speech.
   if(observed.score>.08)this.echoLevel=Math.sqrt(energy/(input.length/16)*observed.score);
   if(observed.score>.82){input.fill(0);return input}
   if(observed.score>.06 && Math.sign(observed.scale)===Math.sign(this.scale)){
    const scale=Math.sign(this.scale)*Math.min(Math.abs(this.scale),Math.abs(observed.scale));
    for(let i=0;i<input.length;i++)input[i]-=scale*ring[(base+i-this.lag)&mask];
   }
  }
  return input;
 }
}
