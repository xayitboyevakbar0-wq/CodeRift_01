// Downsample speech in a separate audio thread. No microphone monitoring.
class SpeechSampler extends AudioWorkletProcessor {
 constructor(){
  super()
  this.rate=12000;this.clock=0;this.sum=0;this.count=0;this.at=0
  this.frame=new Uint8Array(3000)
 }
 process(inputs){
  const channel=inputs[0]?.[0]
  if(!channel)return true
  for(let i=0;i<channel.length;i++){
   this.sum+=channel[i];this.count++
   this.clock+=this.rate
   if(this.clock<sampleRate)continue
   this.clock-=sampleRate
   const x=Math.min(1,Math.max(-1,this.sum/this.count))
   this.sum=0;this.count=0
   this.frame[this.at++]=128+Math.round(Math.sign(x)*127*Math.log1p(255*Math.abs(x))/Math.log(256))
   if(this.at===this.frame.length){
    this.port.postMessage(this.frame,[this.frame.buffer])
    this.at=0;this.frame=new Uint8Array(3000)
   }
  }
  return true
 }
}
registerProcessor('rift-speech',SpeechSampler)
