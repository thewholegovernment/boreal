import * as T from 'three'
import {$,controls,field,message,mobile} from '../input'
import {enableSound,listen,quiet} from '../sound'
import {journal} from '../survival/save'
import {gameURL} from '../survival/expedition'
import {trail} from './trail'
import {fieldwork} from './work'
import {outfit} from './outfit'
import {Day} from '../survival/day'
import {environmentUI} from '../environmentUI'
import {createPlayer} from '../player'
import {lighting} from '../lighting'
import {air} from '../air'
import {weather} from '../weather'
import {smooth} from '../land'
import type {Quality} from '../world'
import {bank,east,path,stops,south,type Point} from './land'
import {Stream,tileSource,limit} from './stream'
import {landscape} from './view'
import {cairns} from './markers'
import {guide} from './guide'

const yaw=24*Math.PI/180,forwardX=Math.sin(yaw),forwardZ=Math.cos(yaw)
const {clamp,damp}=T.MathUtils
const {abs,max,min,hypot}=Math

export function survey(test:boolean,expedition=false){
  const day=new Day(),env=day.env
  const saves=expedition?journal(day):undefined
  if(saves&&!saves.resume()){
    location.replace(gameURL('title'));return
  }
  document.title=expedition?'Boreal · East Hollow':'Boreal · Terrain survey'
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
  const canvas=renderer.domElement,main=document.querySelector('main')!
  document.body.append(canvas)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const camera=new T.OrthographicCamera(),scene=new T.Scene()
  const player=createPlayer(scene,expedition),p=player.root.position
  const light=lighting(scene,player.root),sky=air(scene)
  const land=landscape(scene,limit),source=tileSource(),stream=new Stream(source.load,land.attach)
  const marks=saves?undefined:cairns(scene,stream)
  const work=saves?fieldwork(day,saves,player,stream):undefined
  const sites=saves?outfit(scene,day,stream.floor,player.body):undefined
  const floor=stream.floor
  const rain=weather(scene,{floor,bank,onBridge:()=>false})
  const station=new URLSearchParams(location.search).get('station')??''
  const start=saves?day.expedition:Object.hasOwn(stops,station)?stops[station]:stops['The Stair']
  // A full traverse from either end starts with a day's light ahead.
  if(!saves){env.seek(258);env.setHour(abs(start.x)>=east-2?8.25:14.1)}
  else player.root.rotation.y=day.expedition.yaw
  const refresh=saves?undefined:environmentUI(env)
  enableSound()
  const center=new T.Vector3(),target=new T.Vector3()
  const velocity=new T.Vector2(),origin=new T.Vector2()
  let goal=1,zoom=1,pitch=40,vista=0,elapsed=0,grade=0,follow=0,stalls=0
  let waiting=true,distance=0,quality:Quality,booting=true,edge=false,pausedFrame=false
  const menu=$('panel'),load=$('load'),caption=load.querySelector('p')!
  const input=controls(canvas,()=>guidebook.action(),f=>{goal=clamp(goal*f,.76,2.35)},reset)
  function reset(){goal=zoom=1;input.show()}
  function steer(direction:number){
    if(direction&&abs(p.z-path(p.x))>1.1){message('Step onto the trail to follow it');return}
    if(direction*velocity.x<0)velocity.set(0,0)
    follow=direction
    if(!follow&&expedition)velocity.set(0,0)
  }
  const trip=work&&saves?trail(p,day,saves,work,steer,()=>input.show()):undefined
  const guidebook=trip??guide(p,marks!,jump,steer,()=>input.show())
  function resize(){
    pausedFrame=false
    renderer.setPixelRatio(min(devicePixelRatio*Number(field('scale').value),{high:2,balanced:1.35,low:1}[quality]))
    renderer.setSize(innerWidth,innerHeight)
  }
  function preset(q:Quality){
    quality=q;field('quality').value=q
    field('scale').value=String({high:1,balanced:.9,low:.65}[q])
    light.shadows(q);resize()
  }
  preset(mobile?'balanced':'high')
  window.onresize=resize
  field('quality').onchange=()=>preset(field('quality').value as Quality)
  field('scale').oninput=resize
  field('stats').onchange=()=>{$('fps').hidden=!field('stats').checked}
  $('resetCam').onclick=reset
  $('photo').onclick=()=>{
    input.show();draw()
    canvas.toBlob(blob=>{
      if(!blob)return
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob);a.download='Boreal-survey.png';a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    })
  }
  function jump(point:Point){
    const {x,z}=point
    $('message').style.opacity='0'
    $('message').textContent=''
    p.set(x,0,z)
    stream.focus(x,z)
    velocity.set(0,0);grade=distance=follow=0
    waiting=booting=true;edge=false
    reset();quiet();main.hidden=true;load.hidden=false
  }
  function ready(){
    if(stream.error){caption.textContent='Terrain unavailable. Reload to try again.';return false}
    if(waiting&&!stream.full){
      caption.textContent=(expedition?'Opening the trail  ·  ':'Surveying the valley  ·  ')+stream.count+' / '+limit
      return false
    }
    if(waiting){
      waiting=false
      if(!stream.open(p.x,p.z)){
        // Off-trail viewpoints can fall on steep rock. Seek the nearest
        // open footing without changing the authored terrain.
        outer:for(let r=.25;r<=16;r+=.25)for(let a=0;a<6.28;a+=.19){
          const x=p.x+r*Math.cos(a),z=p.z+r*Math.sin(a)
          if(stream.open(x,z)){p.x=x;p.z=z;break outer}
        }
      }
      p.y=floor(p.x,p.z);player.update(0,0,0,floor)
      updateCamera(0)
      light.invalidate()
      load.hidden=true;main.hidden=false
    }
    return true
  }
  function move(dt:number){
    const v=input.direction().rotateAround(origin,-yaw)
    if(v.lengthSq())follow=0
    if(follow){
      const ahead=p.x+follow*.8
      v.set(follow*.8,path(ahead)-p.z).setLength(2.25)
    }
    const oldX=p.x,oldZ=p.z,oldY=p.y
    let running=false
    if(work){
      if(!day.body.canRun||p.y<0)v.clampLength(0,2.25)
      running=v.length()>2.5
      v.multiplyScalar(day.body.speedFactor*day.stores.slow)
      if(work.active){
        velocity.set(0,0);v.set(0,0);running=false
        work.steer(dt)
      }
    }
    velocity.lerp(v,1-Math.exp(-dt*(v.lengthSq()?11:16)))
    const speed=velocity.length()
    if(speed>.001){
      const u=velocity.x/speed,w=velocity.y/speed
      const rise=(floor(p.x+.45*u,p.z+.45*w)-p.y)/.45
      const scale=(p.y<0?.68:1)/(hypot(1,rise)*(1+.49*max(0,rise)))
      stream.move(p,velocity.x*dt*scale,velocity.y*dt*scale)
      if(follow&&(p.x*follow>=east-.2||abs(p.x-oldX)<dt*.03))follow=0
      const atEdge=abs(p.x)>east-.2||abs(p.z)>south-.2
      if(atEdge&&!edge)message(expedition?'Edge of the valley':'Edge of the survey')
      edge=atEdge
    }
    stream.focus(p.x,p.z)
    p.y=floor(p.x,p.z)
    const dx=p.x-oldX,dz=p.z-oldZ,dy=p.y-oldY,dist=hypot(dx,dz)
    grade=damp(grade,dist>.0001?dy/dist:0,6,dt)
    distance+=hypot(dist,dy)
    if(work){
      day.expedition.walked+=hypot(dist,dy)
      work.tick(dt,dx/(dt||1),dz/(dt||1),running)
    }else player.update(dt,dx/(dt||1),dz/(dt||1),floor)
    day.wading=max(0,-p.y)
    listen(day,p.x,p.z,dist,bank(p.x,p.z))
  }
  function updateCamera(dt:number){
    // A crest reveals the valley floor. Pull gently back as the view opens.
    // Looking up from the foot, lift the eye above the intervening lip.
    let rise=0,drop=0
    for(let d=1;d<=40;d+=.8){
      rise=max(rise,(floor(p.x+forwardX*d,p.z+forwardZ*d)-p.y)/d)
      if(d<24)drop=max(drop,p.y-floor(p.x-forwardX*d,p.z-forwardZ*d),
        p.y-floor(p.x-d,p.z),p.y-floor(p.x,p.z+d))
    }
    const clearance=clamp(Math.atan(rise)*180/Math.PI+6,40,76)
    const open=smooth(7,24,drop)
    pitch=dt?damp(pitch,clearance,clearance>pitch?15:4,dt):clearance
    vista=dt?damp(vista,open,2.3,dt):open
    zoom=damp(zoom,goal,9,dt)
    target.set(velocity.x*.26,1.2+vista*.56,velocity.y*.26).add(p)
    center.lerp(target,dt?1-Math.exp(-dt*9):1)
  }
  function step(dt:number){
    if(!stream.ready(p.x,p.z)){stalls++;return}
    if(menu.hidden&&!booting&&!trip?.paused&&!document.hidden){
      // Faster travel replays whole steps. It never shortens the walk,
      // skips a camp or advances the clock past missing terrain.
      const repeats=follow&&trip&&!trip.reading?trip.speed:1
      for(let i=0;i<repeats;i++){
        elapsed+=dt
        if(!trip)env.advance(dt)
        if(trip?.reading&&work){
          // A stop to consult the pack costs ordinary time, even when
          // the last trail segment used fast playback. No input or steps.
          work.tick(dt,0,0,false)
          listen(day,p.x,p.z,0,bank(p.x,p.z))
        }else move(dt)
        updateCamera(dt)
        if(repeats>1){
          if(!follow||day.body.cause||!stream.ready(p.x,p.z))break
        }
      }
    }
    if(booting&&work){work.sync();day.sampleAir()}
    marks?.update(p);guidebook.update(p.y,grade,follow);refresh?.()
    if(booting||!menu.hidden||trip?.paused||document.hidden)quiet()
    booting=false
  }
  function draw(){
    const aspect=innerWidth/innerHeight
    const h=min(15,30/aspect,clamp(15.55*Math.sqrt(1.65/aspect),12,23)*(.5+.145*vista)/zoom)
    camera.position.setFromSphericalCoords(50,(90-pitch)*Math.PI/180,yaw).add(center)
    Object.assign(camera,{left:-h*aspect,right:h*aspect,top:h,bottom:-h,far:125})
    camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld()
    light.update(elapsed,env,center)
    // Aerial separation between near rock and the forest below it.
    const haze=scene.fog as T.Fog
    haze.far-=min(8*vista,max(0,haze.far-69))
    sites?.(p,elapsed)
    land.render(elapsed,p,camera,day.air,quality)
    sky(elapsed,center,env)
    rain(elapsed,day.air,player.root,camera,center,quality)
    renderer.render(scene,camera)
  }
  function stats(){
    const {calls,triangles}=renderer.info.render
    return {x:p.x,y:p.y,z:p.z,pitch,grade,follow,distance,calls,triangles,mode:source.mode,stalls,
      ...renderer.info.memory,active:stream.count,built:stream.built,evicted:stream.evicted,maxUpload:stream.maxUpload}
  }
  window.addEventListener('blur',()=>{follow=0;quiet()})
  jump(start)
  let previous=performance.now(),stamp=previous,frames=0
  function frame(t:number){
    const dt=clamp((t-previous)/1000,0,.1);previous=t
    // Only the pause journal and death screen can reuse a frozen frame.
    if(ready()&&(!trip?.paused||!pausedFrame)){
      step(dt);draw()
      pausedFrame=!!trip?.paused
      frames++
      if(t-stamp>=900){
        const s=stats()
        $('fps').textContent=Math.round(frames*1000/(t-stamp))+' fps · '+s.calls+' draws · '+s.mode+'\n'+
          s.active+' tiles · '+s.evicted+' released · '+s.stalls+' waits\n'+
          Math.round(p.x)+', '+Math.round(p.z)+' · '+Math.round(distance)+' m walked'
        stamp=t;frames=0
      }
    }
    if(!test||waiting)requestAnimationFrame(frame)
  }
  if(test)Object.assign(window,{survey:{jump,ready,step,draw,stats,stream,env,marks,renderer,stops,day,saves,work,trip}})
  requestAnimationFrame(frame)
}
