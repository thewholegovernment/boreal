import {canopy,sightlines} from './canopy'
import {walker} from './high/walk'
import {radius} from './high/land'
import {enableSound,listen,quiet} from './sound'
import './style.css'
import type {Lab} from './animation/lab'
import {journal} from './survival/save'
import {floor as riverFloor} from './crossing/land'
import {Day} from './survival/day'
import {diagnostics} from './survival/diagnostics'
import {fieldKit} from './survival/field'
import {gameplay} from './survival/play'
import {Environment} from './environment'
import {environmentUI} from './environmentUI'
import {wildPlaces} from './wilderness'
import * as T from 'three'
import {world,type Quality} from './world'
import {navigation} from './travel'
import {floor,landmarks as original,smooth,trails} from './land'
import {controls,$,field,mobile,message} from './input'

const landmarks={...original,...wildPlaces}
const query=new URLSearchParams(location.search)
const test=query.has('test')
const legacy=query.has('legacy')||(test&&!query.has('survival'))
const yaw=24*Math.PI/180
const clamp=T.MathUtils.clamp
const scene=new T.Scene(),camera=new T.OrthographicCamera()
const main=document.querySelector('main')!
function boot(){
 if(!legacy)enableSound()
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement
 document.body.append(canvas)
 const w=world(scene,!legacy)
 const day=new Day(),s=day.body
 const play=legacy?undefined:gameplay(day,scene,w,reset)
 const nav=play?.nav??navigation(w.circles,w.stones,w.lodge.obstacles)
 const player=w.player.root.position,center=new T.Vector3(),velocity=new T.Vector2()
 const focus=new T.Vector3(),offset=new T.Vector3()
 const marks=new Map<string,{p:T.Vector3,zoom:number,pitch:number}>()
 const arriving=document.createElement('div')
 arriving.id='arriving';arriving.hidden=true;arriving.role='status'
 main.append(arriving)
 const walk=play?walker(main,day,play,player):undefined
 let fixedPitch=40,guard=0,vistaOpen=0
 let elapsed=0,zoom=1,goalZoom=1,quality:Quality=mobile?'balanced':'high'
 let count=0,reached=false,returned=false,debug:T.LineSegments|undefined
 const free=field('free')
 const state=()=>({x:player.x,z:player.z,count,reached,returned,zoom,dusk:environment.dusk})
 function nearest(){
   if(!legacy||count>=3||free.checked)return
   return w.wood.find(o=>o.visible&&o.position.distanceTo(player)<2.1)
 }
 function hud(){
   $('count').textContent=count+' / 3'
   $('wood').textContent=count===3?'Wood gathered':'Fallen wood'
   $('task').textContent=returned?'Home again  ✓':reached?'Return to the cabin':'Reach the lookout'
 }
 function take(){
   if(ui)return ui.action()
   const wood=nearest()
   if(!wood)return
   wood.visible=false;w.invalidate();count++;hud()
   message(count===3?'All three bundles collected':'Fallen wood  +1')
   $('collect').hidden=true
 }
 function reset(){
   walk?.cancel();vistaOpen=0;guard=0;zoom=goalZoom=1;free.checked=false;velocity.set(0,0)
   focus.copy(player);center.copy(target())
 }
 function jump(key:keyof typeof landmarks){
   const [x,z]=landmarks[key]
   if(play)play.relocate(false,{x,z},Math.atan2(.45,1))
   player.set(x,floor(x,z),z);zoom=1;reset()
   step(0)
 }
 const input=controls(canvas,take,f=>{goalZoom=clamp(goalZoom*f,.6,2.45)},reset)
 let pausedScene=false,lastPitch=-1
 function resize(){
   pausedScene=false
   renderer.setPixelRatio(Math.min(devicePixelRatio*Number(field('scale').value),{high:2,balanced:1.35,low:1}[quality]))
   renderer.setSize(innerWidth,innerHeight)
 }
 function preset(q:Quality){
   quality=q;field('quality').value=q
   field('scale').value=String({high:1,balanced:.9,low:.65}[q])
   w.shadows(q)
   resize()
 }
 preset(quality)
 window.onresize=resize
 field('quality').onchange=()=>preset(field('quality').value as Quality)
 field('scale').oninput=resize
 const evening=new Environment()
 evening.seek(273);evening.setWeather('clear');evening.setHour(evening.sunset-.12)
 const landscape=new T.Vector3()
 const environment=legacy?new Environment():day.env
 const saves=play?journal(day,play):undefined
 const inspect=play&&saves?diagnostics(day,play,saves):undefined
 const ui=play&&saves?fieldKit(day,play,saves,input.show):undefined
 if(!legacy){
   w.wood.forEach(o=>o.visible=false)
   for(const id of ['tasks','keys','light'])$(id).hidden=true
   $('tools').append($('light'));$('light').hidden=false
   $('help').querySelector('p')!.textContent='Stay warm and dry. Drink at a stream and take time to rest before nightfall.'
   $('keyboardHelp').textContent='Move with WASD or arrows. Hold Shift to run. Press E to work, B to make camp, I for the satchel and C for condition. H hides the interface.'
   $('reset').textContent='Legacy cabin walk'
 }
 const refresh=environmentUI(environment)
 Object.keys(landmarks).forEach(k=>$('place').append(new Option(k,k)))
 $('travel').onclick=()=>{jump(field('place').value as keyof typeof landmarks);input.show()}
 $('resetCam').onclick=()=>{reset();input.show()}
 $('store').onclick=()=>{
   marks.set(field('slot').value,{p:center.clone(),zoom:zoom/(1+.51*vistaFactor()),pitch:pitch()})
   message('View saved');input.show()
 }
 $('recall').onclick=()=>{
   const mark=marks.get(field('slot').value)
   input.show()
   if(!mark){message('Empty bookmark');return}
   free.checked=true;fixedPitch=mark.pitch;focus.copy(mark.p);center.copy(focus);goalZoom=zoom=mark.zoom
 }
 free.onchange=()=>{if(!free.checked)reset();else {fixedPitch=40;focus.copy(center)}input.show()}
 field('collisions').onchange=()=>{
   debug??=nav.debug(scene);debug.visible=field('collisions').checked
 }
 field('stats').onchange=()=>{$('fps').hidden=!field('stats').checked}
 $('reset').onclick=()=>{
   if(!legacy){location.search='?legacy';return}
   count=0;returned=reached=false;w.wood.forEach(o=>o.visible=true);w.invalidate()
   hud();jump('Cabin');input.show()
 }
 $('photo').onclick=()=>{
   input.show();draw()
   canvas.toBlob(blob=>{
     if(!blob)return message('PNG unavailable')
     const a=document.createElement('a')
     a.href=URL.createObjectURL(blob);a.download='Boreal.png';a.click()
     setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   })
 }
 function target(){
   if(play&&day.inside)return offset.copy(play.room.center).lerp(focus.copy(player).setY(1),Math.max(0,1-1/zoom))
   if(free.checked)return focus
   const quarry=play?.hunt.target
   if(quarry){
     const ground=day.away?riverFloor:floor
     return offset.set(quarry.x,ground(quarry.x,quarry.z)+1,quarry.z).lerp(player,.51)
   }
   if(day.away)return offset.set(velocity.x*.26,1.3,velocity.y*.26).add(player)
   const atCabin=smooth(8,0,Math.hypot(player.x,player.z-1))/Math.max(1,zoom)
   const vista=smooth(10,2,Math.hypot(player.x-14,player.z-27))
   return offset.set(velocity.x*.26-atCabin*.56,1.3+atCabin*1.51+vista*3,velocity.y*.26-atCabin*.65-vista*1.2).add(player)
 }
 function step(dt:number){
   if(!legacy&&(!$('panel').hidden||s.cause||ui?.paused)){ui?.update();return}
   if(day.away&&play&&!play.crossing().ready(false,!!play.active))return
   // Reading a map or choosing an item stops travel, including the
   // extra substeps of 3× walking. The world keeps its ordinary pace.
   const n=ui?.screen?1:walk?.pace??1
   for(let k=0;k<n;k++){
     advance(dt)
     if(ui?.screen||!walk?.active||s.cause)break
   }
 }
 function advance(dt:number){
   elapsed+=dt
   const managing=!!ui?.screen
   const v=input.direction().rotateAround(origin,-yaw)
   if(managing){
     v.set(0,0)
     velocity.set(0,0)
   }else if(!free.checked)walk?.steer(dt,v)
   if(!legacy&&!free.checked){
     if(!s.canRun||day.inside||day.stores.pack.log)v.clampLength(0,2.25)
     if(day.wading>.03)v.clampLength(0,1.55)
     if(day.stores.pack.log)v.multiplyScalar(.85)
     v.multiplyScalar(s.speedFactor*day.stores.slow)
   }
   const lastX=player.x,lastZ=player.z
   velocity.lerp(v,1-Math.exp(-dt*(v.lengthSq()?11:16)))
   if(free.checked){
     if(v.lengthSq()){
       focus.x=clamp(focus.x+v.x*dt*3,day.away?player.x-18:-101,day.away?player.x+18:101)
       focus.z=clamp(focus.z+v.y*dt*3,day.away?player.z-18:-101,day.away?player.z+18:101)
       focus.y=(day.away?riverFloor:floor)(focus.x,focus.z)+1.3
     }
   } else if(!managing){
     if(play)play.move(dt,velocity)
     else {
       const n=Math.ceil(dt*60)
       for(let i=0;i<n;i++)nav.move(player,velocity.x*dt/n,velocity.y*dt/n)
     }
     focus.copy(player)
     // Guard against a foreground rise when walking below the escarpment.
     let steep=0
     for(let d=1;!day.away&&d<26;d+=.6){
       const rise=floor(player.x+.407*d,player.z+.914*d)-player.y
       steep=Math.max(steep,rise/d)
     }
     let drop=0
     if(day.away&&radius(player.x,player.z)>100){
       for(let d=1;d<=32;d+=1.3){
         steep=Math.max(steep,(riverFloor(player.x+.407*d,player.z+.914*d)-player.y)/d)
         if(d<22)drop=Math.max(drop,player.y-riverFloor(player.x-.407*d,player.z-.914*d),player.y-riverFloor(player.x-d,player.z))
       }
     }
     vistaOpen=dt?T.MathUtils.damp(vistaOpen,smooth(7,23,drop),2.3,dt):smooth(7,23,drop)
     const required=clamp(Math.atan(steep)*180/Math.PI+(day.away?6:3),0,day.away?76:69)
     guard=dt?T.MathUtils.damp(guard,required,required>guard?10:3,dt):required
     if(legacy&&!reached&&Math.hypot(player.x-14,player.z-27)<2.65){
       reached=true;hud();message('Lookout reached · Return to the cabin')
     }else if(reached&&!returned&&Math.hypot(player.x,player.z-1)<4){
       returned=true;hud();message('Back at the cabin')
     }
   }
   const vx=(player.x-lastX)/(dt||1),vz=(player.z-lastZ)/(dt||1)
   if(play)listen(day,player.x,player.z,Math.hypot(vx,vz)*dt)
   if(play)play.advance(dt,vx,vz)
   else w.player.update(dt,vx,vz,floor)
   $('collect').hidden=!nearest()
   center.lerp(target(),1-Math.exp(-dt*(free.checked?14:9)))
   zoom=T.MathUtils.damp(zoom,goalZoom,9,dt)
   if(legacy)environment.advance(dt)
   else {
     saves?.tick(dt)
     ui?.update(dt)
   }
 }
 const origin=new T.Vector2()
 function vistaFactor(){return free.checked?0:day.away?vistaOpen*.67:smooth(11,2,Math.hypot(player.x-14,player.z-27))}
 function pitch(){
   const climb=smooth(18,31,center.x)*smooth(-4,7,center.z)
   return day.inside?40:free.checked?fixedPitch:day.away?Math.max(40,guard):Math.max(guard,40-6*vistaFactor()+15*climb)
 }
 function draw(){
   const aspect=innerWidth/innerHeight
   const vista=vistaFactor()
   const title=ui?.title
   const h=title?Math.max(5.7,7.3/aspect):day.inside&&play?Math.max(play.room.height,play.room.width/aspect)/zoom/2:Math.max(12,Math.min(23,15.55*Math.sqrt(1.65/aspect)))*(1+.51*vista)/zoom/2
   const shift=h*aspect*(aspect<1?.05:.39)
   // Frame the proposed site in the open part of the screen, retaining
   // the playing angle and scale. Normal follow has its own centre.
   const spot=play?.preview
   const side=aspect<1?0:Math.min(5.5,h*aspect*.35)
   const forward=aspect<1?.95+h*.69:.95
   const point=title?landscape.set(-3.65-shift*Math.cos(yaw),1.96,-3.56+shift*Math.sin(yaw)):
     spot?landscape.set(spot.x+forward*Math.sin(yaw)+side*Math.cos(yaw),player.y+.54,
       spot.z+forward*Math.cos(yaw)-side*Math.sin(yaw)):center
   camera.position.setFromSphericalCoords(50,(90-(title?40:pitch()))*Math.PI/180,yaw).add(point)
   Object.assign(camera,{left:-h*aspect,right:h*aspect,top:h,bottom:-h,far:119})
   camera.lookAt(point);camera.updateProjectionMatrix();camera.updateMatrixWorld()
   refresh();inspect?.()
   const waiting=!title&&day.away&&play&&!play.crossing().ready(false,!!play.active)
   if(waiting){
     const label=play?.crossing().outer?.stream.error?'Trail unavailable · Reload to try again':'High Water · Finding the trail…'
     if(arriving.textContent!==label)arriving.textContent=label
     arriving.hidden=false
     return
   }
   if(!arriving.hidden)arriving.hidden=true
   if(title){
     canopy.clearing.z=canopy.recovery.w=0
     play?.living.reset()
     w.player.root.visible=false
     w.render(elapsed,evening,camera,point,quality)
     renderer.render(scene,camera)
     w.player.root.visible=true
     return
   }
   play?.draw(elapsed,camera,center,quality)
   if(play)sightlines(elapsed,day,player,camera,play.living.trees,w.player.root.rotation.y,
     play.hunt.stalking,day.away?riverFloor:floor)
   else canopy.clearing.z=canopy.recovery.w=0
   if(!day.inside&&!day.away)w.render(elapsed,environment,camera,center,quality,legacy?undefined:day)
   renderer.render(day.away&&play?play.crossing().scene:day.inside&&play?play.room.scene:scene,camera)
 }
 let lab:Lab|undefined,opening=false
 async function openLab(){
   if(lab||opening)return
   opening=true
   try{
     const {Lab}=await import('./animation/lab')
     input.show()
     main.hidden=true
     canopy.clearing.z=canopy.recovery.w=0
     play?.living.reset()
     lab=new Lab({world:scene,renderer,player:w.player.root,
       render:(camera,center)=>w.render(elapsed,environment,camera,center,quality,legacy?undefined:day),
       leave(){
         lab=undefined;main.hidden=false;w.invalidate()
         input.show();last=performance.now()
       }})
   }finally{opening=false}
 }
 $('openLab').onclick=()=>void openLab().catch(err=>{
   main.hidden=false;w.player.root.visible=true;message('Animation library unavailable. Try reloading.');console.error(err)
 })
 jump('Cabin')
 if(ui){
   if(query.has('home')&&saves?.resume()){
     message('Back at the cabin · '+Math.round(day.expedition.walked)+' m walked')
     history.replaceState(null,'',test?'?test&survival&title':'./')
   }else if(test&&!query.has('title'))saves?.begin()
   else ui.open('title')
 }
 let last=performance.now(),frames=0,stamp=last
 function frame(now:number){
   const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now
   if(lab||ui?.paused||s.cause||!$('panel').hidden)quiet()
   if(lab){lab.tick(dt);lab.draw();requestAnimationFrame(frame);return}
   if(ui?.title)elapsed+=dt
   // Only suspended screens can reuse a still frame. Wind, water,
   // wildlife and the village remain visible behind live panels.
   const freeze=!!ui?.paused&&!ui.title
   if(freeze&&pausedScene&&lastPitch===play?.revision){requestAnimationFrame(frame);return}
   lastPitch=play?.revision??-1
   step(dt);draw()
   pausedScene=freeze
   frames++
   if(now-stamp>800){
     const {calls,triangles}=renderer.info.render
     $('fps').textContent=(1000*frames/(now-stamp)).toFixed(1)+' fps · '+calls+' draws · '+Math.round(triangles/1000)+'k tris · '+canvas.width+'×'+canvas.height
     stamp=now;frames=0
   }
   requestAnimationFrame(frame)
 }
 if(test){
   Object.assign(window,{boreal:{canopy,day,play,walk,player,ui,saves,openLab,get lab(){return lab},environment,state,step,draw,jump,trails,nav,preset,landmarks,renderer,
     view(key:keyof typeof landmarks,light=0,size=1){
       jump(key)
       environment.setHour(light===0?14.25:light===1?environment.sunset+.28:light)
       goalZoom=zoom=size;draw()
     }}})
 }else frame(last)
 $('load').hidden=true;main.hidden=false
 setTimeout(()=>$('keys').style.opacity='0',9000)
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 if(query.has('survey')||query.has('expedition')){
   import('./survey/app').then(m=>m.survey(test,query.has('expedition'))).catch(err=>{
     $('load').querySelector('p')!.textContent='Could not open terrain survey. Reload to retry.'
     console.error(err)
   })
   return
 }
 try{boot()}catch(err){
   $('load').querySelector('p')!.textContent='Could not start. Check WebGL 2 support and reload.'
   throw err
 }
}))
