import * as T from 'three'
import {floor} from '../land'
import {navigation} from '../travel'
import {crossingScene,homeTrail,arrival,camp} from '../crossing/scene'
import {floor as riverFloor} from '../crossing/land'
import {trailSign} from '../crossing/sign'
import {riverState,upland,type Region} from '../crossing/basin'
import type {Quality,world} from '../world'
import {message} from '../input'
import {interior} from './interior'
import {resources} from './resources'
import {motions,placedRound} from './motion'
import {approach,waterSite} from './approach'
import {activities,type Choice} from './activities'
import {canCook} from './sim'
import type {Day} from './day'
import type {Site,Stand,Position} from './sites'

const pi=Math.PI
const flat=()=>0
const door={x:-4.17,z:.05,yaw:pi}
const yard:Site[]=[
  {id:'door',kind:'door',x:-4.17,z:-.31,stand:door},
  {id:'block',kind:'block',x:-.28,z:-1.55},
  {id:'camp',kind:'fire',x:3,z:1.7},
  {id:'bench',kind:'bench',x:3.6,z:3.39,stand:{x:3.526,z:3.14,yaw:.29-pi}},
  {id:'pile',kind:'pile',x:-.39,z:-5.09,stand:{x:.4,z:-5.09,yaw:-pi/2}},
  {id:'outbound',kind:'journey',x:23,z:-2.1,stand:homeTrail}
]
export type Play=ReturnType<typeof gameplay>
export function gameplay(day:Day,scene:T.Scene,w:ReturnType<typeof world>,reset:()=>void){
  const root=w.player.root,pos=root.position
  const {body,env,stores}=day
  const motion=motions(w.player)
  const room=interior()
  const wild=resources(scene,navigation(w.circles,w.stones,w.lodge.obstacles).open,stores.records)
  trailSign(scene,23,floor(23,-2.1),-2.1)
  let remote:ReturnType<typeof crossingScene>|undefined
  function crossing(){return remote??=crossingScene(day,w)}
  function surface(){return day.inside?flat:day.away?riverFloor:floor}
  function sitesHere(){return day.inside?room.sites:day.away?crossing().sites:outdoors}
  let cache:'landing'|'fork'|undefined
  let lastFord=''
  const outdoors=[...yard,...wild.sites]
  const nav=navigation([...w.circles,...wild.circles,{x:23,z:-2.1,r:.13}],w.stones,w.lodge.obstacles)
  const round=placedRound()
  round.position.set(-.28,.433,-1.55);scene.add(round)
  let request:Choice|undefined,site:Site|undefined,route:Stand[]=[]
  let committed=false,elapsed=0,fraction=0
  let phase:'approach'|'prepare'|'work'|'rise'|'done'='done'
  const events={open:(_screen:'sleep'|'chest')=>{},changed:()=>{}}
  let coat=stores.equipped.coat
  const tools=activities(day,{
    harvest:site=>{(day.away?crossing().wild:wild).hit(site,root.rotation.y);w.invalidate()},
    open:screen=>events.open(screen),enter:inside=>relocate(inside)
  })
  function cancel(silent=false){
    if(!request)return
    request=site=undefined;phase='done'
    motion.cancel()
    if(!silent)message(committed?'Finished':'Stopped')
  }
  function relocate(inside:boolean,point:Position=inside?room.spawn:door,yaw=inside?pi:0,region:Region='home'){
    cancel(true)
    motion.reset()
    day.inside=inside
    day.region=region
    cache=undefined;lastFord=''
    day.sheltered=false;day.wading=0
    const {x,z}=point
    pos.set(x,surface()(x,z),z)
    root.rotation.y=yaw
    if(day.away){
      upland(env,day.upstream)
      const region=crossing()
      region.scene.add(root)
      region.wild.restore()
      region.conditions()
    }else (inside?room.scene:scene).add(root)
    w.invalidate();reset()
    document.body.classList.toggle('indoors',inside)
    events.changed()
  }
  function nearby(){
    const sites:Site[]=[]
    const score=(s:Site)=>{
      const dx=s.x-pos.x,dz=s.z-pos.z
      return Math.hypot(dx,dz)-.14*(Math.sin(root.rotation.y)*dx+Math.cos(root.rotation.y)*dz)
    }
    for(const s of sitesHere()){
      if(s.disabled||stores.pack.log&&s.kind!=='block')continue
      const r=s.kind==='journey'?2.7:day.inside?1.72:s.kind==='tree'?2.42:s.kind==='door'||s.kind==='fire'||s.kind==='block'?2.1:1.66
      if(Math.abs(s.x-pos.x)<r&&Math.hypot(s.x-pos.x,s.z-pos.z)<r)sites.push(s)
    }
    if(!day.inside&&!stores.pack.log){
      const water=day.away?crossing().water():waterSite(pos)
      if(water)sites.push(water)
    }
    return sites.sort((a,b)=>score(a)-score(b))
  }
  function start(choice:Choice,target?:Site){
    if(body.cause||request||target?.disabled)return false
    if(!target&&stores.pack.log){message('Place the log on the chopping block first');return false}
    if(choice.reason){message(choice.reason);return false}
    if(target?.kind==='block')target={...target,stand:{x:-.28,z:-1.55+(stores.round?1.195:.70),yaw:pi}}
    const path=target?approach(pos,target,day.inside?room.open:day.away?crossing().passable:nav.open):[]
    if(!path){message('Try approaching from another side');return false}
    request=choice;site=target;route=path;fraction=elapsed=0;committed=false;phase='approach'
    return true
  }
  function commit(){
    if(!request||committed)return
    const work=request
    const cooking=work.id==='boil'||work.id==='cook'
    if(cooking&&!canCook(day.fire)){cancel(true);message('The fire is too low');return}
    if(work.minutes&&work.work==='labor'){
      const actual=day.advance(0,'labor',work.minutes)
      if(actual+.001<work.minutes){cancel(true);message(body.danger||'Interrupted');return}
    }
    committed=true
    const result=work.effect?.()
    if(result)message(result)
    events.changed()
  }
  function sequence(clips:string[],next:()=>void){
    const action=clips.shift()
    if(action)motion.start({action,speed:1.8,onComplete:()=>sequence(clips,next)})
    else next()
  }
  function seat(choice:Choice){
    return choice.work==='rest'?(choice.id==='sit'||choice.clip==='rest-fire'?'sit':choice.clip==='rest-edge'?'edge':'bench'):undefined
  }
  function perform(){
    const choice=request!
    phase='work'
    if(choice.id==='travel')return
    if(choice.id==='chest')cache=site?.id==='fork'||site?.id==='landing'?site.id:undefined
    if(!choice.clip){
      commit()
      request=site=undefined
      phase='done'
      return
    }
    const support=seat(choice)
    motion.start({
      action:support?'settled-'+support:choice.clip,speed:choice.speed??1,repetitions:choice.repeats??1,workingHeight:choice.height,
      onEvent:cue=>{
        if(choice.cue===cue.name)commit()
      },
      onComplete:()=>{
        if(!request)return
        if(!choice.cue)commit()
        phase='rise'
        const rise=choice.id==='sleep'?(day.away?['leave-sit']:['rest-up','rest-stand']):support?['leave-'+support]:[]
        sequence(rise,()=>{
          request=site=undefined;phase='done'
        })
      }
    })
  }
  function steer(dt:number){
    const p=route[0]
    if(p){
      const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz)
      if(d>.002){
        const amount=Math.min(1,dt*1.95/d)
        pos.x+=dx*amount;pos.z+=dz*amount
        pos.y=surface()(pos.x,pos.z)
        return
      }
      if(route.length>1){route.shift();return}
      const turn=p.yaw-root.rotation.y
      const a=Math.atan2(Math.sin(turn),Math.cos(turn))
      root.rotation.y+=T.MathUtils.clamp(a,-dt*7,dt*7)
      if(Math.abs(a)>.02)return
    }
    phase='prepare'
    const task=request!
    const preparation=task.id==='sleep'?(day.away?['rest-fire']:['rest-edge','rest-lower']):
      task.id==='light'?['fire-tinder']:seat(task)?[task.clip!]:[]
    sequence(preparation,perform)
  }
  function move(dt:number,velocity:T.Vector2){
    if(request){
      velocity.set(0,0)
      if(phase==='approach')steer(dt)
      return
    }
    const n=Math.ceil(dt*60)
    for(let i=0;i<n;i++){
      const dx=velocity.x*dt/n,dz=velocity.y*dt/n
      if(day.away)crossing().move(dx,dz)
      else if(!day.inside)nav.move(pos,dx,dz)
      else {
        if(room.open(pos.x+dx,pos.z))pos.x+=dx
        if(room.open(pos.x,pos.z+dz))pos.z+=dz
      }
    }
  }
  function advance(dt:number,vx:number,vz:number){
    if(day.away){
      const region=crossing()
      region.conditions()
      region.wild.advance(dt)
      const ford=Math.abs(pos.x)<8&&Math.abs(pos.z-1)<2.3?riverState(day.reach.level):''
      if(ford&&ford!==lastFord)message('Ford · '+ford)
      lastFord=ford
    }else wild.advance(dt)
    if(coat!==stores.equipped.coat){
      coat=stores.equipped.coat
      body.insulation=coat?.65:.17
    }
    w.player.bag.visible=!!stores.equipped.satchel
    const fire=day.away?camp:day.inside?room.sites.find(s=>s.kind==='fire')!:yard[2]
    day.fireDistance=Math.hypot(pos.x-fire.x,pos.z-fire.z)
    const speed=Math.hypot(vx,vz),haul=stores.pack.log>0
    const current=phase==='work'?request:undefined
    const active=current?.work??(speed>.1?(haul?'heavy':speed>2.5?'run':'walk'):'idle')
    // A long activity reaches its full clock cost at its completion cue.
    // Partial work spends only time actually endured, never the output.
    if(current?.minutes&&active!=='labor'&&!committed){
      const horizon=current.id==='cook'?.64:current.id==='boil'?.79:1
      const travel=current.id==='travel'
      const next=Math.min(1,travel?fraction+dt/3.6:(motion.progress+dt*motion.rate)/horizon)
      const cost=Math.max(0,(next-fraction)*current.minutes)
      // Consent belongs to this one trip. Neither a stop nor a save carries
      // it forward. Never suppress injury or move a dead traveller home.
      const riskHome=travel&&current.riskHome&&day.away&&site?.id==='return'
      const cooking=current.id==='cook'||current.id==='boil'?current.id:undefined
      const actual=day.advance(dt,active,cost,riskHome?'return':cooking)
      fraction=next
      const tooLow=cooking&&!canCook(day.fire)
      if(actual+.0001<cost||tooLow||body.cause||travel&&!riskHome&&body.danger){
        cancel(true);message(tooLow?'The fire is too low':body.danger||'Interrupted')
      }else if(travel&&next===1){
        if(day.away)relocate(false,homeTrail,-pi/2)
        else relocate(false,arrival,arrival.yaw,'crossing')
        message(day.away?'High Water · Follow the ochre marks':'Cabin woods · West across the bridge')
      }
    }else day.advance(dt,active)
    if(body.cause){cancel(true);return}
    motion.update(dt,vx,vz,surface(),body,day.air,day.inside,haul?'log':stores.equipped.axe?'axe':stores.pack.wood>=4?'firewood':undefined)
    if(request)elapsed+=dt
  }
  function draw(t:number,camera:T.OrthographicCamera,center:T.Vector3,q:Quality){
    if(day.away){
      upland(env,day.upstream)
      crossing().render(t,camera,center,q,phase==='work'?site:undefined)
    }else if(day.inside)room.render(t,env,body.hearth,stores.chest.wood,stores.provisions)
    else {
      round.visible=stores.round&&!(request?.id==='split'&&phase==='work')
      wild.update(t,env,pos,phase==='work'&&(site?.kind==='log'||site?.kind==='branches')?site:undefined,camera)
    }
  }
  return {room,nav,crossing,events,move,advance,nearby,relocate,tools,start,cancel,draw,wild,root,
    get container(){return day.away&&cache?day.reach[cache]:stores.chest},
    get active(){return request},get site(){return site},
    get progress(){return phase==='rise'?1:phase==='work'?request?.id==='travel'?fraction:motion.progress:0},
    get elapsed(){return elapsed}, get sites(){return sitesHere()}}
}
