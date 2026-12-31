// Privacy, terms and credits pages. The owner can replace the first two in the
// control room. "## " starts a heading, "- " a list row, a blank line a paragraph.
const escape=text=>String(text).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const privacy=`## Playing
You can play without an account. The game then keeps your name, settings, builds and best times in your own browser.

When you finish a time trial, your chosen name, the time, the vehicle and the path you drove can be saved on the game server and shown to other players. In a room, others see your name and your vehicle. Pick a name that does not say who you are.

If you block a player, that is kept in your browser. If you report one, the game server keeps both names, the reason and the lobby for up to 90 days, so that the owner of the game can look into it. Who is kept out of public lobbies stays stored until that is undone.

The server counts how often each vehicle and course is used. These counts are not linked to anyone.

## With an account
We keep:
- your email address and player name
- your password, scrambled so that nobody can read it, if you chose one
- your builds, best times, race setups and a few game settings, so that every device has them
- when you joined, when you were last here and which devices are signed in
- what you unlocked and what you bought

We use this to sign you in, to unlock what you own on every device and to help you when you ask. We do not sell it, show ads or follow you on other sites.

You type your year of birth when you make an account. It is only used to check that you are old enough and is not kept. People younger than {minAge} cannot make an account. If you think a child has made one, write to us and we will delete it.

## Payments
Payments happen on a page run by Stripe, our payment company. We never see your card number. Stripe tells us that you paid, how much and for what. Stripe handles your details under its own privacy policy at stripe.com/privacy.

## Cookies
Signing in sets one cookie that keeps you signed in. There are no other cookies.

## How long
- Your account stays until you delete it.
- A device is signed out after 90 days without a visit.
- Your internet address is held in memory for up to an hour to stop password guessing, and is not saved.
- Backups are replaced after 7 days.
- Records of sales are kept for as long as tax law asks, without your name or email once the account is deleted.

## Your choices
Open Settings, then Account in the game to change your name or password, to download everything we have about you, or to delete your account. For anything else, write to {contact}.

## Who we are
This game is run by {owner}.`
const terms=`## The game
{owner} runs Ridgeline RC. By playing, you agree to these terms.

## Your account
You must be at least {minAge} years old to make an account. If you are younger than 18, ask a parent or guardian before you buy anything. Keep your password to yourself. You are responsible for what happens in your account.

## Paid content
Some vehicles and courses can be unlocked with a one-time payment. There is no subscription. An unlock belongs to your account, works on every device where you sign in, and cannot be sold or given to someone else.

You get permission to use the content in this game for as long as the game is offered. You do not own the content itself.

## Refunds
If something you bought does not work or is not what you expected, write to {contact} within 14 days and we will refund it. The unlock ends when the money goes back. Rights that the law gives you stay as they are.

## Fair play
Do not cheat, attack the server or use names that insult others. We can remove times and names, and block accounts that do this.

## Changes and problems
The game is offered as it is. It can change, and it can be offline at times. If we stop offering the game for good, we will say so in the game at least 30 days before.

## The law
{law}

## Contact
Write to {contact}.`
const credits=`Ridgeline RC is an independent game. Its vehicles, brands and sponsors are made up. It is not made, sponsored or approved by any vehicle maker.

## Real objects
- Groceries, crockery and toys in the Kitchen: Google Scanned Objects by Google Research, licensed under CC BY 4.0 (creativecommons.org/licenses/by/4.0). Shapes simplified, pictures made smaller, some sets split and some sizes changed.
- Coffee cans, oranges, food cans, mustard, sugar, gelatin box and puzzle cube: Yale-CMU-Berkeley (YCB) Object and Model Set, licensed under CC BY 4.0 (creativecommons.org/licenses/by/4.0). Shapes simplified and colors adjusted.
- Garden objects, plants, rocks, cakes, fruit, brass pans, tires, skies and surfaces: Poly Haven (polyhaven.com), public domain (CC0).

## Sounds
Kenney (kenney.nl) and authors on OpenGameArt and Freesound, public domain (CC0). Music by Zane Little Music, LushoGames and Joth on OpenGameArt, public domain (CC0).

## Software
- three.js, MIT license
- Jolt Physics by Jorrit Rouwe and JoltPhysics.js, MIT license
- ws, MIT license
- Nodemailer, MIT No Attribution license
- Barlow typeface by Jeremy Tribby, SIL Open Font License`
const texts={privacy,terms,credits},titles={privacy:'Privacy',terms:'Terms',credits:'Credits'}
const textOf=(name,settings)=>(settings[name]||texts[name]).replace(/\{(owner|contact|law|minAge)\}/g,(all,key)=>settings[key]||{owner:'the owner of this server',contact:'the owner of this server',law:'The law of the place where the owner lives applies.'}[key])
function pageOf(name,settings){
 const body=textOf(name,settings).split(/\n\s*\n|\n(?=## )/).map(block=>{
   const lines=block.trim().split('\n');let out=''
   if(lines[0]?.startsWith('## '))out+='<h2>'+escape(lines.shift().slice(3))+'</h2>'
   for(let i=0;i<lines.length;){
     const list=lines[i].startsWith('- '),group=[]
     while(i<lines.length&&lines[i].startsWith('- ')===list)group.push(lines[i++])
     out+=list?'<ul>'+group.map(l=>'<li>'+escape(l.slice(2))+'</li>').join('')+'</ul>':'<p>'+escape(group.join(' '))+'</p>'
   }
   return out
 }).join('\n')
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+titles[name]+' • Ridgeline RC</title><style>body{margin:0;background:#101720;color:#e6edf4;font:1.0625rem/1.6 system-ui,sans-serif}main{max-width:42rem;margin:auto;padding:2rem 1.25rem 4rem}h1{font-size:2rem;margin:0 0 1rem}h2{font-size:1.25rem;margin:2rem 0 .5rem}p,ul{margin:0 0 .75rem}nav{margin-bottom:2rem}a{color:#ffb385;margin-right:1.25rem;display:inline-block;padding:.5rem 0}</style><main><nav><a href="/">Back to the game</a>'+
   Object.keys(titles).filter(n=>n!==name).map(n=>'<a href="/'+n+'">'+titles[n]+'</a>').join('')+'</nav><h1>'+titles[name]+'</h1>'+body+'</main></html>'
}
module.exports={pageOf,drafts:{privacy,terms}}
