// Every game file can be read by the browser. A name declared twice stops the whole page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

const app=new URL('../ridgeline/app/',import.meta.url)
test('every module parses',async()=>{
 const files=readdirSync(app).filter(f=>f.endsWith('.js')),dir=mkdtempSync(join(tmpdir(),'syntax-')),bad=[]
 try{
   assert.ok(files.length>50)
   const next=async()=>{for(let f;f=files.pop();){
     // The browser reads them as modules, whatever Node would guess.
     const copy=join(dir,f.replace(/\.js$/,'.mjs'));writeFileSync(copy,readFileSync(new URL(f,app)))
     await promisify(execFile)(process.execPath,['--check',copy]).catch(e=>bad.push(f+': '+e.stderr.split('\n').slice(0,5).join('\n')))
   }}
   await Promise.all([next(),next(),next(),next()])
 }finally{rmSync(dir,{recursive:true,force:true})}
 assert.deepEqual(bad,[])
})
