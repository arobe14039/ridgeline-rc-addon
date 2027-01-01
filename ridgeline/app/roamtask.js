// What comes next at a Kitchen job, from how things stand, so that whoever comes for the first time always reads one thing to do.
// From ridgeline-unreal, Roam/RidgeTaskRules.h and RidgeTaskWords.h. Metres, grams. No renderer or DOM imports.
import {DOME,domeHigh} from './roamwork.js'
const {abs,max,min,sin,round}=Math
// `up`: the flap's angle, radians. mine: it hangs on this player's line.
export function chest(up,mine,others){
 const rise=sin(up)
 if(rise<-.25)return mine?'chestFree':'chestClimb'
 if(rise<.9||others)return 'chestFalls'
 return mine?'chestPull':'chestHook'
}
// brings: something on the line that does not lie on the plate yet. self: this player's vehicle stands on it.
export function scale(want,lies,near,brings,self){
 const gap=want-lies
 if(abs(gap)<=near)return 'scaleWait'
 if(self&&gap<0)return 'scaleSelf'
 if(gap<0)return 'scaleLess'
 return brings?'scaleBring':'scaleMore'
}
// Which of the goods to fetch for what is missing (gap > 0), or to take off for what is too much, so that as little as possible
// has to be moved in all. on: a bit for each that lies there. busy: a bit for each that a friend has. The nearest of those that
// lead on, or -1.
export function fits(gap,mass,far,on,busy,near){
 const n=mass.length;let base=gap,best=-1,least=99
 for(let i=0;i<n;i++)if(on>>i&1)base+=mass[i]
 for(let t=0;t<1<<n;t++){
   let sum=0,moves=0,pick=-1
   for(let i=0;i<n;i++){
     const lies=!!(t>>i&1),move=lies!==!!(on>>i&1)
     if(lies)sum+=mass[i]
     moves+=+move
     if(move&&lies===gap>0&&!(busy>>i&1)&&(pick<0||far[i]<far[pick]))pick=i
   }
   if(abs(sum-base)>near||pick<0||moves>least||moves===least&&far[pick]>=far[best])continue
   least=moves;best=pick
 }
 return best
}
export const toast=(hot,mine,there)=>hot?there?'toastStay':'toastGo':mine?'toastPull':'toastHook'
// pull: how far each sledge has come. mine: the one on this player's line, or -1. held: on anybody's. close: the one nearer to
// them. [what, the sledge to hook onto if that is what comes next].
export function dome(pull,mine,held,helpers,close){
 const enough=1.6,high=domeHigh(...pull),most=max(...pull)
 let side=most<=1&&abs(pull[0]-pull[1])<.3?close:pull[0]<=pull[1]?0:1
 if(helpers<2){
   if(mine>=0)return [pull[mine]>=min(DOME.up,max(pull[1-mine],0)+DOME.tipsAlone)-.2?'domeFree':'domePull',side]
   return [high>enough?'domeDrive':most>1?'domeOther':'domeHook',side]
 }
 if(mine>=0){
   if(high>3)return [helpers>2?'domeHold':'domeOne',side]
   return [!held[1-mine]&&pull[mine]>DOME.tips*.8?'domeNeeds':'domePull',side]
 }
 if(high>enough)return ['domeDrive',side]
 if(held[0]&&held[1])return ['domeWait',side]
 side=held[0]?1:held[1]?0:side
 return [held[1-side]?'domeOther':'domeHook',side]
}
// What the card says. `grams`: how many, `at`: whether an arrow stands over something.
const WORDS={
 chestHook:'Stop by the brass ring and hook onto it',chestPull:'Drive away from the chest to pull the flap down',chestFalls:'The flap comes down. Keep clear of it',
 chestFree:'It is down. Unhook, then drive up it',chestClimb:'Drive up the flap to the golden thimble',
 scaleBring:'Pull it onto the scale',scaleSelf:'You are being weighed too. Drive off the scale',scaleWait:'That is right! Leave it like that for a moment',
 toastHook:"Stop by the toaster's cord and hook onto it",toastPull:'Drive away from the toaster to pull the lever down',toastGo:'Quick, into the ring on the cloth',toastStay:'Stay in the ring, the toast lands beside you',
 domeHook:'Stop by a sledge and hook onto it',domeOther:'Now hook onto the other sledge',domePull:'Drive away from the dome to lift it',domeFree:'It stays like that. Unhook',
 domeNeeds:'Hold it. A friend has to pull the other sledge',domeHold:'High enough! Hold it while a friend drives in',domeOne:'High enough! One of you unhooks and drives in',
 domeWait:'Wait until the dome is up, then drive in',domeDrive:'Drive in under the dome',
 gateStand:'Stop on the plate. It opens the gate for a friend',gateHold:'You hold the gate open. Your friend drives through',gateGo:'The gate is open. Drive through',
 gateSugar:'Stop by the sugar box and hook onto it',gateAgain:'Stop on this plate and hook the sugar box again',gateBring:'Pull the sugar box onto the plate, it holds the gate',
 gateFree:'It holds the gate open. Unhook, then drive through',gateCheese:'Get the golden cheese'}
export const line=({what,grams=0,at})=>what==='scaleMore'?round(grams)+' g more. '+(at?'Fetch what the arrow shows':'The labels say what things weigh')
 :what==='scaleLess'?round(grams)+' g too much. Pull something off the scale':WORDS[what]??''
// The button that goes with it: 1 hooks on, -1 unhooks. on: something hangs on the line, which has to go first; what is too much on
// the scale is just being pulled off. near: something is in reach, else the button would do nothing.
const HOOKS=['chestHook','scaleMore','scaleLess','toastHook','domeHook','domeOther','gateSugar','gateAgain'],FREES=['chestFree','domeFree','domeOne','gateFree']
export const button=(what,on,near)=>HOOKS.includes(what)?on?what==='scaleLess'?0:-1:near?1:0:FREES.includes(what)?-1:0
export const steps=()=>[...Object.keys(WORDS),'scaleMore','scaleLess']
