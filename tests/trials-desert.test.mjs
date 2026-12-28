import {inBasin} from '../ridgeline/app/basin.js'
import {trialCourse} from './trial-course.mjs'
import {buildWorld} from '../ridgeline/app/world.js'
trialCourse(0,buildWorld().height,(x,z)=>Math.max(Math.abs(x),Math.abs(z))<100||inBasin(x,z))
