// Photo mode: the look on a saved picture, and where the lens may go.
import test from 'node:test'
import assert from 'node:assert/strict'
import {styles,develop,createLens} from '../ridgeline/app/photo.js'

test('a look changes the picture as it says',()=>{
 const pixel=[200,100,50,255],one=style=>[...develop(Uint8ClampedArray.from(pixel),1,1,style,()=>.5)]
 assert.deepEqual(one(styles[0]),pixel,'Natural leaves it alone')
 const gray=one({...styles.at(-1),corners:0});assert.ok(gray[0]===gray[1]&&gray[1]===gray[2],'black and white has no color')
 const wide=develop(new Uint8ClampedArray(9*9*4).fill(200),9,9,{...styles[1],color:1,contrast:1,tint:[1,1,1]})
 assert.equal(wide[4*40],200,'the middle stays');assert.ok(wide[0]<140,'the corner is darker')
})
test('the lens keeps its limits and stays outside solid things',()=>{
 const lens=createLens({solid:x=>x>2,body:x=>Math.abs(x)<1}),p={x:0,y:0,z:0}
 lens.start({x:5,y:2,z:0},p,55)
 const spot=lens.at(p);assert.ok(spot.x<=2&&spot.x>1,'in front of the wall, not at '+spot.x)
 lens.dolly(.01);assert.ok(lens.at(p).x>=1,'never inside the vehicle')
 lens.move(99,99);const {x,y,z}=lens.state;assert.ok(Math.hypot(x,y,z)<9.01)
 lens.zoom(-99);assert.equal(lens.state.fov,10);lens.dolly(99);assert.equal(lens.state.far,30)
})
