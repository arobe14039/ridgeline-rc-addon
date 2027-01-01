// The Big Dipper's lane is painted sky blue from the first drop to the finish, as in the Unreal version, and the worktop it
// runs round is paler maple. Lane, worktop, wall counters and dinner table share their wood, so they are told apart by
// place, in metres: numbers and rules are those of scripts/kitchen/materials.py in ridgeline-unreal (LANE and COAT).
// The Unreal game's .33, .50, .46, darker and bluer, since this one's light is brighter and warmer.
const SKY='vec3(.17,.31,.37)',WHERE='varying vec3 vLane,vLaneUp;\n'
const place=s=>s.replace('#include <project_vertex>',`#include <project_vertex>
 {vec4 lanePlace=vec4(transformed,1.);vec3 laneUp=objectNormal;
 #ifdef USE_INSTANCING
 lanePlace=instanceMatrix*lanePlace;laneUp=mat3(instanceMatrix)*laneUp;
 #endif
 vLane=(modelMatrix*lanePlace).xyz;vLaneUp=mat3(modelMatrix)*laneUp;}`)
// A wood that the lane, a worktop or the table is made of. mean: how bright its picture is, maple: how pale the worktop gets.
export function painted(m,{mean=.287,maple=1}={}){
 const before=Object.hasOwn(m,'onBeforeCompile')?m.onBeforeCompile:null,key=m.customProgramCacheKey()
 m.onBeforeCompile=(s,gl)=>{
   before?.call(m,s,gl)
   s.vertexShader=WHERE+place(s.vertexShader)
   s.fragmentShader=WHERE+'float laneCoat;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    // Before the grain of the wood, which has its own look at the color.
    {vec2 q=vLane.xz,d2=abs(q-vec2(50.,-8.03))-vec2(110.,106.97);float h=vLane.y,px=max(length(dFdx(q)),length(dFdy(q)))+.002,d=max(d2.x,d2.y);
    float room=step(-119.2,q.x)*step(q.x,219.2)*step(-174.2,q.y)*step(q.y,157.)*step(-20.,h),on=smoothstep(-px,px,d)*room*step(-.2,normalize(vLaneUp).y),rim=(1.-smoothstep(.24-px,.24+px,abs(d-.45)))*on;
    // The blue stops before the three wings of the wall counters, with the same cream line.
    vec3 past=vec3(-101.-q.x,-155.-q.y,q.x-211.),span=vec3(step(-12.73,q.y)*step(q.y,47.27),step(36.83,q.x)*step(q.x,72.83),step(-96.58,q.y)*step(q.y,-79.58));
    vec3 wing=span*smoothstep(-px,px,past),trim=span*(1.-smoothstep(.24-px,.24+px,abs(past+.45)));on*=1.-max(wing.x,max(wing.y,wing.z));rim=max(rim,on*max(trim.x,max(trim.y,trim.z)));
    vec3 base=diffuseColor.rgb;float ring=dot(base,vec3(.3,.6,.1))/${mean.toFixed(4)};
    diffuseColor.rgb=mix(mix(base,base*mix(vec3(1.),vec3(.98,1.16,1.75),${maple.toFixed(2)}),room*(1.-smoothstep(-px,px,d))),mix(${SKY},vec3(.72,.62,.43),rim)*(1.+clamp(ring-1.,-.8,.6)*.24),on);laneCoat=on;}
    #include <color_fragment>`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.42),laneCoat);')
 }
 m.customProgramCacheKey=()=>'lane'+mean+maple+key
 return m
}
// Plywood: painted sheets keep a fifth of their rings, and the bare ones of the lane are sky blue. `wood`: what the picture says there.
export const coated={vertex:s=>WHERE+place(s),top:WHERE,wood:`{vec3 wood=textureGrad(map,vMapUv,X,Y).rgb,tint=vColor.rgb; // the color of the sheet comes on top afterwards
   
    float hi=max(max(tint.r,tint.g),max(tint.b,.001)),lo=min(tint.r,min(tint.g,tint.b));
    float coat=clamp(max(smoothstep(.38,.52,lo/hi),max(1.-smoothstep(.23,.30,tint.g/max(tint.r,.001)),smoothstep(.85,1.,max(tint.g,tint.b)/max(tint.r,.001)))),0.,1.);
    float way=step(-9.,vLane.y)*step(.2,normalize(vLaneUp).y)*max(step(33.,vLane.x)*step(vLane.x,206.05)*step(133.5,vLane.z)*step(vLane.z,148.6),step(vLane.x,212.)*max(step(vLane.z,-139.)*step(74.,vLane.x),step(160.,vLane.x)*step(vLane.z,-20.)));
    float blue=tint.b/max(tint.r,.001),bare=smoothstep(.12,.15,blue)*(1.-smoothstep(.31,.36,blue));coat=mix(coat,1.-bare,way);bare*=way;
    vec3 mid=vec3(.845,.81,.735);float ring=dot(wood,vec3(.3,.6,.1))/.762-1.;
    diffuseColor.rgb*=mix(mix(wood,mid*(1.+ring*.2),coat),${SKY}*(1.+(dot(tint,vec3(.3,.6,.1))/.52-1.)*.5)*(1.+ring*.2)/max(tint,.02),bare);laneCoat=max(coat,bare);}`}
