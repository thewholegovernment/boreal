import * as T from 'three'
import type {Environment} from '../environment'
import {ruts,rainPaint} from '../changing/ruts'
import {bristles} from '../terrain'
import {rng} from '../land'

// The pigment, bedding and broken snow line are sampled in world space.
// Signed trail distance keeps a narrow track sharp on a half-metre grid.
export function earthPaint(texture:T.Texture){
  const rain=ruts()
  const grain={value:texture},brush={value:bristles(rng(2026))},weather={value:new T.Vector4()},season={value:new T.Vector4()}
  const material=new T.MeshLambertMaterial()
  material.customProgramCacheKey=()=>'survey-soil'
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,rain.uniforms,{bristle:brush,stones:grain,terrainWeather:weather,terrainSeason:season})
    const vary='varying vec3 land; varying vec4 habitat; varying vec3 face; varying float bend;\n'
    s.vertexShader=vary+'attribute vec4 cover; attribute float relief;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      land=position;
      face=normal;
      bend=relief;
      habitat=cover;
    `)
    s.fragmentShader=vary+`
      ${rainPaint}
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
      // Split the two signed habitat channels into four pigments.
      // The pale meadow follows windrows, birch duff runs moss green.
      float swath=smoothstep(.23,.78,matting.b+.37*fleck+.19*grit);
      soil=mix(soil,mix(vec3(.272,.282,.075),vec3(.422,.356,.119),swath),max(0.,-habitat.z));
      soil=mix(soil,mix(vec3(.115,.196,.041),vec3(.29,.327,.067),grass),max(0.,-habitat.w));
      soil=mix(soil,vec3(.139,.192,.064),max(0.,habitat.w));
      soil=mix(soil,vec3(.134,.094,.064),max(0.,habitat.z)*.92);
      soil*=mix(vec3(1.),vec3(.89,1.24,1.13),terrainSeason.x);
      soil*=mix(vec3(1.),vec3(1.32,.74,.56),terrainSeason.y);
      soil*=mix(vec3(1.),vec3(.94,.7,.63),winter);
      soil=mix(soil,vec3(.105,.074,.032),smoothstep(.04,.95,shade+.36*fleck));
      soil=mix(soil,vec3(.46,.285,.131),trail*.87);
      soil=mix(soil,vec3(.26,.188,.112),1.-smoothstep(.02,.43,land.y+fleck*.38));
      // The walking limit is about 35 degrees (up = .817). Keep a
      // walkable slope grassy and let the rock break out just as it steepens.
      vec3 slope=normalize(face);
      float up=slope.y;
      float wall=1.-smoothstep(.76,.88,up+.16*fleck);
      float bare=max(wall,.52*smoothstep(.065,.24,1.-up+fleck*.48+high*.045))*(1.-.96*trail);
      float crest=smoothstep(.09,.88,bend);
      float foot=smoothstep(.12,.91,-bend)*(1.-.61*trail);
      // Bed joints drift across the face in metres. Sample along the rock
      // instead of projecting the grain down the cliff from above.
      float across=p.x-.54*p.y;
      float seam=land.y+dot(p,vec2(.13,.049))+.25*matting.r+.07*dab.g;
      vec4 bed=texture2D(stones,vec2(across*.061,seam*.24));
      float split=fract(.67*seam+.51*bed.r+.07*bed.b+.21*matting.g);
      float joint=(1.-smoothstep(.015,.17,split))*smoothstep(.36,.69,bed.g);
      float brow=smoothstep(.89,1.,split)*smoothstep(.32,.74,bed.r);
      vec3 rock=mix(vec3(.078,.085,.094),vec3(.31,.289,.255),smoothstep(.14,.83,bed.r));
      float plane=smoothstep(.42,.58,bed.g+.16*(matting.r-.5));
      rock*=.61+.48*bed.b+.25*plane-.48*joint+.21*brow;
      float moss=smoothstep(.52,.71,matting.b+fleck+.13*crest)*smoothstep(.43,.89,up);
      rock=mix(rock,vec3(.13,.156,.043),.78*moss);
      vec3 soilColor=mix(soil,rock,bare);
      // Dry turf on exposed shoulders, damp earth at the root of a bank.
      soilColor=mix(soilColor,vec3(.45,.346,.13),crest*(1.-wall)*(.24+.19*grass));
      soilColor=mix(soilColor,vec3(.106,.073,.048),.63*foot*(1.-wall)*(1.-trail));
      soilColor*=max(.42,1.+fleck+.52*grit);
      soilColor*=mix(vec3(1.),vec3(.48,.55,.61),terrainWeather.y);
      float cold=terrainWeather.x+shade*.12-.13*trail-.34*fleck;
      float snow=smoothstep(.02,.16,terrainWeather.x)*smoothstep(.07,.57,cold)
        *smoothstep(.56,.915,up+.08*terrainWeather.x+.3*fleck-.16*wall);
      vec3 drift=vec3(.72,.82,.92)*(.95+.24*fleck-.23*trail);
      // Keep the silhouette of the rim and the cool hollow below it in
      // diffuse light, even after fresh snow has covered the verge.
      float cap=crest*smoothstep(.66,.92,up+.2*fleck);
      float edge=crest*smoothstep(.42,.71,up)*(1.-cap);
      vec3 reliefLight=mix(vec3(1.),vec3(.47,.53,.61),foot);
      reliefLight*=1.+cap*(.32-.17*snow)-wall*(.14+.1*crest)-edge*.32;
      soilColor=rainPaint(soilColor,p,up,grit,trail,shade,snow);
      diffuseColor.rgb=mix(soilColor,drift,snow)*(1.-.58*shade)*reliefLight*
        (.56+.44*up+.32*slope.x+.08*slope.z);
    `)
  }
  function update(e:Environment){
    rain.update(e)
    weather.value.set(e.snow,e.wetness,e.ice,e.daylight)
    season.value.set(e.spring,e.autumn,e.winter,e.leafFall)
  }
  return {material,update}
}
