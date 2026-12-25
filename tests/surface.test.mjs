import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
import {grain} from '../ridgeline/app/surface.js'
import {sandstone} from '../ridgeline/app/weather.js'

// Pixels on the edge of a distance branch get undefined derivatives on a real
// GPU, which turned into invalid colors along a line. Software renderers hide it.
for(const [name,make] of [['grain',()=>grain(new T.MeshStandardMaterial())],['sandstone',()=>sandstone(null)]])
 test(name+' takes no derivatives inside its distance branch',()=>{
  const {vertexShader,fragmentShader}=T.ShaderLib.standard,shader={uniforms:{},vertexShader,fragmentShader}
  make().onBeforeCompile(shader)
  const code=shader.fragmentShader,branch=code.search(/if\([^\n]*vViewPosition\.z</)
  assert.ok(branch>0)
  let depth=0,end=code.indexOf('{',branch)
  do{depth+=code[end]==='{'?1:code[end]==='}'?-1:0;end++}while(depth)
  assert.doesNotMatch(code.slice(branch,end),/dFd[xy]|fwidth|texture2D|grainAt|\bgrain\(/)
 })
