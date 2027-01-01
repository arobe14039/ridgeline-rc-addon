import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
// A file that is gone is asked for three times, with pauses, and holds up the loading
// screen each time: Red Rock Canyon Run waited for three tree pictures of earlier.
test('every file that a course waits for exists',()=>{
 const app=new URL('../ridgeline/app/',import.meta.url),page=readFileSync(new URL('index.html',app),'utf8').split('\n')
 const lines=['photos','parcels','courseFiles'].map(name=>page.find(line=>line.trim().startsWith(`const ${name}=`)))
 const {parcels,courseFiles}=new Function(lines.join('\n')+';return {parcels,courseFiles}')()
 assert.deepEqual(Object.keys(courseFiles),['1','3'])
 Object.entries(courseFiles).forEach(([course,files])=>assert.deepEqual([...files,...parcels[course]].filter(file=>!existsSync(new URL(file,app))),[],`course ${course}`))
})
