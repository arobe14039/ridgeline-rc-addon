// Courses that exist only in race mode, by course number. Each comes from a
// file of its own that exports the same names: see grandprix.js. No renderer or
// DOM imports.
import * as kitchen from './grandprix.js'
import * as garden from './gardenprix.js'
export const raceCourses=[]
for(const course of [kitchen,garden])raceCourses[course.COURSE]=course
export const raceCourse=index=>raceCourses[index]
