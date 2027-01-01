// The song of the start screen: a recording cut to whole bars by
// tools/build-places-and-music.py, so it repeats without a gap.
const PAD=.12
// A song that starts from the top when it is turned on, once its file is there.
function player(ctx,out,ready,name){
 const bus=ctx.createGain()
 bus.gain.value=0;bus.connect(out)
 let source=null,wanted=false
 function start(buffer){
   if(!buffer||!wanted||source||ctx.state==='closed')return
   source=ctx.createBufferSource()
   source.buffer=buffer;source.loop=true;source.loopStart=PAD;source.loopEnd=buffer.duration-PAD
   source.connect(bus);source.start(0,PAD)
 }
 return {
   play(level,lag){
     if(wanted)return
     wanted=true;bus.gain.setTargetAtTime(level,ctx.currentTime,lag)
     // A song still fading out is replaced, not resumed halfway.
     source?.stop();source=null
     ready(name).then(start)
   },
   stop(lag){
     if(!wanted)return
     wanted=false;bus.gain.setTargetAtTime(0,ctx.currentTime,lag)
     source?.stop(ctx.currentTime+lag*8);source=null
   },
   forget(){ready.forget(name)}
 }
}
export function homeSong(ctx,ready){
 const song=player(ctx,ctx.destination,ready,'song-home')
 return (playing,level=1)=>{if(playing)song.play(.15*level,.45);else{song.stop(.08);song.forget()}}
}
