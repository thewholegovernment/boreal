import * as T from 'three'
import type {Environment} from './environment'
import type {Quality} from './world'
import {ringAt,type Camp} from './survival/camp'
import {bank, floor, onBridge, rng, smooth} from './land'

const plane=new T.PlaneGeometry(1,1)
function batch(scene:T.Scene,material:T.ShaderMaterial,order:number){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',plane.attributes.position)
  g.setIndex(plane.index)
  const mesh=new T.Mesh(g,material)
  mesh.frustumCulled=false
  mesh.renderOrder=order
  mesh.visible=false
  scene.add(mesh)
  return mesh
}

// Frame the air in world space. The edges of the volume wrap out of sight.
// Integrating the horizontal drift separately prevents abrupt changes of
// wind from teleporting the whole field of rain or snow.
function precipitation(scene:T.Scene,flakes:boolean,remote:boolean,height:typeof floor){
  const capacity=flakes?12500:8100
  const rand=rng(flakes?81422:71803)
  const seeds=new T.InstancedBufferAttribute(Float32Array.from({length:capacity*4},rand),4)
  const u={
    fly:{value:new T.Vector3()},direction:{value:new T.Vector2()},ring:{value:new T.Vector4()},
    clock:{value:0}, origin:{value:new T.Vector3()}, drift:{value:new T.Vector2()},
    breeze:{value:new T.Vector2()}, daylight:{value:0}, moon:{value:0}, flash:{value:0},
    strength:{value:0}, storm:{value:0}, scale:{value:0}, subject:{value:new T.Vector3()}
  }
  const mesh=batch(scene,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:u,
    defines:{FLAKE:flakes?1:0,UPLAND:remote?1:0},
    vertexShader:/* glsl */`
      attribute vec4 seed;
      uniform vec3 origin,subject,fly;
      uniform vec2 direction;
      uniform vec4 ring;
      uniform vec2 drift,breeze;
      uniform float clock,daylight,moon,flash,strength,storm,scale;
      varying vec2 uvDrop;
      varying vec4 tint;
      void main(){
        vec3 box=vec3(56.,23.,56.);
        vec3 p=seed.xyz*box;
        float s=seed.w;
        float phase=seed.x*136.4;
        #if FLAKE
          float rate=1.1+s*.8;
          float speed=.84+seed.z*.4;
          vec2 flutter=vec2(cos(clock*1.3+phase),sin(clock*1.1+phase));
          p.xz+=.31*flutter;
        #else
          float rate=10.+s*6.;
          float speed=.91+seed.z*.18;
        #endif
        p.xz+=drift*speed;
        p.y-=clock*rate;
        vec3 delta=mod(p-origin+box*.5,box)-box*.5;
        p=delta+origin;
        vec3 edge=1.-smoothstep(vec3(20.,8.8,20.),box*.5,abs(delta));
        vec4 eye=viewMatrix*vec4(p,1.);
        vec2 fall=(viewMatrix*vec4(breeze.x*speed,-rate,breeze.y*speed,0.)).xy;
        vec2 along=length(fall)>.01?normalize(fall):vec2(0.,-1.);
        vec2 across=vec2(along.y,-along.x);
        // Shorten the streak when the wind blows along the line of sight.
        #if FLAKE
          float width=(.035+.062*s)*scale;
          float trail=.012+length(fall)*(.005+storm*.024);
          float alpha=(.46+.44*s)*(.89+.11*sin(clock*3.+phase));
        #else
          float width=(.022+.021*s)*scale;
          float trail=length(fall)*(.023+s*.026);
          float alpha=(.2+.23*s)*(.81+.19*sin(clock*4.+phase));
        #endif
        float clearance=smoothstep(.39,1.76,length(eye.xy-subject.xy));
        alpha*=mix(.40,1.,clearance)*edge.x*edge.y*edge.z;
        #if UPLAND
        float warm=(1.-smoothstep(.45,3.2,distance(p,vec3(13.,2.8,-12.3))))*(.94-.8*daylight);
        if(p.y<10.4+.5*(p.z+36.6) && abs(p.x-76.15)<2.85 && abs(p.z+38.525)<1.925)alpha=0.;
        if(p.y<4.2 && abs(p.x-11.)<2.1 && abs(p.z+14.)<1.6)alpha=0.;
        // Snow and rain run off the inn, store and the pond lean-to.
        if(abs(p.x-354.)<5.5 && abs(p.z-970.)<4.35 && p.y<7.)alpha=0.;
        if(abs(p.x-368.5)<5.2 && abs(p.z-977.)<3.98 && p.y<7.)alpha=0.;
        if(abs(p.x+608.2)<1.93 && abs(p.z+628.55)<1.5 && p.y<5.)alpha=0.;
        #else
        float fire=1.-smoothstep(.72,4.1,distance(p,vec3(3.,1.1,1.7)));
        float lamp=1.-smoothstep(.5,3.6,distance(p,vec3(-3.1,2.,-1.)));
        float warm=(fire+lamp)*(.98-.6*daylight);
        #endif
        // There is only one canvas fly. Keep precipitation in front of
        // the tent and clip flakes or drops below its sloping roof.
        vec3 local=p-fly;
        float front=dot(direction,local.xz);
        float side=dot(vec2(direction.y,-direction.x),local.xz);
        if(local.y<1.97+.44*front && abs(side)<1.34 && front> -1.08 && front<.19)alpha=0.;
        warm=max(warm,ring.w*(1.-smoothstep(.5,3.3,distance(p,ring.xyz)))*(.98-.6*daylight));
        vec3 bright=mix(vec3(.15,.23,.34)+moon*.055,vec3(.84,.93,1.),daylight);
        bright=mix(bright,vec3(1.15,.61,.21),warm)+flash*.92;
        tint=vec4(bright,alpha*strength);
        uvDrop=position.xy*2.;
        eye.xy+=across*width*position.x+along*(width+trail)*position.y;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:/* glsl */`
      varying vec2 uvDrop;
      varying vec4 tint;
      void main(){
        float alpha=1.-smoothstep(.14,1.,dot(uvDrop,uvDrop));
        #if !FLAKE
          alpha*=.73+.36*uvDrop.y;
        #endif
        gl_FragColor=vec4(tint.rgb,alpha*tint.a);
        #include <colorspace_fragment>
      }`
  }),8)
  mesh.geometry.setAttribute('seed',seeds)
  return (t:number,dt:number,e:Environment,player:T.Vector3,camera:T.OrthographicCamera,center:T.Vector3,q:Quality,fly?:Camp,fire?:Camp)=>{
    const amount=flakes?e.snowfall:e.rain
    mesh.visible=amount>.006
    if(!mesh.visible)return
    if(fly){
      u.fly.value.set(fly.x,height(fly.x,fly.z),fly.z)
      u.direction.value.set(Math.sin(fly.yaw),Math.cos(fly.yaw))
    }else u.fly.value.y=-200
    if(fire?.fire.intensity){
      const p=ringAt(fire)
      u.ring.value.set(p.x,height(p.x,p.z)+.71,p.z,fire.fire.intensity)
    }else u.ring.value.w=0
    const storm=smooth(.47,1,e.wind)*smooth(.35,.94,amount)
    const gust=(flakes?6.2+8*storm:10.3)*(1+.09*Math.sin(t*1.78)+.08*Math.sin(t*.69))
    u.breeze.value.set(e.windX*gust,e.windZ*gust)
    u.drift.value.addScaledVector(u.breeze.value,dt)
    u.origin.value.copy(center).lerp(camera.position,.13)
    u.subject.value.copy(player)
    u.subject.value.y+=1
    u.subject.value.applyMatrix4(camera.matrixWorldInverse)
    u.clock.value=t
    u.daylight.value=e.daylight
    u.moon.value=e.moon
    u.flash.value=e.flash
    u.storm.value=storm
    const quality=q==='high'?1:q==='balanced'?.7:.42
    const zoom=Math.min(1.65,Math.max(.84,(camera.top-camera.bottom)/15))
    u.scale.value=zoom*(1.36-.36*quality)
    u.strength.value=smooth(.005,.23,amount)*(1.21-.21*quality)
    mesh.geometry.instanceCount=Math.ceil(capacity*quality*(.08+.92*amount)*(flakes?.69+storm*.31:1))
  }
}

// Store only the most recent boot impressions. Each quad follows the local
// slope measured at the toe, heel and both sides of the sole.
function tracks(scene:T.Scene,{floor,bank,onBridge}:WeatherLand){
  const count=92
  const stamps=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const axes=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const u={wear:{value:0},depth:{value:0},sun:{value:0},mud:{value:0}}
  const mesh=batch(scene,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:u,
    vertexShader:/* glsl */`
      attribute vec4 stamp, axes;
      uniform float wear,depth;
      varying float strength;
      varying vec2 sole;
      void main(){
        sole=vec2(position.x,-position.y)*2.;
        vec2 d=sole*vec2(.117,.222);
        vec3 p=stamp.xyz;
        p.xz+=d.x*vec2(axes.y,-axes.x)+d.y*axes.xy;
        p.y+=dot(axes.zw,d);
        strength=depth*(1.-smoothstep(11.,54.,wear-stamp.w));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:/* glsl */`
      varying float strength;
      varying vec2 sole;
      uniform float sun,mud;
      void main(){
        vec2 toe=(sole-vec2(0.,.36))*vec2(1.19,1.89);
        vec2 heel=(sole+vec2(0.,.51))*vec2(1.39,2.93);
        float d=min(dot(toe,toe),dot(heel,heel));
        float hollow=1.-smoothstep(.34,1.12,d);
        float lip=smoothstep(.72,1.08,d)*(1.-smoothstep(1.08,1.53,d));
        vec3 cold=mix(vec3(.02,.037,.073),vec3(.093,.132,.19),sun);
        vec3 snow=mix(cold,vec3(.67,.79,.91)*(.21+.79*sun),lip);
        vec3 clay=mix(vec3(.012,.006,.003),vec3(.25,.154,.064)*sun,lip);
        gl_FragColor=vec4(mix(snow,clay,mud),
          strength*(.63*hollow+.28*lip));
        #include <colorspace_fragment>
      }`
  }),1)
  mesh.geometry.setAttribute('stamp',stamps)
  mesh.geometry.setAttribute('axes',axes)
  mesh.geometry.instanceCount=0
  const footprint=new T.Vector3(),previous=new T.Vector3()
  const planted=[false,false]
  let i=0,last=-100,previousMode=false
  return (dt:number,e:Environment,player:T.Group)=>{
    const mud=e.snow<.11
    u.mud.value=mud?1:0
    u.wear.value+=dt*(1+4*e.snowfall+2*e.wind*e.wind+(mud?1.2+e.rain*4:0))
    u.depth.value=mud?smooth(.12,.71,e.pools)*smooth(0,5,e.temperature)*.84:smooth(.11,.66,e.snow)
    u.sun.value=e.daylight
    const travel=player.position.distanceToSquared(previous)
    previous.copy(player.position)
    const reset=previousMode!==mud||travel>4
    previousMode=mud
    if(u.depth.value===0||reset){
      mesh.geometry.instanceCount=0
      i=0
      planted.fill(false)
    }else{
      const boots:T.Group[]=player.userData.boots
      const fx=Math.sin(player.rotation.y),fz=Math.cos(player.rotation.y)
      for(const [index,boot] of boots.entries()){
        boot.localToWorld(footprint.set(0,-.10,.06))
        const {x,y,z}=footprint
        const h=floor(x,z)
        const touching=Math.abs(y-h)<.024
        const step=touching&&!planted[index]&&travel>.000001&&travel<1
        planted[index]=touching
        if(!step||bank(x,z)<.12||onBridge(x,z))continue
        const along=(floor(x+fx*.16,z+fz*.16)-floor(x-fx*.16,z-fz*.16))/.32
        const cross=(floor(x+fz*.09,z-fx*.09)-floor(x-fz*.09,z+fx*.09))/.18
        last=u.wear.value
        stamps.setXYZW(i,x,h+.023,z,last)
        axes.setXYZW(i,fx,fz,cross,along)
        stamps.needsUpdate=axes.needsUpdate=true
        i=(i+1)%count
        if(mesh.geometry.instanceCount<count)mesh.geometry.instanceCount++
      }
    }
    mesh.visible=mesh.geometry.instanceCount>0 && u.wear.value-last<54
  }
}

