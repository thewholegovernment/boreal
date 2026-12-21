import * as T from 'three'
import type {Environment} from './environment'
import {smooth} from './land'
import type {Quality} from './world'

// Linear-light stops. The horizon lingers in the sky after the last
// directional light is gone. Use one shadow map for both sun and moon.
const colors=(...hex:number[])=>hex.map(c=>new T.Color(c))
const vault=colors(0xcfe5ff,0xffdfd3,0xa093be,0x8197b1)
const bounce=colors(0xe6baa4,0xf0a072,0xa26f88,0x61616e)
const mist=colors(0x9ebec5,0xffbb80,0x665676,0x2a3543)
const disc=colors(0xffe2b0,0xff9e4d,0xff7b55,0xb5ceeb)
export function lighting(scene:T.Scene,player:T.Group){
  const sky=new T.HemisphereLight()
  const sun=new T.DirectionalLight()
  sun.castShadow=true
  const shadow=sun.shadow
  Object.assign(shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:102})
  shadow.mapSize.setScalar(2048)
  shadow.bias=-.00021
  scene.add(sky,sun,sun.target)
  const direction=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
  const axes=[right,up]
  const haze=new T.Fog(0xb5ced0,52,117)
  scene.fog=haze;scene.background=haze.color
  const cachedCenter=new T.Vector3(Infinity,Infinity,Infinity)
  const storm=new T.Color(0x90a2b5),winter=new T.Color(0xd3e5ff)
  const cold=new T.Color(0xa5c9f7),horizon=new T.Color(0xc6d6db)
  const glow={value:0}
  // Preserve fabric and skin values in deep shade without a silhouette halo.
  const fabrics=new Set<T.MeshLambertMaterial>()
  player.traverse(o=>{if(o instanceof T.Mesh && o.material.isMeshLambertMaterial)fabrics.add(o.material)})
  for(const mat of fabrics)mat.onBeforeCompile=s=>{
    s.uniforms.bounce=glow
    s.fragmentShader='uniform float bounce;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=bounce*diffuseColor.rgb*vec3(.83,.92,1.);
      #include <opaque_fragment>
    `)
  }
  function update(t:number,e:Environment,center:T.Vector3,active=scene){
    // Only one exterior renders at once. Share the sun, shadow map and
    // fabric shader across scene roots instead of rebinding the player.
    if(sun.parent!==active){
      active.add(sky,sun,sun.target)
      active.fog=haze;active.background=haze.color
      shadow.needsUpdate=true
    }
    const {sunX,sunY,sunZ,daylight,dusk,golden,moon}=e
    const twilight=1-smooth(-.15,.055,sunY),dark=1-smooth(-.32,-.095,sunY)
    const shade=(out:T.Color,p:T.Color[])=>out.copy(p[0]).lerp(p[1],golden).lerp(p[2],twilight).lerp(p[3],dark)
    shade(sky.color,vault);shade(sky.groundColor,bounce)
    shade(haze.color,mist);shade(sun.color,disc)
    const direct=smooth(-.072,.135,sunY)
    sky.intensity=.51+daylight*.97+.28*dusk*(1-dark)
    sun.intensity=direct*(1.93+.55*smooth(.01,.44,sunY))+.64*moon
    haze.near=52-5*dusk
    haze.far=117-6*dusk-3*golden+2*Math.sin(.068*t)
    const chill=Math.max(.34*e.autumn,e.winter),cloud=e.cloud
    const cover=cloud*(.75+.25*cloud)
    const dispersal=1-.87*cover
    sun.color.lerp(winter,.61*chill*(1-golden)).lerp(storm,.35*cover)
    sky.groundColor.lerp(cold,.47*e.snow)
    sky.color.lerp(storm,.45*cover).lerp(winter,.21*chill*daylight)
    sky.intensity=sky.intensity*(1+.18*cover+.1*e.snow)+2.2*e.flash
    sun.intensity*=dispersal
    // Diffuse skies lower contrast while fog shortens the view behind the subject.
    haze.color.lerp(horizon,daylight*(.25*chill+.63*e.fog))
    haze.color.lerp(storm,.53*cover*daylight)
    if(e.snowfall>0)haze.color.lerp(storm,.72*e.snowfall).multiplyScalar(1-.72*e.snowfall*dusk)
    haze.color.multiplyScalar(1+e.flash*.62)
    haze.near-=Math.sqrt(e.fog)*(12-3*dusk)
    const distance=Math.sqrt(e.fog)
    haze.far+=(distance+(Math.pow(e.fog,1.2)-distance)*e.snowfall)*(67-haze.far)
    glow.value=.03+.127*dusk+.05*cover
    // In thick cloud the directional light is diffuse and much weaker.
    // Reuse those faint shadows between refreshes on Balanced. Jumps,
    // time changes and rapid movement still invalidate them immediately.
    shadow.intensity=1-.43*smooth(.28,1,cover)
    shadow.autoUpdate=quality==='high'||(quality==='balanced'&&cloud<.8)
    if(quality==='balanced'&&!shadow.autoUpdate&&++age>=3)shadow.needsUpdate=true
    const night=sunY<-.08
    const changed=night!==lastNight || lastDay!==e.day || Math.abs(e.hour-lastHour)>.065
    if(shadow.autoUpdate||changed||center.distanceToSquared(cachedCenter)>(quality==='low'?16:2.25)||shadow.needsUpdate){
      cachedCenter.copy(center);shadow.needsUpdate=true;age=0
      lastNight=night;lastHour=e.hour;lastDay=e.day
      direction.set(night?-sunX:sunX,night?.26-.64*sunY:Math.max(.22,sunY),night?-sunZ:sunZ).setLength(46)
      right.crossVectors(sun.up,direction).normalize()
      up.crossVectors(direction,right).normalize()
      const step=42/shadow.mapSize.x
      sun.target.position.copy(center)
      for(const axis of axes){
        const dot=center.dot(axis)
        sun.target.position.addScaledVector(axis,Math.round(dot/step)*step-dot)
      }
      sun.position.copy(sun.target.position).add(direction)
    }
  }
  let age=0,quality:Quality='high'
  let lastDay=-1,lastHour=-1,lastNight=false
  function shadows(q:Quality){
    quality=q
    shadow.needsUpdate=true
    player.traverse(o=>{if(o instanceof T.Mesh && !o.material.transparent)o.castShadow=q!=='low'})
    shadow.mapSize.setScalar(q==='high'?2048:q==='balanced'?1024:512)
    shadow.map?.dispose()
    shadow.map=null
    shadow.normalBias=q==='high'?.035:.075
  }
  return {update,shadows,invalidate:()=>{shadow.needsUpdate=true}}
}
