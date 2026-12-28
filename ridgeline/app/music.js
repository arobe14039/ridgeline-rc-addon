// The songs: one for the start screen and one for the races of each map. They are
// recordings cut to whole bars by tools/build-places-and-music.py, so they repeat
// without a gap. On the last lap the song speeds up, and its pitch goes with it.
const PAD=.12
// The song of each course, by its number. A race loads only its own.
const songs=['canyon','kitchen','playroom','canyon','backyard','kitchen','backyard','canyon','playroom']
const LAST=1.08
// A song that starts from the top when it is turned on, once its file is there.
function player(ctx,out,ready,name){
 const bus=ctx.createGain()
 bus.gain.value=0;bus.connect(out)
 let source=null,wanted=false,rate=1
 function start(buffer){
   if(!buffer||!wanted||source||ctx.state==='closed')return
   source=ctx.createBufferSource()
   source.buffer=buffer;source.loop=true;source.loopStart=PAD;source.loopEnd=buffer.duration-PAD
   source.playbackRate.value=rate;source.connect(bus);source.start(0,PAD)
 }
 return {
   play(level,lag,speed=1){
     if(source&&speed!==rate)source.playbackRate.setTargetAtTime(speed,ctx.currentTime,.25)
     rate=speed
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
export function raceSong(ctx,out,ready){
 const players={}
 let song=null
 // Call set every frame. `level` 0 is silence.
 return {set(level,course=1,last=false){
   if(!(level>0)){song?.stop(.12);return}
   const name='song-'+(songs[course]??'kitchen'),next=players[name]??=player(ctx,out,ready,name)
   if(next!==song){song?.stop(.12);song?.forget();song=next}
   song.play(.58*level,.05,last?LAST:1)
 },stop(){song?.stop(.01)}}
}
export function homeSong(ctx,ready){
 const song=player(ctx,ctx.destination,ready,'song-home')
 return (playing,level=1)=>{if(playing)song.play(.15*level,.45);else{song.stop(.08);song.forget()}}
}
