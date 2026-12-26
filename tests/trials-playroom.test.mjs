import {trialCourse} from './trial-course.mjs'
import {playHeight,offRoom} from '../ridgeline/app/playroom.js'
trialCourse(2,playHeight,(x,z)=>!offRoom(x,z,1))
