import type {createPlayer} from '../player'
import type {Day} from '../survival/day'
import type {Journal} from '../survival/save'
import type {Site,Stand} from '../survival/sites'
import type {Stream} from './stream'
import {approach} from '../survival/approach'
import {activities,type Choice} from '../survival/activities'
import {canCook} from '../survival/sim'
import {motions} from '../survival/motion'
import {campOpen,distance,ringAt,type Camp} from '../survival/camp'
import {ridge} from './itinerary'
import {stations} from '../survival/expedition'
import {message} from '../input'
import {path,bank,channel,width} from './land'

export function fieldwork(day:Day,saves:Journal,player:ReturnType<typeof createPlayer>,stream:Stream){
  const {body,stores,expedition:r}=day,{pack}=stores
  const {root}=player,p=root.position,anim=motions(player)
  const tools=activities(day,{harvest(){},enter(){},open(){}})
  stream.blocked=(x,z)=>!campOpen(r.camps,'home',x,z)
  const open=(x:number,z:number)=>stream.open(x,z)
  let job:Choice|undefined,way:Stand[]=[],uponArrival:(()=>void)|undefined
  let fraction=0,working=false,committed=false
  const progress=()=>!working?0:committed?1:job?.minutes?fraction:anim.progress

  function exposure(){
    let site:Camp|undefined
    for(const c of r.camps)if(Math.abs(c.x-p.x)<7&&distance(p,c)<7){site=c;break}
    day.ridge=ridge(p.y)
    day.nearCamp=site
    day.windbreak=site?stations[site.id-1].lee:0
    day.fireDistance=site?distance(p,ringAt(site)):Infinity
    day.sheltered=!!site?.cover&&Math.abs(p.x-site.x)<1.23&&Math.abs(p.z-site.z)<.64
    day.inBedroll=!!site?.bed&&distance(p,site)<.4
    day.wading=Math.max(0,-p.y)
    body.insulation=stores.insulation
  }
  function sync(){
    r.x=p.x;r.z=p.z;r.yaw=root.rotation.y
  }
  function cancel(reason=''){
    job=undefined;way=[];uponArrival=undefined
    working=false
    root.rotation.x=0
    anim.cancel()
    if(reason)message(reason)
  }
  function finish(){
    job=undefined;working=false
    root.rotation.x=0
  }
  function commit(){
    if(!job||committed||body.cause)return
    committed=true
    const result=job.effect?.()
    exposure()
    if(!saves.save())message(saves.error)
    else if(result)message(result)
  }
  function perform(){
    const task=job!
    working=true
    const seat=task.id==='sit'
    anim.start({action:seat?'settled-sit':task.clip!,speed:task.speed??1,repetitions:task.repeats??1,
      onEvent:(cue,cycle)=>{
        if(task.cue===cue.name&&cycle+1===(task.repeats??1))commit()
      },
      onComplete:()=>{
        if(!task.cue)commit()
        if(seat||task.id==='sleep')anim.start({action:'leave-sit',speed:1.8,onComplete:finish})
        else finish()
      }})
  }
  function begin(task:Choice,stand?:Stand,arrive?:()=>void){
    if(job||task.reason||body.cause)return false
    const route=stand?approach(p,{...stand,id:task.id,kind:'fire',stand},open):[]
    if(!route){message('Step closer on clear ground');return false}
    job=task;way=route;uponArrival=arrive
    working=committed=false;fraction=0
    return true
  }
  function steer(dt:number){
    if(!job||working||anim.playing)return
    const s=way[0]
    if(s){
      const d=distance(p,s)
      if(d>.002){
        const amount=Math.min(1,dt*1.95*body.speedFactor*stores.slow/d)
        p.x+=(s.x-p.x)*amount;p.z+=(s.z-p.z)*amount
        return
      }
      if(way.length>1){way.shift();return}
      const turn=s.yaw-root.rotation.y,a=Math.atan2(Math.sin(turn),Math.cos(turn))
      root.rotation.y+=Math.max(-dt*7,Math.min(a,dt*7))
      if(Math.abs(a)>.02)return
      way.shift()
    }
    if(uponArrival){
      const next=uponArrival
      uponArrival=undefined;finish();next()
      return
    }
    const prep=job.id==='sleep'?'rest-fire':job.id==='light'?'fire-tinder':job.id==='sit'?'fire-sit':''
    if(prep)anim.start({action:prep,speed:1.8,onComplete:perform})
    else perform()
  }
  function tick(dt:number,vx:number,vz:number,running:boolean){
    exposure();sync()
    const speed=Math.hypot(vx,vz),task=working&&!committed?job:undefined
    if(task?.minutes){
      const roast=task.cue==='check roast',boil=task.id==='boil'
      const horizon=roast?.64:boil?.79:1
      const next=Math.min(1,(anim.progress+dt*anim.rate)/horizon)
      const cost=Math.max(0,next-fraction)*task.minutes
      const actual=day.advance(dt,task.work??'idle',cost,roast||task.id==='clean'?'cook':boil?'boil':undefined)
      fraction=next
      const weak=(roast||boil||task.rackSize)&&!canCook(day.fire)
      if(actual+.0001<cost||weak||body.cause)cancel(weak?'The fire is too low':body.danger||'Interrupted')
    }else day.advance(dt,speed>.1?(running?'run':'walk'):'idle')
    if(body.cause){cancel();return}
    player.bag.visible=!!stores.equipped.satchel
    anim.update(dt,vx,vz,stream.floor,body,day.env,false,
      !job&&stores.equipped.axe?'axe':undefined)
    if(working&&job?.id==='sleep'){
      root.rotation.order='YXZ'
      root.rotation.x=Math.atan2(stream.floor(p.x-.86,p.z)-stream.floor(p.x+.86,p.z),1.72)
    }
    sync();saves.tick(dt)
  }
  function shelter(c:Camp):Choice{
    const take=c.bed,cover=take?c.cover:!!pack.canvas
    const full=!stores.fits(stores.amount('bedroll')+(cover?stores.amount('canvas'):0))
    return {id:take?'pack':'pitch',name:take?'Pack up shelter':cover?'Pitch canvas & bed':'Unroll bed',
      reason:take?(full?'Lighten pack first':undefined):!pack.bedroll?'Need bedroll':undefined,
      minutes:take?6:cover?18:8,clip:'camp-lash',work:'labor',speed:1.2,
      effect:()=>{
        const n=take?1:-1
        pack.bedroll+=n
        if(cover)pack.canvas+=n
        c.bed=!take;c.cover=!take&&cover
        return take?'Bedding packed · Cache left behind':'Camp made'
      }}
  }
  function gather(index:number):Choice{
    return {id:'gather',name:'Gather deadwood',clip:'pick-branches',work:'labor',minutes:12,
      reason:!stores.fits(2*stores.amount('wood')+stores.amount('branches')+stores.amount('tinder'))?'Need 2.75 kg free':undefined,
      effect:()=>{
        if(r.brush&(1<<index))return 'Nothing left'
        r.brush|=1<<index
        pack.wood+=2;pack.branches++;pack.tinder++
        return 'Two billets, kindling & tinder'
      }}
  }
  function fire(c:Camp){
    const site:Site={...ringAt(c),kind:'fire',id:'ring',camp:c}
    return tools.choices(site).filter(t=>t.clip&&t.id!=='pack'&&!(t.id==='cook'&&!pack.raw))
  }
  const water=()=>tools.choices({x:p.x,z:p.z,kind:'water',id:'bank'})
  function shore(){
    const sign=p.x<channel(p.z)?-1:1
    const x=channel(p.z)+sign*(width(p.z)+.34)
    return {x,z:p.z,yaw:-sign*Math.PI/2}
  }
  function rejoin(direction:number,start:()=>void){
    return begin({id:'trail',name:'To the trail'},{x:p.x,z:path(p.x),yaw:direction*Math.PI/2},start)
  }
  return {tools,fire,water,shore,shelter,gather,begin,rejoin,cancel,steer,tick,progress,sync,
    get active(){return job},get waterNear(){return bank(p.x,p.z)<1.3}}
}
