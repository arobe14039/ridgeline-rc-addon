import {trialCourse} from './trial-course.mjs'
import {buildYard,offYard} from '../ridgeline/app/yard.js'
trialCourse(4,buildYard(),(x,z)=>!offYard(x,z,1))
