// The painted surfaces of the Unreal Kitchen's room (ROOM_COLOR and ROOM_SLOPE in its scripts/kitchen/materials.py: clay floor, wall boards,
// varnished wood, tiles, cloth, cardboard), turned from HLSL into GLSL:  UNREAL=<its folder> node tools/kitchen-room/surface.mjs
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const from=process.env.UNREAL+'/scripts/kitchen'
const [color,slope,mural,boards,road,roadColor]=JSON.parse(execFileSync('python3',['-c','import sys,json;sys.path.insert(0,sys.argv[1]);from unittest.mock import MagicMock;sys.modules["unreal"]=MagicMock();import materials as M;print(json.dumps([M.ROOM_COLOR,M.ROOM_SLOPE,M.MURAL,M.BOARDS,M.ROAD,M.ROAD_COLOR]))',from],{encoding:'utf8',maxBuffer:1e8}).split('\n').filter(Boolean).at(-1))
const glsl=t=>t.replace(/\/\/[^\n]*/g,'').replace(/Texture2DSampleGrad\(Noise,NoiseSampler,/g,'textureGrad(noise,').replace(/\bfloat([234])\b/g,'vec$1').replace(/\blerp\b/g,'mix').replace(/\bfrac\b/g,'fract').replace(/\batan2\b/g,'atan').replace(/\bsaturate\(/g,'SATU(')
 .replace(/(vec([23]) \w+)=0([;,])/g,(_,a,n,e)=>`${a}=vec${n}(0)${e}`).replace(/float j=i,/g,'float j=float(i),').replace(/\(int\)floor\(([^()]*)\)/g,'int(floor($1))').replace(/#(undef|define) (KN|KLINE|KTURN|KFLECK)\b[^\n]*\n/g,'').replace(/\n\s*\n/g,'\n')
const head=`#define SATU(v) clamp(v,0.,1.)
#define KT(u,ux,uy) textureGrad(noise,u,ux,uy).r
// On Low (rich is 0) the patterns stay and the fine grain goes: no look at the noise.
#define KN(u,ux,uy) (rich>.5?KT(u,ux,uy):.5)
#define KTURN(v) vec2((v).x*.4943+(v).y*.3589,(v).y*.4943-(v).x*.3589)
#define KFLECK(u) KN(KTURN(u)+.21,KTURN(fx),KTURN(fy))
#define KLINE(g,gx,gy,l) {vec2 b0=vec2(.011,.0017),b1=vec2(.05,.004);float bend=KT((g)*b0,(gx)*b0,(gy)*b0)*7.+KN((g)*b1,(gx)*b1,(gy)*b1)*1.2,r0=fract((g).x*.16+bend);l=smoothstep(0.,.6,r0)*smoothstep(1.,.82,r0);}
const float Drift=1.,Depth=500.;
`
const args='vec3 P,vec3 N,vec3 Px,vec3 Py,vec3 Nx,vec3 Ny,vec3 Tint,float Kind'
const text=`uniform float rich;\n${head}vec4 roomColor(${args}){\n${glsl(color)}\n}\nvec3 roomSlope(${args}){\n${glsl(slope)}\n}\n#undef KN\n`
const out=new URL('../../ridgeline/app/roomsurface.js',import.meta.url)
fs.writeFileSync(out,`// The painted surfaces of the Kitchen's room. Made by tools/kitchen-room/surface.mjs from the Unreal version, do not edit.\nexport default ${JSON.stringify(text).replaceAll('\\n','\\n\\\n')}\n`)
fs.appendFileSync(out,`// The painted boards on the backs of The Big Dipper's cabinets.\nexport const mural=${JSON.stringify(`#define SATU(v) clamp(v,0.,1.)\nvec3 mural(vec3 Tint,vec3 N,vec3 p,float wpx){\nvec3 c=Tint;${glsl(mural)}\nreturn c;}\n`).replaceAll('\\n','\\n\\\n')}\n`)
// For materials of the web game (surface.js): boards seen from a car's height and the stones of the road. xy slope, z brighter or darker, w duller or paint gone.
const near=t=>glsl(t).replace(/\bnoise,/g,'grainNoise,').replace(/vec2\(j,j\)/g,'vec2(float(j))').replace(/vec2\(a,b\)/g,'vec2(float(a),float(b))').replace(/\bhalf_\b/g,'halfway').replace(/\bsmooth\b/g,'smoothed')
const put=(name,note,t)=>fs.appendFileSync(out,`// ${note}\nexport const ${name}=${JSON.stringify(t).replaceAll('\\n','\\n\\\n')}\n`)
put('boards','Boards seen from a car\'s height: round edges, plugs, rings of glasses, cuts.',`#define SATU(v) clamp(v,0.,1.)\nvec4 boards(vec3 P,vec3 Px,vec3 Py,vec3 N,float Width,float Long,float Wear){\n${near(boards)}\n}\n`)
put('road','The road of the dinner table: small stones, worn paint, hairline cracks.',`#define SATU(v) clamp(v,0.,1.)\nvec4 road(vec3 P,vec3 Px,vec3 Py,vec3 N,vec2 UV){\n${near(road)}\n}\nvec3 roadColor(vec3 Base,vec4 Road){\n${glsl(roadColor)}\n}\n`)
console.log(text.length,'characters')
