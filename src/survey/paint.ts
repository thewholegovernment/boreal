import * as T from 'three'
import type {Environment} from '../environment'
import {bristles} from '../terrain'
import {rng} from '../land'

// The pigment, bedding and broken snow line are sampled in world space.
// Signed trail distance keeps a narrow track sharp on a half-metre grid.
export function earthPaint(texture:T.Texture){
  const grain={value:texture},brush={value:bristles(rng(2026))},weather={value:new T.Vector4()},season={value:new T.Vector4()}
  const material=new T.MeshLambertMaterial()
  material.customProgramCacheKey=()=>'survey-soil'
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{bristle:brush,stones:grain,terrainWeather:weather,terrainSeason:season})
    const vary='varying vec3 land; varying vec4 habitat; varying vec3 face;\n'
    s.vertexShader=vary+'attribute vec4 cover;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      land=position;
      face=normal;
      habitat=cover;
    `)
    s.fragmentShader=vary+`
      uniform sampler2D stones,bristle;
      uniform vec4 terrainWeather,terrainSeason;
    `+s.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=land.xz;
      vec4 matting=texture2D(stones,p*.047);
      vec4 dab=texture2D(stones,(p+land.y*vec2(.24,.39))*.26);
      float grit=texture2D(bristle,(p+land.y*vec2(.36,.27))*.125).g-.5;
      float fleck=.88*(matting.g-.5)+.56*(dab.b-.5)+.33*grit;
      float shade=habitat.y;
      float trail=1.-smoothstep(.32,1.09,abs(habitat.x)+fleck*1.54);
      float grass=smoothstep(.10,.88,dab.r+fleck);
      float high=smoothstep(50.,97.,land.y);
      float winter=terrainSeason.z;
      vec3 soil=mix(vec3(.19,.174,.055),vec3(.25,.31,.062),grass);
      soil=mix(soil,vec3(.25,.193,.095),.67*high);
      soil=mix(soil,vec3(.139,.192,.064),habitat.w);
      soil=mix(soil,vec3(.134,.094,.064),habitat.z*.92);
      soil*=mix(vec3(1.),vec3(.89,1.24,1.13),terrainSeason.x);
      soil*=mix(vec3(1.),vec3(1.32,.74,.56),terrainSeason.y);
      soil*=mix(vec3(1.),vec3(.94,.7,.63),winter);
      soil=mix(soil,vec3(.105,.074,.032),smoothstep(.04,.95,shade+.36*fleck));
      soil=mix(soil,vec3(.46,.285,.131),trail*.87);
      soil=mix(soil,vec3(.26,.188,.112),1.-smoothstep(.02,.43,land.y+fleck*.38));
      // Stone is revealed by slope. Trace oblique seams on the cliff,
      // weather the foot dark, and pick out the upper lip in pale granite.
      float up=normalize(face).y;
      float bare=smoothstep(.05,.32,1.-up+fleck*.47+high*.12)*(1.-.85*trail);
      float seam=land.y+dot(p,vec2(.115,.063))+.41*matting.r+.13*dab.g;
      vec4 bed=texture2D(stones,vec2((p.x-.39*p.y)*.079,seam*.51));
      float joint=smoothstep(.57,.73,bed.g+.24*fleck);
      vec3 rock=mix(vec3(.13,.119,.112),vec3(.34,.325,.292),bed.r);
      rock*=.77+.42*bed.b-.37*joint;
      rock=mix(rock,vec3(.155,.174,.044),.61*smoothstep(.46,.82,matting.b+fleck)*up);
      vec3 soilColor=mix(soil,rock,bare);
      soilColor*=max(.42,1.+fleck+.52*grit);
      soilColor*=mix(vec3(1.),vec3(.48,.55,.61),terrainWeather.y);
      float cold=terrainWeather.x+shade*.12-.13*trail-.34*fleck;
      float snow=smoothstep(.02,.16,terrainWeather.x)*smoothstep(.07,.57,cold)
        *smoothstep(.31,.83,up+.17*terrainWeather.x+.36*fleck);
      vec3 drift=vec3(.72,.82,.92)*(.95+.24*fleck-.23*trail);
      // Slope tint survives overcast lighting, including winter.
      diffuseColor.rgb=mix(soilColor,drift,snow)*(1.-.58*shade)*
        (.58+.42*up+.29*face.x+.13*face.z);
    `)
  }
  function update(e:Environment){
    weather.value.set(e.snow,e.wetness,e.ice,e.daylight)
    season.value.set(e.spring,e.autumn,e.winter,e.leafFall)
  }
  return {material,update}
}
