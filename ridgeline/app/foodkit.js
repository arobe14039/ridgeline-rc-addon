// What the things on the worktop are made of, as in the Unreal version: the sixteen surfaces for food and sixteen more for cloth, wood and paper that the
// room round it is drawn with (room-tiles.webp, roompack.js). F(surface, size, gloss) gives a number for one of them, C the same for the second sixteen.
import * as T from 'three'
import {surfaced} from './roompack.js'
const {round,min}=Math
export const SKIN=0,SHELL=1,CRUST=2,SPONGE=3,CHEESE=4,CHOCOLATE=5,FIBRE=6,PEEL=7,MEAT=8,GLAZE=9,ICE=10,CARD=11,CREAM=12,LEAFY=13,FLESH=14,DEW=15
export const FELT=16,LINEN=17,KNIT=18,DENIM=19,LEATHER=20,FACE=21,HAIR=22,PAINTED=23,WOOD=24,CORK=25,PLASTIC=26,RUBBER=27,PAPER=28,ROPE=29,TUFT=30,WAX=31
export const CRAFT_SIZE=[1.2,.9,.8,.9,1.2,2,.9,3,3,1.5,2.5,1.2,2,.5,1.6,1.8]
const REG=[];export const F=(tile,size=2,gloss=1,drawn=false)=>{let i=REG.findIndex(r=>r[0]===tile&&r[1]===size&&r[2]===gloss&&r[3]===drawn);if(i<0)i=REG.push([tile,size,gloss,drawn])-1;return 100+i}
export const surfaceOf=s=>REG[round(s)-100] // [tile, size, gloss, drawn]
export const C=(tile,gloss=1,size=CRAFT_SIZE[tile-16])=>F(tile,size,gloss),D=(tile,size=2,gloss=1)=>F(tile,size,gloss,true)
// Shapes carry `color` and `finish` (surface + gloss * .49, size in metres) here, where the room's pack has both in one.
const made=(first,name)=>{const m=surfaced(),before=m.onBeforeCompile;m.name=name;m.defines={...m.defines,ROOM_RELIEF:''}
 m.onBeforeCompile=s=>{before(s);s.vertexShader=s.vertexShader.replace('attribute vec4 more,paint;',`attribute vec2 finish;attribute vec3 color;
#define more vec4(0.,0.,0.,(finish.x+${first}.)*2048.)
#define paint vec4(sqrt(max(color,0.)),sqrt(finish.y/63.5))
`)};m.customProgramCacheKey=()=>'worktop '+name;return m}
let mats=null
export const foodMaterials=()=>{if(!mats){const food=made(0,'food'),craft=made(16,'craft');mats={food,drawn:food,craft,craftDrawn:craft}}return mats}
