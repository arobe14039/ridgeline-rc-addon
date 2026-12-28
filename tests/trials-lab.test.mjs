import {trialCourse} from './trial-course.mjs'
import {labHeight,offLab} from '../ridgeline/app/lab.js'
trialCourse(3,labHeight,(x,z)=>!offLab(x,z,1))
