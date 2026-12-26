// Made-up packaging for the Kitchen's scanned groceries and toys. Every name,
// logo and layout here is invented for the game, and the photographs come from
// label-photos.js. relabel.mjs wraps the results around the scans.
// Sizes: one unit of the game is 100 pixels of the drawing.
import {takePhotos} from './label-photos.js'
const {PI,sin,cos,min,max,abs,round}=Math
let seed=11
const rand=()=>{seed=seed*48271%2147483647;return seed/2147483647}
const SANS='Inter',WIDE='Inter Display',SERIF='Bitstream Charter',SLAB='Caladea',SLIM='Barlow Condensed'
const fit=(c,text,font,size,width)=>{c.font=font.replace('$',size);const w=c.measureText(text).width;if(w>width){size*=width/w;c.font=font.replace('$',size)}return size}
// text(c, 'words', x, y, size, {font, fill, line, thick, width, align, spin, arc})
function text(c,words,x,y,size,{font='900 $px '+WIDE,fill='#fff',line,thick=.12,width=1e9,align='center',spin=0,drop,space=0}={}){
 c.save();c.translate(x,y);c.rotate(spin);c.textAlign=align;c.textBaseline='alphabetic';c.letterSpacing=space*size+'px'
 size=fit(c,words,font,size,width)
 c.lineJoin='round';c.miterLimit=2
 if(drop){c.fillStyle=c.strokeStyle=drop;c.lineWidth=size*thick*(line?1:0);c.translate(size*.05,size*.06);if(line)c.strokeText(words,0,0);c.fillText(words,0,0);c.translate(-size*.05,-size*.06)}
 if(line){c.strokeStyle=line;c.lineWidth=size*thick*2;c.strokeText(words,0,0)}
 c.fillStyle=fill;c.fillText(words,0,0);c.restore();return size
}
const grad=(c,x0,y0,x1,y1,...stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
const glow=(c,x,y,r,a,b)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
const rounded=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)}
// The house mark: a pinion gear with a chequered hub.
function gear(c,x,y,r,color,hole){
 c.save();c.translate(x,y);c.fillStyle=color;c.beginPath()
 for(let i=0;i<48;i++){const a=i*PI/24,q=i%4<2?r:r*.8;c.lineTo(q*cos(a),q*sin(a))}
 c.closePath();c.fill();c.fillStyle=hole;c.beginPath();c.arc(0,0,r*.5,0,7);c.fill()
 c.fillStyle=color;c.beginPath();c.moveTo(-r*.36,r*.2);c.lineTo(-r*.08,-r*.26);c.lineTo(r*.06,-r*.02);c.lineTo(r*.16,-r*.16);c.lineTo(r*.38,r*.2);c.fill();c.restore()
}
function maker(c,x,y,h,ink='#fff',paper='#1d3b3a',name='PIT LANE'){
 const w=h*2.9;rounded(c,x-w/2,y-h/2,w,h,h*.5);c.fillStyle=paper;c.fill()
 gear(c,x-w/2+h*.55,y,h*.36,ink,paper)
 text(c,name,x+h*.36,y+h*.01,h*.36,{font:'italic 800 $px '+SLIM,fill:ink,width:w-h*1.3});text(c,'PANTRY',x+h*.36,y+h*.3,h*.23,{font:'700 $px '+SANS,fill:ink,width:w-h*1.3,space:.18})
}
function barcode(c,x,y,w,h){c.fillStyle='#fff';c.fillRect(x,y,w,h);c.fillStyle='#111';let u=x+w*.07;while(u<x+w*.92){const t=w*(.008+rand()*.022);c.fillRect(u,y+h*.08,t,h*.72);u+=t+w*(.008+rand()*.02)}text(c,'0 27000 '+(10000+rand()*89999|0),x+w/2,y+h*.95,h*.14,{font:'500 $px '+SANS,fill:'#111',width:w*.8})}
function facts(c,x,y,w,ink='#111',paper='#fff'){
 const rows=['Fat 3 g','Saturates 1 g','Salt 0.4 g','Carbohydrate 24 g','Fibre 3 g','Sugars 9 g','Protein 4 g'],u=w/12,h=u*(5.2+rows.length*1.5)
 c.fillStyle=paper;c.fillRect(x,y,w,h);c.strokeStyle=ink;c.lineWidth=u*.16;c.strokeRect(x,y,w,h)
 const say=(s,yy,size,weight=800,align='left')=>text(c,s,align==='left'?x+u*.5:x+w-u*.5,yy,size,{font:weight+' $px '+SANS,fill:ink,align,width:w-u})
 say('Nutrition',y+u*1.7,u*1.7);c.fillStyle=ink;c.fillRect(x+u*.4,y+u*2.1,w-u*.8,u*.5);say('Energy',y+u*4,u*1.25);say('118',y+u*4,u*1.25,800,'right');c.fillRect(x+u*.4,y+u*4.4,w-u*.8,u*.25)
 rows.forEach((r,i)=>{say(r,y+u*(5.9+i*1.5),u*.86,i%3?400:700);c.fillRect(x+u*.4,y+u*(6.25+i*1.5),w-u*.8,u*.06)})
 return h
}
function words(c,lines,x,y,size,{fill='#333',align='left',gap=1.4,font='500 $px '+SANS,width=1e9}={}){for(const l of lines){text(c,l,x,y,size,{font,fill,align,width});y+=size*gap}return y}
const burst=(c,x,y,r,color,a,b,ink='#fff')=>{c.fillStyle=color;c.beginPath();for(let i=0;i<36;i++){const q=i%2?r:r*.87,t=i*PI/18;c.lineTo(x+q*cos(t),y+q*sin(t))}c.closePath();c.fill();text(c,a,x,y+r*(b?.02:.18),r*.56,{fill:ink,width:r*1.5});if(b)text(c,b,x,y+r*.42,r*.3,{font:'700 $px '+SANS,fill:ink,width:r*1.35})}
const wave=(c,w,h,y,lift,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,y-lift);c.bezierCurveTo(w*.66,y+lift*1.6,w*.33,y-lift*1.7,0,y+lift);c.fill()}
const rays=(c,x,y,r,color,n=18)=>{c.fillStyle=color;for(let i=0;i<n;i++){const a=i*2*PI/n;c.beginPath();c.moveTo(x,y);c.arc(x,y,r,a,a+PI/n);c.fill()}}
const picture=(c,p,x,y,w)=>{const h=w*p.height/p.width;c.drawImage(p,x-w/2,y-h/2,w,h)}
const clip=(c,path,draw)=>{c.save();path();c.clip();draw();c.restore()}
const peaks=(c,w,y,h,color,n=4,phase=0)=>{c.fillStyle=color;c.beginPath();c.moveTo(0,y+h*3);for(let i=0;i<=n*6;i++){const t=i/(n*6);c.lineTo(t*w,y-h*(.5+.32*sin(t*n*2.9+phase)+.24*sin(t*n*7.3+phase*2)+.1*sin(i*2.3)))}c.lineTo(w,y+h*3);c.fill()}
const leafShape=(c,x,y,r,turn,color)=>{c.save();c.translate(x,y);c.rotate(turn);c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.5,-r*.42,r,0);c.quadraticCurveTo(r*.5,r*.42,0,0);c.fill();c.strokeStyle='#ffffff55';c.lineWidth=r*.03;c.beginPath();c.moveTo(r*.05,0);c.lineTo(r*.9,0);c.stroke();c.restore()}

