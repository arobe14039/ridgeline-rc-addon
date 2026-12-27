import {trialCourse} from './trial-course.mjs'
import {surface,paperHeight,offTable} from '../ridgeline/app/tabletop.js'
trialCourse(1,surface(paperHeight),(x,z)=>!offTable(x,z,1))