// Breath and blowing powder use the same soft, wind-stretched brush.
// A breath leaves the head when exhaled and stays in the air behind a runner.
function vapour(scene:T.Scene,floor:typeof homeLand.floor,bankAt?:typeof homeLand.bank){
  const rand=rng(13278)
  const wisps=Array.from({length:54},()=>({x:rand()*40,z:rand()*40,speed:.63+.54*rand(),alt:rand()}))
  const puffs=Array.from({length:7},()=>({
    p:new T.Vector3(),v:new T.Vector3(),age:2
  }))
  const count=wisps.length+puffs.length
  const cloud=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const detail=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const u={wind:{value:new T.Vector2()},sun:{value:1}}
  const mesh=batch(scene,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:u,
    vertexShader:/* glsl */`
      attribute vec4 cloud, detail;
      uniform vec2 wind;
      varying vec2 local;
      varying vec2 haze;
      void main(){
        vec4 p=viewMatrix*vec4(cloud.xyz,1.);
        vec2 breeze=(viewMatrix*vec4(wind.x,0.,wind.y,0.)).xy;
        vec2 along=length(breeze)>.01?normalize(breeze):vec2(1.,0.);
        p.xy+=cloud.w*(along*position.x+vec2(-along.y,along.x)*position.y*detail.x);
        local=position.xy*2.;
        haze=detail.yz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:/* glsl */`
      uniform float sun;
      varying vec2 local;
      varying vec2 haze;
      void main(){
        vec2 q=local;
        q.y+=.105*sin(7.*q.x+haze.y)+.064*cos(13.*q.x+haze.y);
        float cover=max(0.,1.-dot(q,q));
        gl_FragColor=vec4(mix(vec3(.19,.26,.37),vec3(.84,.95,1.),sun),haze.x*cover*cover);
        #include <colorspace_fragment>
      }`
  }),6)
  mesh.geometry.setAttribute('cloud',cloud)
  mesh.geometry.setAttribute('detail',detail)
  const wrap=(x:number)=>x-Math.floor((x+20)/40)*40
  const drift=new T.Vector2()
  let breath=0
  return (t:number,dt:number,e:Environment,player:T.Group,center:T.Vector3,q:Quality)=>{
    let n=0
    const storm=smooth(.5,.95,e.wind)*smooth(.32,.91,e.snowfall)
    const cold=smooth(4,-9,e.temperature)
    u.wind.value.set(e.windX,e.windZ)
    u.sun.value=e.daylight
    const dawn=Math.abs(e.hour-e.sunrise)
    const bankMist=bankAt&&dawn<2?.34*smooth(2,.34,dawn)*smooth(23,0,bankAt(center.x,center.z))*(1-e.ice):0
    const groundFog=Math.max(bankMist,smooth(.15,.8,e.fog))*(1-e.wind)*(1-e.rain)
    if(storm>.01 || groundFog>.01){
      drift.addScaledVector(u.wind.value,dt*(1.9+7.6*storm))
      const limit=q==='high'?54:q==='balanced'?34:18
      for(let i=0;i<limit;i++){
        const w=wisps[i]
        const dx=wrap(w.x+drift.x*w.speed-center.x),dz=wrap(w.z+drift.y*w.speed-center.z)
        const distance=Math.hypot(dx,dz)
        if(distance>20)continue
        const x=center.x+dx,z=center.z+dz
        const a=(.28*storm+.47*groundFog)*smooth(20,12,distance)*smooth(1.3,4.2,distance)
        const height=.28+(.9+groundFog)*w.alt+.19*Math.sin(t*(.34+1.66*storm)+w.z)
        cloud.setXYZW(n,x,floor(x,z)+height,z,6+w.alt*7)
        const phase=t*(.29+1.71*storm)
        detail.setXYZW(n++,.13+.18*w.alt+.19*groundFog,a*(.84+.16*Math.sin(phase*1.5+w.x)),phase+w.z,0)
      }
    }
    if(cold>.01){
      const head:T.Group=player.userData.head
      for(let i=0;i<puffs.length;i++){
        const p=puffs[i]
        if(breath<=i*.061&&breath+dt>i*.061){
          head.localToWorld(p.p.set(0,.047,.2))
          head.getWorldDirection(p.v).multiplyScalar(.85+.35*rand())
          p.v.y=.22+.28*rand()
          p.age=0
        }
        p.age+=dt
        if(p.age>=1.26)continue
        p.p.addScaledVector(p.v,dt*(1-.46*p.age))
        const push=dt*2.4*p.age
        p.p.x+=push*e.windX
        p.p.z+=push*e.windZ
        const a=.29*cold*smooth(0,.15,p.age)*smooth(1.26,.26,p.age)
        cloud.setXYZW(n,p.p.x,p.p.y,p.p.z,.14+.57*p.age)
        detail.setXYZW(n++,.85,a,i+3*p.age,0)
      }
      breath=(breath+dt)%2.68
    }else{
      breath=0
      for(const p of puffs)p.age=2
    }
    mesh.visible=n>0
    mesh.geometry.instanceCount=n
    if(n>0)cloud.needsUpdate=detail.needsUpdate=true
  }
}

const homeLand={floor,bank,onBridge}
type WeatherLand=typeof homeLand
export function weather(scene:T.Scene,land=homeLand){
  const rain=precipitation(scene,false,land!==homeLand,land.floor)
  const snow=precipitation(scene,true,land!==homeLand,land.floor)
  const mist=vapour(scene,land.floor,land===homeLand?undefined:land.bank)
  const footprints=tracks(scene,land)
  let previous=0
  return (t:number,e:Environment,player:T.Group,camera:T.OrthographicCamera,center:T.Vector3,q:Quality,camps?:Camp[],fire?:Camp)=>{
    const dt=Math.max(0,Math.min(.24,t-previous))
    previous=t
    const fly=camps?.find(c=>c.cover&&c.region===(land===homeLand?'home':'crossing'))
    rain(t,dt,e,player.position,camera,center,q,fly,fire)
    snow(t,dt,e,player.position,camera,center,q,fly,fire)
    mist(t,dt,e,player,center,q)
    footprints(dt,e,player)
  }
}