// ---- Boxes -----------------------------------------------------------------------------------
// Each: {base, edge, ink, name, front(c,w,h), title(c,x,y,size,width), about, back?}
const boxes=p=>({
 honey:{base:'#f7b52c',edge:'#1f6f78',ink:'#17474d',photo:'cereal',tag:'Toasted oat wheels with honey',title(c,x,y,s,w){text(c,'HONEY HUBS',x,y,s,{fill:'#fff',line:'#17474d',thick:.1,drop:'#0c2a2e',width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,0,h,'#fbd05b','#f5a11c');c.fillRect(0,0,w,h);rays(c,w/2,h*.62,h,'#ffe08a88',20);glow(c,w/2,h*.62,w*.7,'#fff6d8','#fff6d800')
     maker(c,w/2,h*.075,h*.075,'#fff','#1f6f78');text(c,'HONEY',w/2,h*.25,h*.17,{fill:'#fff',line:'#1f6f78',thick:.09,drop:'#123f45',width:w*.88,spin:-.035});text(c,'HUBS',w/2,h*.385,h*.17,{fill:'#ffe37a',line:'#1f6f78',thick:.09,drop:'#123f45',width:w*.8,spin:-.035})
     picture(c,p.cereal,w/2,h*.67,w*1.12);c.fillStyle='#1f6f78';c.fillRect(0,h*.915,w,h*.085);text(c,'TOASTED OAT WHEELS WITH HONEY',w/2,h*.967,h*.03,{font:'800 $px '+SANS,width:w*.86});burst(c,w*.85,h*.47,w*.1,'#e2502c','27','spokes')}},
 crackers:{base:'#8f2f22',edge:'#f2ead6',ink:'#f2ead6',photo:'crisps',tag:'Roasted pepper crackers',title(c,x,y,s,w){text(c,'TRAIL CRISPS',x,y,s,{font:'700 $px '+SLAB,fill:'#f2ead6',width:w})},
   front(c,w,h){c.fillStyle='#f4ecd8';c.fillRect(0,0,w,h);c.fillStyle='#8f2f22';c.fillRect(0,0,w,h*.44);peaks(c,w,h*.445,h*.045,'#c9552d',3,1);peaks(c,w,h*.47,h*.035,'#f4ecd8',4,2.4)
     maker(c,w/2,h*.07,h*.07,'#8f2f22','#f2ead6');text(c,'Trail',w/2,h*.215,h*.15,{font:'italic 700 $px '+SLAB,fill:'#f2ead6',width:w*.8});text(c,'CRISPS',w/2,h*.335,h*.13,{font:'700 $px '+SLAB,fill:'#f6c35a',width:w*.86,space:.03})
     picture(c,p.crisps,w/2,h*.63,w*1.16);text(c,'Roasted red pepper',w/2,h*.89,h*.052,{font:'italic 700 $px '+SLAB,fill:'#8f2f22',width:w*.86});text(c,'BAKED, NEVER FRIED  ·  170 g',w/2,h*.94,h*.024,{font:'700 $px '+SANS,fill:'#5c4632',width:w*.8,space:.06})}},
 cakemix:{base:'#4b2a4f',edge:'#f3d9a4',ink:'#f3d9a4',photo:'cake',tag:'Cake mix with a crumb topping',title(c,x,y,s,w){text(c,'Cinnamon Crumble',x,y,s,{font:'italic 700 $px '+SERIF,fill:'#f3d9a4',width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,0,h,'#5a335f','#341a38');c.fillRect(0,0,w,h);glow(c,w/2,h*.6,w*.75,'#d99a5a','#d99a5a00');c.strokeStyle='#f3d9a4';c.lineWidth=h*.006;c.strokeRect(w*.035,h*.03,w*.93,h*.94)
     maker(c,w/2,h*.1,h*.075,'#4b2a4f','#f3d9a4');text(c,'Cinnamon',w/2,h*.235,h*.12,{font:'italic 700 $px '+SERIF,fill:'#fff3d9',width:w*.84});text(c,'CRUMBLE CAKE',w/2,h*.315,h*.062,{font:'700 $px '+SERIF,fill:'#f3b562',width:w*.8,space:.08});picture(c,p.cake,w/2,h*.6,w*1.02)
     c.fillStyle='#f3d9a4';c.fillRect(w*.035,h*.84,w*.93,h*.1);text(c,'Just add butter, egg and water',w/2,h*.904,h*.044,{font:'italic 700 $px '+SERIF,fill:'#4b2a4f',width:w*.84})}},
 fruitsnacks:{base:'#d8375e',edge:'#ffd23d',ink:'#fff',photo:'fruit',tag:'Chewy tire shapes with fruit juice',title(c,x,y,s,w){text(c,'FRUIT GRIPS',x,y,s,{fill:'#fff',line:'#7d1238',thick:.1,width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,w,h,'#ff7a4d','#d8285e');c.fillRect(0,0,w,h);for(let i=0;i<9;i++){c.strokeStyle='#ffffff16';c.lineWidth=h*.05;c.beginPath();c.arc(w*.5,h*.72,h*(.16+i*.11),0,7);c.stroke()}
     maker(c,w*.27,h*.1,h*.095,'#fff','#7d1238');text(c,'FRUIT',w/2,h*.32,h*.2,{fill:'#ffe14f',line:'#7d1238',thick:.09,drop:'#54082a',width:w*.86,spin:-.04});text(c,'GRIPS',w/2,h*.49,h*.2,{fill:'#fff',line:'#7d1238',thick:.09,drop:'#54082a',width:w*.86,spin:-.04})
     picture(c,p.fruit,w/2,h*.745,w*1.06);c.fillStyle='#ffd23d';c.fillRect(0,h*.915,w,h*.085);text(c,'CHEWY TIRE SHAPES WITH REAL FRUIT JUICE',w/2,h*.97,h*.034,{font:'800 $px '+SANS,fill:'#7d1238',width:w*.9});burst(c,w*.85,h*.12,h*.1,'#1f8f7c','24','pouches')}},
 tea:{base:'#e9efdc',edge:'#2f6b4f',ink:'#2f6b4f',photo:'tea',tag:'Green tea with jasmine flowers',title(c,x,y,s,w){text(c,'Jasmine Green Tea',x,y,s,{font:'italic 700 $px '+SERIF,fill:'#2f6b4f',width:w})},
   front(c,w,h){c.fillStyle='#eef3e2';c.fillRect(0,0,w,h);c.fillStyle='#2f6b4f';c.fillRect(0,0,w*.5,h);for(let i=0;i<15;i++)leafShape(c,w*(.02+.46*rand()),h*rand(),h*.2,rand()*6,i%2?'#3d8061':'#255a42');maker(c,w*.25,h*.13,h*.13,'#2f6b4f','#eef3e2')
     text(c,'Jasmine',w*.25,h*.46,h*.2,{font:'italic 700 $px '+SERIF,fill:'#fff',width:w*.44});text(c,'GREEN TEA',w*.25,h*.58,h*.09,{font:'700 $px '+SERIF,fill:'#d8e6a4',width:w*.36,space:.1});text(c,'16 CUPS',w*.25,h*.88,h*.07,{font:'700 $px '+SANS,fill:'#d8e6a4',width:w*.3,space:.1});picture(c,p.tea,w*.76,h*.56,w*.52)}},
 cocoa:{base:'#5b2c1b',edge:'#f1c9a0',ink:'#ffe9cf',photo:'cocoa',tag:'Milk chocolate drink',title(c,x,y,s,w){text(c,'HOT COCOA',x,y,s,{font:'700 $px '+SLAB,fill:'#ffe9cf',width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,w,h,'#7a3b22','#3d1b10');c.fillRect(0,0,w,h);glow(c,w*.75,h*.5,w*.42,'#e9a469','#e9a46900');maker(c,w*.26,h*.15,h*.14,'#5b2c1b','#ffe9cf');text(c,'Hot',w*.26,h*.45,h*.23,{font:'italic 700 $px '+SLAB,fill:'#ffe9cf',width:w*.4});text(c,'COCOA',w*.26,h*.67,h*.22,{font:'700 $px '+SLAB,fill:'#f3a96b',width:w*.45});picture(c,p.cocoa,w*.75,h*.5,w*.55);text(c,'12 CUPS  ·  MILK CHOCOLATE',w*.26,h*.86,h*.055,{font:'700 $px '+SANS,fill:'#ffe9cf',width:w*.4,space:.03})}},
 cupcakes:{base:'#1d7f86',edge:'#ffd7c4',ink:'#fff',photo:'cupcakes',tag:'8 cakes with a cream swirl',title(c,x,y,s,w){text(c,'Swirl Cakes',x,y,s,{font:'italic 700 $px '+SLAB,fill:'#fff',width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,w,0,'#17686f','#36a3a4');c.fillRect(0,0,w,h);for(let i=0;i<w/40;i++){c.fillStyle='#ffffff10';c.fillRect(i*80,0,40,h)}glow(c,w*.71,h*.55,h*.8,'#ffe8dc','#ffe8dc00');maker(c,w*.23,h*.14,h*.15,'#1d7f86','#ffd7c4');text(c,'Swirl',w*.23,h*.45,h*.29,{font:'italic 700 $px '+SLAB,fill:'#fff',width:w*.4,drop:'#0d474c'});text(c,'CAKES',w*.23,h*.67,h*.2,{font:'700 $px '+SLAB,fill:'#ffd7c4',width:w*.4,drop:'#0d474c',space:.05});text(c,'8 chocolate cupcakes',w*.23,h*.84,h*.085,{font:'600 $px '+SANS,fill:'#fff',width:w*.38});picture(c,p.cupcakes,w*.7,h*.52,w*.68)}},
 donutsticks:{base:'#f4a7b9',edge:'#7a2340',ink:'#7a2340',photo:'doughnuts',tag:'6 glazed doughnuts',title(c,x,y,s,w){text(c,'PIT STOP DOUGHNUTS',x,y,s,{fill:'#fff',line:'#7a2340',thick:.1,width:w})},
   front(c,w,h){c.fillStyle='#f8b9c7';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=46)for(let x=0;x<w;x+=46){c.fillStyle='#ffffff40';if((x/46+y/46)%2<1)c.fillRect(x,y,46,46)}maker(c,w*.17,h*.17,h*.2,'#fff','#7a2340');text(c,'PIT STOP',w*.27,h*.52,h*.27,{fill:'#7a2340',width:w*.46});text(c,'DOUGHNUTS',w*.27,h*.8,h*.27,{fill:'#fff',line:'#7a2340',thick:.1,width:w*.46});picture(c,p.doughnuts,w*.755,h*.53,w*.5)}},
 raisins:{base:'#3b2f6b',edge:'#f0b93a',ink:'#fff',photo:'raisins',tag:'Raisins in dark chocolate',title(c,x,y,s,w){text(c,'GRAVEL',x,y,s,{fill:'#f0b93a',width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,0,h,'#4c3d8a','#2a2052');c.fillRect(0,0,w,h);picture(c,p.raisins,w*.5,h*.8,w*.92);maker(c,w*.17,h*.14,h*.14,'#3b2f6b','#f0b93a');text(c,'GRAVEL',w*.5,h*.52,h*.32,{fill:'#f0b93a',line:'#1c1440',thick:.07,width:w*.84});text(c,'CHOCOLATE RAISINS',w*.66,h*.175,h*.1,{font:'800 $px '+SANS,fill:'#fff',width:w*.56,space:.06})}},
 sugar:{base:'#f6f1e6',edge:'#c8553d',ink:'#8c3322',photo:'sugar',tag:'Fine cane sugar',title(c,x,y,s,w){text(c,'CANE SUGAR',x,y,s,{font:'700 $px '+SLAB,fill:'#8c3322',width:w})},
   front(c,w,h){c.fillStyle='#f8f3e8';c.fillRect(0,0,w,h);c.fillStyle='#c8553d';for(let i=0;i<9;i++)c.fillRect(i*w/8.5,0,w/17,h*.1);c.beginPath();c.arc(w/2,h*.36,w*.42,0,7);c.fill();maker(c,w/2,h*.2,h*.058,'#c8553d','#f8f3e8');text(c,'Cane',w/2,h*.35,h*.13,{font:'italic 700 $px '+SLAB,fill:'#fff',width:w*.66});text(c,'SUGAR',w/2,h*.45,h*.1,{font:'700 $px '+SLAB,fill:'#ffe0b8',width:w*.62,space:.05});picture(c,p.sugar,w/2,h*.74,w*1.02);text(c,'FINE  ·  500 g',w/2,h*.955,h*.035,{font:'700 $px '+SANS,fill:'#8c3322',space:.1,width:w*.8})}},
 gelatin:{base:'#0f7f6b',edge:'#ffe066',ink:'#fff',photo:'gelatin',tag:'Strawberry flavour dessert',title(c,x,y,s,w){text(c,'TREMOR',x,y,s,{fill:'#ffe066',width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,0,h,'#12a184','#0b6757');c.fillRect(0,0,w,h);glow(c,w/2,h*.68,w*.6,'#d9fff0','#d9fff000');maker(c,w/2,h*.09,h*.085,'#0f7f6b','#ffe066');[...'TREMOR'].forEach((l,i)=>text(c,l,w*(.15+.14*i),h*(.3+(i%2?.025:-.01)),h*.17,{fill:'#ffe066',line:'#064a3d',thick:.09,spin:(i%2?.12:-.1)}));picture(c,p.gelatin,w/2,h*.64,w*.94);text(c,'STRAWBERRY GELATIN',w/2,h*.945,h*.062,{font:'800 $px '+SANS,width:w*.88})}},
 cola:{base:'#5a1f2e',edge:'#f1b45a',ink:'#fbe6c4',photo:'cola',tag:'12 cans of cola',title(c,x,y,s,w){text(c,'Old Camp Cola',x,y,s,{font:'italic 700 $px '+SLAB,fill:'#fbe6c4',width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,w,0,'#6d2637','#3f1220');c.fillRect(0,0,w,h);c.save();c.beginPath();c.rect(0,0,w,h);c.clip();for(let i=0;i<4;i++){c.fillStyle=['#f1b45a','#d97a3a','#b04a36','#7e2c3a'][i];c.fillRect(0,h*(.7+i*.075),w,h*.05)}picture(c,p.cola,w*.8,h*.5,h*1.5);c.restore();text(c,'Old Camp',w*.38,h*.42,h*.34,{font:'italic 700 $px '+SLAB,fill:'#fbe6c4',width:w*.4});text(c,'COLA',w*.38,h*.64,h*.22,{font:'700 $px '+SLAB,fill:'#f1b45a',width:w*.5,space:.3});maker(c,w*.09,h*.2,h*.17,'#5a1f2e','#f1b45a');text(c,'12 CANS',w*.09,h*.5,h*.13,{font:'800 $px '+SANS,fill:'#fbe6c4',width:w*.14})}},
 soda:{base:'#f7c843',edge:'#d9542b',ink:'#8c2c12',photo:'soda',tag:'12 cans of sparkling orange and lemon',title(c,x,y,s,w){text(c,'CITRUS SKID',x,y,s,{fill:'#d9542b',width:w})},
   front(c,w,h){c.fillStyle=grad(c,0,0,w,h,'#ffd95e','#f6a92c');c.fillRect(0,0,w,h);for(let i=0;i<46;i++){c.fillStyle='#ffffff'+(30+rand()*50|0);c.beginPath();c.arc(rand()*w,rand()*h,3+rand()*15,0,7);c.fill()}c.save();c.beginPath();c.rect(0,0,w,h);c.clip();picture(c,p.soda,w*.8,h*.52,h*1.55);c.restore();maker(c,w*.09,h*.18,h*.17,'#fff','#d9542b');text(c,'CITRUS',w*.4,h*.52,h*.36,{fill:'#fff',line:'#d9542b',thick:.09,width:w*.42,spin:-.03});text(c,'SKID',w*.4,h*.85,h*.32,{fill:'#d9542b',width:w*.46,spin:-.03});text(c,'12 CANS',w*.09,h*.5,h*.13,{font:'800 $px '+SANS,fill:'#8c2c12',width:w*.16})}},
 crayons:{base:'#2b4fa8',edge:'#ff8a3c',ink:'#fff',photo:null,tag:'24 wax crayons',title(c,x,y,s,w){text(c,'SCRIBBLE STICKS',x,y,s,{fill:'#fff',width:w})},
   front(c,w,h){c.fillStyle='#2b4fa8';c.fillRect(0,0,w,h);const colors=['#e23c2e','#f08a24','#f6cf33','#45a349','#1f9fb5','#7a4bb8','#e2629c','#5a3421'];c.fillStyle='#14306e';rounded(c,w*.07,h*.52,w*.86,h*.38,w*.04);c.fill();colors.forEach((k,i)=>{const x=w*(.105+i*.1),t=w*.09,y=h*.6;c.fillStyle=k;c.beginPath();c.moveTo(x+t*.32,y-h*.06);c.lineTo(x+t*.68,y-h*.06);c.lineTo(x+t*.95,y);c.lineTo(x+t*.05,y);c.fill();c.fillRect(x,y,t,h*.29);c.fillStyle='#00000038';c.fillRect(x,y+h*.03,t,h*.014);c.fillRect(x,y+h*.24,t,h*.014);c.fillStyle='#ffffff48';c.fillRect(x+t*.18,y,t*.14,h*.29);c.fillStyle='#00000022';c.fillRect(x+t*.8,y,t*.2,h*.29)})
     text(c,'SCRIBBLE',w/2,h*.31,h*.14,{fill:'#ffe14f',width:w*.86,spin:-.03});text(c,'STICKS',w/2,h*.425,h*.12,{fill:'#fff',width:w*.7,spin:-.03});burst(c,w*.82,h*.52,w*.12,'#ff8a3c','24');text(c,'WAX CRAYONS',w/2,h*.955,h*.04,{font:'800 $px '+SANS,width:w*.8,space:.1})}}
})
// Sides that every box shares, in its own colours.
function back(c,w,h,b,p){
 c.fillStyle=b.base;c.fillRect(0,0,w,h);const u=min(w,h)
 if(w>h*1.35){b.title(c,w*.3,h*.34,h*.2,w*.5);words(c,[b.tag,'Packed for long days on small trails.','Store in a cool, dry place.'],w*.05,h*.48,h*.075,{fill:b.ink,width:w*.5});const f=min(h*.86,w*.3);facts(c,w-f*.78-h*.07,h*.07,f*.74);barcode(c,w*.05,h*.77,w*.17,h*.17);return}
 b.title(c,w/2,h*(b.photo?.13:.235),h*.09,w*.82);words(c,[b.tag],w/2,h*(b.photo?.19:.285),u*.05,{fill:b.ink,align:'center',width:w*.86})
 if(!b.photo){words(c,['Draw the line first.','Then drive it.'],w/2,h*.36,u*.075,{fill:b.ink,align:'center',width:w*.86});['#e23c2e','#f6cf33','#45a349','#1f9fb5'].forEach((k,i)=>{c.strokeStyle=k;c.lineWidth=u*.03;c.lineCap='round';c.beginPath();for(let j=0;j<=40;j++)c.lineTo(w*(.12+j*.019),h*(.55+i*.055)+sin(j*.55+i)*h*.018);c.stroke()});barcode(c,w*.62,h*.84,w*.31,h*.11);return}
 c.fillStyle='#ffffffe8';rounded(c,w*.06,h*.23,w*.88,h*.38,u*.03);c.fill()
 clip(c,()=>rounded(c,w*.06,h*.23,w*.88,h*.38,u*.03),()=>{if(b.photo)picture(c,p[b.photo],w*.5,h*.42,min(w*.62,h*.46))})
 words(c,['A snack for the crew.','Every great build starts at the kitchen','table. Take a break, check your wheel','nuts, then go round once more.'],w*.07,h*.655,u*.042,{fill:b.ink,width:w*.86})
 facts(c,w*.07,h*.79,min(w*.3,h*.13));barcode(c,w*.62,h*.86,w*.31,h*.1)
}
function side(c,w,h,b,p,k){
 c.fillStyle=k?b.base:b.edge;c.fillRect(0,0,w,h)
 if(!k){c.fillStyle=b.base;c.fillRect(0,0,w,h*.22)}
 // A narrow side carries its name from the bottom up, like the spine of a book.
 if(h>w*2.9){c.fillStyle=b.base;c.fillRect(0,0,w,h);c.save();c.translate(w/2,h*.44);c.rotate(-PI/2);b.title(c,0,w*.2,w*.52,h*.7);c.restore();if(!k)barcode(c,w*.16,h*.88,w*.68,h*.08);else gear(c,w/2,h*.91,w*.24,b.edge,b.base)}
 else if(h>w*1.35){b.title(c,w/2,h*.14,h*.06,w*.76);if(k){if(b.photo)picture(c,p[b.photo],w/2,h*.42,min(w*1.2,h*.5));words(c,b.tag.split(' ').reduce((l,s)=>{const last=l.at(-1);last&&(last+s).length<14?l[l.length-1]=last+' '+s:l.push(s);return l},[]),w/2,h*.72,w*.11,{fill:b.ink,align:'center',width:w*.86})}else{facts(c,w*.1,h*.28,min(w*.8,h*.32));barcode(c,w*.14,h*.86,w*.72,h*.09)}}
 else if(w>h*2.4){c.fillStyle=b.base;c.fillRect(0,0,w,h);b.title(c,w/2,h*.68,h*.5,w*.62);gear(c,w*.08,h/2,h*.26,b.edge,b.base);gear(c,w*.92,h/2,h*.26,b.edge,b.base)}
 else if(k){c.fillStyle=b.base;c.fillRect(0,0,w,h);b.title(c,w/2,h*.24,h*.14,w*.78);if(b.photo)picture(c,p[b.photo],w/2,h*.62,min(w*.9,h*.8))}
 else{b.title(c,w/2,h*.16,h*.12,w*.86);facts(c,w*.07,h*.28,min(w*.42,h*.42));barcode(c,w*.58,h*.7,w*.34,h*.2);words(c,['Keep dry.','Best shared.','Recycle me.'],w*.58,h*.38,h*.07,{fill:b.edge==='#f2ead6'||b.edge>'#e'?'#333':'#fff',width:w*.36})}
}
const plain=(c,w,h,b)=>{c.fillStyle=b.base;c.fillRect(0,0,w,h);const flat=w>=h;c.save();if(!flat){c.translate(w,0);c.rotate(PI/2);[w,h]=[h,w]}b.title(c,w/2,h*.6,h*.36,w*.7);c.restore()}

// ---- Labels that go all the way round: the front is in the middle -------------------------------
const wraps=p=>({
 soup(c,w,h){c.fillStyle='#1f5a3c';c.fillRect(0,0,w,h);c.fillStyle='#f5ecd3';c.fillRect(0,h*.62,w,h*.38);c.fillStyle='#e6a52e';c.fillRect(0,h*.6,w,h*.03)
   const m=w/2;maker(c,m,h*.12,h*.12,'#1f5a3c','#f5ecd3');text(c,'Tomato',m,h*.36,h*.2,{font:'italic 700 $px '+SLAB,fill:'#fff',width:w*.27});text(c,'SOUP',m,h*.53,h*.15,{font:'700 $px '+SLAB,fill:'#f3b94a',width:w*.24,space:.12});picture(c,p.tomatoes,m,h*.76,h*.5)
   facts(c,w*.06,h*.09,w*.12);barcode(c,w*.05,h*.75,w*.14,h*.18);words(c,['Warm gently.','Stir now and then.','Serves two hungry','drivers.'],w*.8,h*.18,h*.055,{fill:'#f5ecd3',width:w*.17});picture(c,p.tomatoes,w*.89,h*.76,h*.4)},
 tuna(c,w,h){c.fillStyle='#e8662f';c.fillRect(0,0,w,h);c.fillStyle='#fbf0d8';c.fillRect(0,h*.72,w,h*.28)
   const fish=(x,y,s)=>{c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#17394a';c.beginPath();c.moveTo(-50,0);c.bezierCurveTo(-20,-30,30,-26,48,-3);c.lineTo(72,-24);c.quadraticCurveTo(62,0,72,24);c.lineTo(48,3);c.bezierCurveTo(30,26,-20,28,-50,0);c.fill();c.beginPath();c.moveTo(-6,-20);c.lineTo(14,-40);c.lineTo(20,-18);c.fill();c.fillStyle='#fbf0d8';c.beginPath();c.moveTo(-46,4);c.bezierCurveTo(-18,24,20,20,44,4);c.quadraticCurveTo(0,8,-46,4);c.fill();c.beginPath();c.arc(-34,-4,3.4,0,7);c.fill();c.restore()}
   const m=w/2;text(c,'TUNA',m+w*.02,h*.6,h*.5,{fill:'#fff',width:w*.2});text(c,'IN SPRING WATER',m,h*.91,h*.15,{font:'800 $px '+SANS,fill:'#17394a',width:w*.24});fish(m-w*.16,h*.4,h/95);maker(c,m+w*.18,h*.36,h*.26,'#fff','#17394a');barcode(c,w*.04,h*.14,w*.1,h*.5);fish(w*.9,h*.4,h/110);text(c,'TUNA',w*.24,h*.55,h*.36,{fill:'#fff',width:w*.12})},
 meat(c,w,h){c.fillStyle='#f3e7cf';c.fillRect(0,0,w,h);c.fillStyle='#a8322a';c.fillRect(0,0,w,h*.34);c.fillStyle='#2c4a3a';c.fillRect(0,h*.34,w,h*.03);for(const m of [.5,0,1]){text(c,'LUNCHEON',w*m,h*.17,h*.15,{font:'700 $px '+SLAB,fill:'#fff',width:w*.3});text(c,'MEAT',w*m,h*.31,h*.13,{font:'700 $px '+SLAB,fill:'#f6cf8a',width:w*.2,space:.2});picture(c,p.meat,w*m,h*.66,w*.27)}
   facts(c,w*.205,h*.42,w*.07);barcode(c,w*.72,h*.68,w*.09,h*.24);maker(c,w*.765,h*.5,h*.15,'#fff','#a8322a')},
 cocoamix(c,w,h){c.fillStyle=grad(c,0,0,0,h,'#7b4022','#4a2110');c.fillRect(0,0,w,h);const m=w/2;c.fillStyle='#ffdf9e';c.beginPath();c.ellipse(m,h*.32,w*.165,h*.24,0,0,7);c.fill();maker(c,m,h*.165,h*.075,'#ffdf9e','#7b4022');text(c,'COCOA',m,h*.33,h*.13,{fill:'#7b4022',width:w*.29});text(c,'MIX',m,h*.455,h*.12,{fill:'#c8502c',width:w*.2});picture(c,p.cocoa,m,h*.76,w*.36);facts(c,w*.05,h*.12,w*.12);barcode(c,w*.05,h*.72,w*.13,h*.16);words(c,['Stir three spoons','into warm milk.','Add marshmallows','if the lap was good.'],w*.8,h*.2,h*.04,{fill:'#ffdf9e',width:w*.16});picture(c,p.cocoa,w*.88,h*.62,w*.18)},
 instant(c,w,h){c.fillStyle=grad(c,0,0,0,h,'#8b2f1f','#5a1a12');c.fillRect(0,0,w,h);c.fillStyle='#e7b45c';c.fillRect(0,0,w,h*.05);c.fillRect(0,h*.95,w,h*.05);for(const m of [.5,0,1]){text(c,'House',w*m,h*.27,h*.13,{font:'italic 700 $px '+SERIF,fill:'#fff1d8',width:w*.24});text(c,'BLEND',w*m,h*.375,h*.09,{font:'700 $px '+SERIF,fill:'#e7b45c',width:w*.23,space:.12});picture(c,p.coffee,w*m,h*.62,w*.28);text(c,'INSTANT COFFEE',w*m,h*.88,h*.04,{font:'700 $px '+SANS,fill:'#fff1d8',width:w*.23,space:.06});maker(c,w*m,h*.12,h*.07,'#8b2f1f','#e7b45c')}facts(c,w*.19,h*.2,w*.11);barcode(c,w*.7,h*.6,w*.1,h*.2);words(c,['One spoon,','hot water,','no hurry.'],w*.7,h*.25,h*.04,{fill:'#fff1d8',width:w*.11})},
 sprinkles(c,w,h){c.fillStyle='#fffaf0';c.fillRect(0,0,w,h);c.fillStyle='#d99a1e';c.fillRect(0,0,w,h*.05);c.fillRect(0,h*.95,w,h*.05);const m=w/2;text(c,'Gold',m,h*.38,h*.27,{font:'italic 700 $px '+SLAB,fill:'#c7821a',width:w*.25});text(c,'SPRINKLES',m,h*.55,h*.13,{font:'700 $px '+SLAB,fill:'#5a3a1c',width:w*.27});maker(c,m,h*.75,h*.17,'#fff','#c7821a');facts(c,w*.04,h*.12,w*.15);barcode(c,w*.78,h*.55,w*.17,h*.32);words(c,['Shake over','anything that','sits still.'],w*.78,h*.22,h*.09,{fill:'#5a3a1c',width:w*.18})},
 sauce(c,w,h){c.fillStyle='#2a2420';c.fillRect(0,0,w,h);c.fillStyle='#e9d6a8';c.fillRect(0,h*.03,w,h*.012);c.fillRect(0,h*.955,w,h*.012);const m=w/2;maker(c,m,h*.13,h*.1,'#2a2420','#e9d6a8');text(c,'SMOKY',m,h*.31,h*.13,{font:'700 $px '+SLAB,fill:'#e9d6a8',width:w*.27});text(c,'No. 27',m,h*.47,h*.16,{font:'italic 700 $px '+SLAB,fill:'#e8622c',width:w*.26});picture(c,p.chili,m,h*.66,w*.27);text(c,'CHILI SAUCE',m,h*.87,h*.06,{font:'700 $px '+SANS,fill:'#e9d6a8',width:w*.26,space:.08});facts(c,w*.05,h*.14,w*.13);barcode(c,w*.8,h*.66,w*.14,h*.2);words(c,['Hot, but','not that','hot.'],w*.8,h*.24,h*.07,{fill:'#e9d6a8',width:w*.15})},
 // The bottle shows wherever this stays empty.
 mustard(c,w,h){for(const [m,front] of [[.5,1],[0,0],[1,0]]){const x=w*m;c.fillStyle='#7d2a18';rounded(c,x-w*.16,h*.12,w*.32,h*.7,w*.055);c.fill();c.strokeStyle='#fff3cf';c.lineWidth=h*.008;rounded(c,x-w*.15,h*.14,w*.3,h*.66,w*.048);c.stroke();maker(c,x,h*.235,h*.08,'#7d2a18','#fff3cf');text(c,'Yellow',x,h*.42,h*.15,{font:'italic 700 $px '+SLAB,fill:'#ffd23d',width:w*.26});text(c,'MUSTARD',x,h*.54,h*.08,{font:'700 $px '+SLAB,fill:'#fff3cf',width:w*.26});if(front)text(c,'MILD AND CREAMY',x,h*.7,h*.036,{font:'700 $px '+SANS,fill:'#fff3cf',width:w*.2,space:.06});else barcode(c,x+(m?-w*.1:w*.02),h*.63,w*.09,h*.12)}},
 // Drawn straight onto the can: the seam is at the ends, the front twice.
 coffee(c,w,h){c.fillStyle='#17463f';c.fillRect(0,0,w,h);peaks(c,w,h*.9,h*.1,'#0f332e',6,1);for(const y of [.035,.93]){c.fillStyle='#e8a33a';c.fillRect(0,h*y,w,h*.018);c.fillStyle='#f6e7c6';c.fillRect(0,h*(y+.024),w,h*.007)}
   for(const m of [.235,.735]){const x=w*m;c.fillStyle='#f6e7c6';c.beginPath();c.ellipse(x,h*.45,w*.158,h*.35,0,0,7);c.fill();c.fillStyle='#b4452a';c.beginPath();c.ellipse(x,h*.45,w*.15,h*.333,0,0,7);c.fill();clip(c,()=>{c.beginPath();c.ellipse(x,h*.45,w*.15,h*.333,0,0,7)},()=>{glow(c,x,h*.62,w*.14,'#f0a050','#f0a05000');picture(c,p.coffee,x,h*.64,w*.185)});text(c,'Low Range',x,h*.31,h*.17,{font:'italic 700 $px '+SLAB,fill:'#fff6e2',width:w*.2});text(c,'COFFEE',x,h*.44,h*.12,{font:'700 $px '+SLAB,fill:'#ffd27a',width:w*.22,space:.06});text(c,'GROUND  ·  300 g',x,h*.87,h*.045,{font:'700 $px '+SANS,fill:'#f6e7c6',width:w*.2,space:.08})}
   for(const m of [.485,.985]){maker(c,w*(m>.9?.0:.485)+(m>.9?w*.965:0),h*.2,h*.1,'#17463f','#f6e7c6')}barcode(c,w*.45,h*.6,w*.07,h*.2);words(c,['One spoon','per cup.','One more','for the','driver.'],w*.45,h*.33,h*.045,{fill:'#f6e7c6',width:w*.08});facts(c,w*.935,h*.32,w*.05)}
})
// Drawn flat over one side of a toy. Whatever stays empty keeps the scan.
const decals={
 wing(c,w,h){for(const s of [-1,1]){c.save();c.translate(w/2,0);c.scale(s,1);c.fillStyle='#fff6e2';c.beginPath();c.moveTo(w*.13,h*.93);c.lineTo(w*.46,h*.74);c.lineTo(w*.46,h*.62);c.lineTo(w*.13,h*.7);c.fill();c.fillStyle='#1c2c3c';c.beginPath();c.moveTo(w*.13,h*.65);c.lineTo(w*.46,h*.585);c.lineTo(w*.46,h*.54);c.lineTo(w*.13,h*.57);c.fill();c.restore()}
   c.save();c.translate(w*.24,h*.47);c.rotate(PI);text(c,'27',0,h*.05,h*.13,{fill:'#fff6e2',width:w*.2});c.restore();c.save();c.translate(w*.76,h*.47);c.rotate(PI);text(c,'27',0,h*.05,h*.13,{fill:'#fff6e2',width:w*.2});c.restore()},
 number(c,w,h){c.fillStyle='#fff6e2';c.beginPath();c.arc(w/2,h/2,h*.46,0,7);c.fill();text(c,'27',w/2,h*.68,h*.5,{fill:'#7a2a16',width:h*.7})},
 smokebox(c,w,h){const r=h*.5,x=w/2,y=h/2;c.fillStyle='#2b2d30';c.fillRect(0,0,w,h);c.strokeStyle='#4a4e52';c.lineWidth=h*.03;c.beginPath();c.arc(x,y,r*.84,0,7);c.stroke();c.beginPath();c.arc(x,y,r*.62,0,7);c.stroke();for(let i=0;i<16;i++){c.fillStyle='#6a6f74';c.beginPath();c.arc(x+r*.73*cos(i*PI/8),y+r*.73*sin(i*PI/8),h*.013,0,7);c.fill()}c.fillStyle='#8a8f94';for(const s of [-.16,.16])c.fillRect(x-r*.62,y+s*h-h*.018,r*.75,h*.036);c.fillStyle='#e7b45c';c.beginPath();c.arc(x,y,h*.075,0,7);c.fill()},
 // A plain wooden bee: dark bands on yellow, one simple eye.
 beeside(c,w,h){c.fillStyle='#f2b51d';c.fillRect(0,0,w,h);c.fillStyle='#33231a';for(let i=0;i<5;i++){c.beginPath();const x=w*(.02+i*.125);c.moveTo(x,h);c.quadraticCurveTo(x+w*.08,h*.5,x+w*.05,0);c.lineTo(x+w*.11,0);c.quadraticCurveTo(x+w*.145,h*.5,x+w*.062,h);c.fill()}c.fillStyle='#fffaf0';c.beginPath();c.arc(w*.83,h*.4,h*.17,0,7);c.fill();c.fillStyle='#33231a';c.beginPath();c.arc(w*.85,h*.42,h*.1,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(w*.865,h*.38,h*.035,0,7);c.fill();c.strokeStyle='#33231a';c.lineWidth=h*.035;c.lineCap='round';c.beginPath();c.arc(w*.88,h*.62,h*.13,.4,2.2);c.stroke()},
 beetop(c,w,h){c.fillStyle='#f2b51d';c.fillRect(0,0,w,h);c.fillStyle='#33231a';for(let i=0;i<5;i++)c.fillRect(w*(.07+i*.125),0,w*.062,h)}
}
const badge={ // The Backyard's lubricant can, 512 pixels square as scanned.
 lubricant(c,k){rounded(c,k*207,k*57,k*98,k*139,k*9);c.fillStyle='#fff4dc';c.fill();c.fillStyle='#1d5a44';rounded(c,k*211,k*61,k*90,k*131,k*7);c.fill();gear(c,k*256,k*91,k*21,'#ffc13d','#1d5a44');text(c,'TRAIL',k*256,k*147,k*30,{fill:'#fff4dc',width:k*78});text(c,'LUBE',k*256,k*179,k*30,{fill:'#ffc13d',width:k*74})}
}
// jobs: [{kind, id, face, w, h, scale}], sizes in units. Returns PNG data URLs.
export async function drawLabels(jobs){
 for(const f of ['italic 800 40px "Barlow Condensed"'])await document.fonts.load(f)
 const p=await takePhotos()
 p.shoot('cola',900,1100,[p.can((c,w,h)=>{c.fillStyle='#5a1f2e';c.fillRect(0,0,w,h);['#f1b45a','#d97a3a','#b04a36'].forEach((k,i)=>{c.fillStyle=k;c.fillRect(0,h*(.74+i*.06),w,h*.04)});for(const m of [.25,.75]){text(c,'Old Camp',w*m,h*.4,h*.2,{font:'italic 700 $px '+SLAB,fill:'#fbe6c4',width:w*.3});text(c,'COLA',w*m,h*.6,h*.17,{font:'700 $px '+SLAB,fill:'#f1b45a',width:w*.28,space:.1})}},-.55,0,1.35,.06),p.can((c,w,h)=>{c.fillStyle='#fbe6c4';c.fillRect(0,0,w,h);for(const m of [.25,.75])text(c,'COLA',w*m,h*.55,h*.24,{font:'700 $px '+SLAB,fill:'#5a1f2e',width:w*.3})},1.15,-1.3,1.6,-.05)],{from:[0,3.2,10],at:[.1,1.75,0],lens:30})
 p.shoot('soda',900,1100,[p.can((c,w,h)=>{c.fillStyle='#f6a92c';c.fillRect(0,0,w,h);c.fillStyle='#d9542b';c.fillRect(0,h*.72,w,h*.28);for(const m of [.25,.75]){text(c,'CITRUS',w*m,h*.4,h*.2,{fill:'#fff',line:'#d9542b',thick:.08,width:w*.32});text(c,'SKID',w*m,h*.62,h*.18,{fill:'#d9542b',width:w*.3})}},-.35,0,1.4,.06),p.pantry('orange',1.7,1.5,0,.6),p.kitchen('lemon',1.6,-1.8,0,1,.8)],{from:[0,3,10],at:[0,1.7,0],lens:30})
 const packs=boxes(p),bands=wraps(p)
 return jobs.map(({kind,id,face,w,h,scale})=>{
   const c=document.createElement('canvas');c.width=max(1,whole(w*scale));c.height=max(1,whole(h*scale));const x=c.getContext('2d');x.scale(scale/100,scale/100);w*=100;h*=100
   x.imageSmoothingQuality='high'
   if(kind==='box'){
     const b=packs[id]
     x.save();x.beginPath();x.rect(0,0,w,h);x.clip()
     if(face==='front')b.front(x,w,h);else if(face==='back')back(x,w,h,b,p);else if(face==='left')side(x,w,h,b,p,0);else if(face==='right')side(x,w,h,b,p,1);else if(face==='top')plain(x,w,h,b);else{x.fillStyle=b.base;x.fillRect(0,0,w,h);barcode(x,w*.08,h*.2,min(w*.3,h*1.4),h*.55);text(x,'BEST BEFORE THE NEXT LAP',w*.7,h*.55,h*.13,{font:'600 $px '+SANS,fill:b.ink,width:w*.44})}
     x.restore()
     // Board folds pale along its edges, and gets a little scuffed.
     x.strokeStyle='#ffffff40';x.lineWidth=5;x.strokeRect(0,0,w,h)
     for(let i=0;i<60;i++){const e=rand()*4|0,t=rand(),q=rand()**3*14;x.fillStyle='rgba(255,250,240,'+(.05+rand()*.22)+')';const l=4+rand()*26;e<2?x.fillRect(t*w,e?h-q:q,l,1+rand()*2):x.fillRect(e>2?w-q:q,t*h,1+rand()*2,l)}
   }else if(kind==='wrap')bands[id](x,w,h)
   else if(kind==='decal')decals[id](x,w,h,face)
   else badge[id](x,w/512)
   return c.toDataURL('image/png')
 })
}
const whole=v=>round(v)
