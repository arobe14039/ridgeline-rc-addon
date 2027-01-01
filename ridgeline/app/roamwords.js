// What the free roam games say, as in the Unreal version (Roam/RidgeGameWords.h). Short words only.
import {LOAD} from './roamrules.js'
export const TITLE={party:'Party',butter:'Butterfingers',spill:'Spill!',top:'Top Crumb',jam:'In a Jam',order:'Order Up!',bowl:'Scrambled!',hide:'Hide and Seek',raid:'Pantry Raid'}
// Two lines for its card in the menu: what to do, and what wins. Then how it is played together.
export const TELL={party:'Four games. Vote before each one, then meet on the podium',butter:'Hold the butter to score. Bump whoever has it to take it',spill:'Gather candies, bring them to the doily and avoid bumps',
 top:'Push the others off and be alone on top of the turning table',jam:'Keep clean of the jam. Full of it? Bump somebody',order:'Tow and push groceries onto the scale before time runs out',
 bowl:'Dodge the paddles and stay in the mixing bowl the longest',raid:'Steal biscuits from the other team and bring them home',hide:'One seeks, everybody else has 20 seconds to hide'}
export const MODE={party:'Four games',butter:'Free for all',spill:'Free for all',top:'Free for all',jam:'Free for all',order:'Work together',raid:'Two teams',hide:'One seeks',bowl:'Last one in'}
export const SHORT={raid:"Steal the other team's biscuits",party:'Vote for each game, then the podium',butter:'Get the butter and keep it',spill:'Gather candies, do not get bumped',top:'Stay on top of the turning table',jam:'Stay clean, or bump the others',order:'Fill the scale in time',bowl:'Stay in the mixing bowl',hide:'One seeks, everybody else hides'}
// `has`: this driver's purse is not empty (jammed, seeking, out, or candies on board).
export const about=(g,has,side)=>({raid:side?"You drive for Cherry. Steal Mint's biscuits and bring them to your mat":"You drive for Mint. Steal Cherry's biscuits and bring them to your mat",
 butter:g.alone?'Bring the butter from doily to doily before it melts':'Whoever has the butter scores. Bump them to take it',
 spill:'Gather candies and bring them to the doily, six at a time',top:'Be alone on the crown of the turning table to score',
 jam:has?'You are full of jam. Bump the others to pass it on':'Keep away from the jam. Every clean second scores',
 order:'Put on the scale what the red hand asks for. Tow it or push it',bowl:'Stay in the mixing bowl longer than the others',
 hide:has?'You seek. Count while the others hide':'Find a good place. You have 20 seconds'})[g.kind]
export const score=g=>({raid:'Bump a thief to get it back. Most biscuits win',butter:g.alone?'1 point for every doily':'1 point for every second you hold it',spill:'1 point for every candy on the doily',top:'1 point for every second alone up there',
 jam:'1 point for every clean second, 5 for passing it on',order:'Every order filled brings more time',bowl:'1 point for everybody who falls out before you',hide:'1 point for every hidden second, 15 for each find'})[g.kind]
export function doing(g,me,purse){
 const has=purse>0,hunt=g.gone&1
 return {butter:()=>g.alone?'Bring the butter to the next doily':g.holder===me?'Keep the butter, get away!':'Bump whoever has the butter',
   spill:()=>purse>=LOAD?'Full! Bring them to the doily':has?'More candies, or to the doily':'Drive over candies to take them',
   top:()=>g.holder===me?'You score. Stay up here!':'Get up and push the others off',jam:()=>has?'Bump whoever is clean':'Get away from the jam',
   raid:()=>has?'Bring it home to your own mat':'Steal from them, or bump a thief',
   order:()=>'Tow or push things onto the scale',bowl:()=>has?'Out until the next round':'Stay in the bowl',
   hide:()=>has?hunt?'Find them. Drive up close':'Count. They are hiding':hunt?'Stay out of sight':'Hide, the search starts soon'}[g.kind]()
}
// A word behind a name on the board, for what the points alone do not say.
export const tag=(g,id,purse)=>g.stage!=='on'?'':g.kind==='butter'?g.holder===id&&!g.alone?'butter':'':g.kind==='top'?g.holder===id?'crown':'':!purse?'':{jam:'jam',bowl:'out',hide:'seeks',spill:purse+' on board'}[g.kind]??''
export const many=(n,one,more=one+'s')=>n+' '+(n===1?one:more)
