// Batch the actual microphone input. Output remains silent.
class CommandCapture extends AudioWorkletProcessor {
 constructor(){
  super();this.samples=new Float32Array(2048);this.reference=new Float32Array(2048);this.used=0;
 }
 process(inputs){
  const channel=inputs[0]?.[0];
  if(channel){
   let offset=0;
   while(offset<channel.length){
    const count=Math.min(this.samples.length-this.used,channel.length-offset);
    this.samples.set(channel.subarray(offset,offset+count),this.used);
    const ref=inputs[1]?.[0];
    if(ref)this.reference.set(ref.subarray(offset,offset+count),this.used);
    this.used+=count;offset+=count;
    if(this.used===this.samples.length){
     this.port.postMessage({mic:this.samples,ref:this.reference},[this.samples.buffer,this.reference.buffer]);
     this.reference=new Float32Array(2048);
     this.samples=new Float32Array(2048);this.used=0;
    }
   }
  }
  return true;
 }
}
registerProcessor('reader-command-capture',CommandCapture);
