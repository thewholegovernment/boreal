import * as T from 'three'
import type {Environment} from '../environment'
import {rng} from '../land'
import {rainRings} from '../water'

// Both soil shaders paint the same hollows in metres. The waterline
// retreats across the grain, leaving a wider fringe of exposed dark mud.
// Flat, trampled ground holds water longest, steep faces drain immediately.
let field:T.DataTexture|undefined
export function ruts(){
  if(!field){
    const random=rng(1498)
    const size=128,data=Uint8Array.from({length:size*size},()=>random()*256)
    field=new T.DataTexture(data,size,size,T.RedFormat)
    field.wrapS=field.wrapT=T.RepeatWrapping
    field.minFilter=field.magFilter=T.LinearFilter
    field.needsUpdate=true
  }
  const puddles={value:new T.Vector3()},rainfall={value:0},seconds={value:0}
  return {uniforms:{puddles,rainfall,seconds,basins:{value:field}},update(e:Environment){
    rainfall.value=e.rain;seconds.value=e.motionTime
    puddles.value.set(e.pools,e.golden,e.temperature)
  }}
}

export const rainPaint=/* glsl */`
  uniform float seconds,rainfall;
  ${rainRings}
  uniform vec3 puddles;
  uniform sampler2D basins;
  vec3 rainPaint(vec3 pigment, vec2 p, float up, float grit, float trail, float shelter, float pack){
    if(puddles.x<.005 || up<.977 || pack>.97) return pigment;
    float level=puddles.x;
    vec2 r=vec2(p.x-.42*p.y,p.y+.42*p.x);
    float bed=texture2D(basins,r*vec2(.006,.009)).r;
    float chips=texture2D(basins,p*.033).r;
    float cut=.69*bed+.31*chips+.34*grit+.145*trail-.26*(1.-level);
    float retained=smoothstep(.977,.998,up)*(1.-pack)*smoothstep(0.,.31,level);
    float dirt=retained*smoothstep(.52,.82,cut);
    float film=retained*smoothstep(.747,.812,cut);
    float edge=retained*smoothstep(.727,.752,cut)*(1.-smoothstep(.752,.798,cut));
    float sky=texture2D(basins,r*vec2(.009,.045)).r;
    vec3 tint=mix(vec3(.31,.47,.56),vec3(.88,.49,.21),puddles.y);
    float frost=1.-smoothstep(-3.,1.,puddles.z);
    vec3 reflection=mix(tint*(.39+.64*sky),vec3(.45,.55,.61),.67*frost);
    if(film>.01&&rainfall>.05&&frost<.5)reflection+=vec3(.68,.79,.87)*rainRings(p);
    vec3 mud=pigment*vec3(.56,.47,.39)+vec3(.025,.012,.007);
    return mix(mix(pigment,mud,.83*dirt),reflection*(1.-.62*shelter),
      film*(.41+.24*sky))+edge*vec3(.10,.088,.066);
  }
`
