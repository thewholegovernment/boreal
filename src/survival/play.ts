import {wear,workPace} from './gear'
import {prepaid,takeBed} from './market'
import {wilderness} from '../living'
import {east,south} from '../survey/land'
import {impact} from '../sound'
import * as T from 'three'
import {floor} from '../land'
import {navigation} from '../travel'
import {pineBank} from './pineBank'
import {prepare} from '../crossing/build'
import {crossingScene,homeTrail,arrival,camp} from '../crossing/scene'
import {floor as riverFloor,fordZ,narrowsZ,fordDistance,underRoof,floodsAt} from '../crossing/land'
import {trailSign} from '../crossing/sign'
import {riverState,type Region} from '../crossing/basin'
import type {Quality,world} from '../world'
import {message} from '../input'
import {interior} from './interior'
import {resources} from './resources'
import {motions,placedRound} from './motion'
import {approach,boardStand,waterSite} from './approach'
import {activities,type Choice} from './activities'
import {canCook} from './sim'
import {campOpen,maxDrops,offset,type Drop,type Camp} from './camp'
import {pitches,pitchWind,lee,type Pitch,type Style} from './pitch'
import {makePitch,putDown,campSites} from './fieldwork'
import {fishingSession,fishingSites,floatHeight} from './fishing'
import {rises} from './rises'
import {signs} from './signs'
import {hunting} from './hunt'
import {lineArt} from './lineArt'
import {hideArt,makeLining} from './hideArt'
import {waypoints,frame,atRun} from './furwork'
import {hideStand} from './runs'
import {smoker} from './smoker'
import {campView} from './campView'
import type {Stock} from './supplies'
import {isMerchant,type Merchant} from './merchants'
import type {Day} from './day'
import type {Site,Stand,Position} from './sites'

const pi=Math.PI
const flat=()=>0
const door={x:-4.17,z:.05,yaw:pi}
const yard:Site[]=[
  {id:'merchant',kind:'trade',x:-84,z:3.3,stand:{x:-84,z:4,yaw:pi}},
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
  day.observer=pos
  const motion=motions(w.player)
  const lining=makeLining(w.player.body)
  const hide=hideArt(),sets=lineArt()
  hide.root.position.set(hideStand.x,floor(hideStand.x,hideStand.z),hideStand.z)
  hide.root.rotation.y=hideStand.yaw
  scene.add(hide.root)
  const room=interior()
  const land=navigation(w.circles,w.stones,w.lodge.obstacles)
  const wild=resources(scene,(x,z)=>land.open(x,z)&&campOpen(day.camps,'home',x,z),stores.records,undefined,floor,env,{day,region:'home'})
  trailSign(scene,23,floor(23,-2.1),-2.1)
  const upriver=prepare(crossingScene(day,w))
  const crossing=upriver.finish
  function surface(){return day.inside?flat:day.away?riverFloor:floor}
  const homeBanks=fishingSites('home'),riverBanks=fishingSites('crossing')
  const ripples=rises([...homeBanks,...riverBanks])
  let riverSites:Site[]|undefined,rack:ReturnType<typeof smoker>|undefined
  function fixed(){
    if(day.inside)return room.sites
    if(!day.away)return outdoors
    return riverSites??=[...crossing().sites,...riverBanks,...waypoints.filter(s=>s.run!.region==='crossing')]
  }
  let sites:Site[]=[]
  const sitesHere=()=>sites
  let cache:Stock|undefined,bed:Site|undefined
  let lastFord=''
  const outdoors=[...yard,...wild.sites,...homeBanks,frame,...waypoints.filter(s=>s.run!.region==='home')]
  // Keep original resource placement independent of this new structure.
  const post=pineBank(scene)
  const posts=[-.54,-.27,0,.27,.54].map(x=>({...offset(hideStand,x,.602),r:.135}))
  const nav=navigation([...w.circles,...wild.circles,...posts,{x:23,z:-2.1,r:.13}],w.stones,[...w.lodge.obstacles,...post.boxes])
  const field=campView()
  let preview:Camp|undefined,revision=0
  const clear=(x:number,z:number)=>campOpen(day.camps,day.region,x,z)
  function open(x:number,z:number){
    if(day.inside)return room.open(x,z)
    return clear(x,z)&&(day.away?crossing().passable(x,z):nav.open(x,z))
  }
  function terrain(){
    const extra=day.away&&crossing().outer?.sites
    return {open,height:surface(),trees:day.away?crossing().trees:w.trees,sites:extra?[...fixed(),...extra]:fixed()}
  }
  function scout(style:Style){return pitches(day,pos,terrain(),style)}
  function exposure({camp}:Pitch){return pitchWind(surface(),day.air,camp,camp.bed,camp.cover)}
  function showPitch(c?:Camp){
    if(c===preview)return
    preview=c;revision++;w.invalidate()
  }
  function makeCamp(){
    if(day.inside)return message('Find open ground outdoors')
    if(stores.pack.log)return message('Set down the log first')
    if(!request&&!body.cause)events.open('camp')
  }
  function pitch(p:Pitch){
    const choice=makePitch(day,p)
    return start(choice,{...p.stand,id:'pitch',kind:'fire',stand:{...p.stand,yaw:p.camp.yaw+(p.camp.bed?pi:0)}})
  }
  function drop(item:Drop['item'],count:number):boolean{
    if(day.inside)return false
    if(day.drops.length>=maxDrops){message('Retrieve an earlier load first');return false}
    const result=putDown(day,terrain(),{x:pos.x,z:pos.z,yaw:root.rotation.y},item,count)
    if(!result){message('Find clear, dry ground to set down the load');return false}
    return start(result.choice,result.site)
  }
  let fieldSites:Site[]=[],bearing=Infinity
  const hearth=room.sites.find(s=>s.kind==='fire')!
  function conditions(){
    const fire=day.away?camp:day.inside?hearth:yard[2]
    day.fireDistance=Math.hypot(pos.x-fire.x,pos.z-fire.z)
    const previous=day.nearCamp
    day.nearCamp=undefined
    day.inBedroll=false
    day.sheltered=day.away&&(underRoof(pos.x,pos.z)||!!crossing().outer?.roof(pos.x,pos.z))
    for(const s of fieldSites){
      if(!s.camp)continue
      if(s.kind==='fire'){
        const d=Math.hypot(pos.x-s.x,pos.z-s.z)
        if(d<5.1&&d<day.fireDistance){day.fireDistance=d;day.nearCamp=s.camp}
      }else{
        const {yaw}=s.camp,x=pos.x-s.x,z=pos.z-s.z
        const side=Math.abs(x*Math.cos(yaw)-z*Math.sin(yaw)),front=x*Math.sin(yaw)+z*Math.cos(yaw)
        if(side<1.15&&front>-.53&&front<.51){
          day.inBedroll=true
          day.sheltered=s.camp.cover
        }
      }
    }
    const c=day.nearCamp
    if(!c)day.windbreak=0
    else if(previous!==c||Math.abs(bearing-day.air.bearing)>3){
      bearing=day.air.bearing
      day.windbreak=lee(surface(),c,bearing)
    }
  }
  function refreshSites(){
    fieldSites=day.inside?[]:campSites(day)
    sites=fieldSites.length?[...fixed(),...fieldSites]:fixed()
    field.refresh(day,surface())
    conditions()
    w.invalidate()
  }
  const round=placedRound()
  round.position.set(-.28,.433,-1.55);scene.add(round)
  let request:Choice|undefined,site:Site|undefined,route:Stand[]=[]
  let committed=false,elapsed=0,fraction=0
  let phase:'approach'|'prepare'|'work'|'rise'|'done'='done'
  const events={market:(_id:Merchant)=>{},open:(_screen:'sleep'|'chest'|'camp')=>{},changed:()=>{}}
  const fishing=fishingSession(day,{
    start:req=>motion.start(req),save:()=>events.changed(),land:commit,
    end:notice=>{cancel(true);if(notice)message(notice)}
  })
  const animals=signs()
  const living=wilderness(day,pos,()=>day.away?crossing().trees:w.trees,open,(x,z)=>surface()(x,z))
  let pace=0,attention:number|undefined
  function acknowledge(bearing:number){attention=bearing}
  const hunt=hunting(day,pos,{
    start:req=>motion.start(req),save:()=>events.changed(),end:()=>cancel(true),notify:message,
    turn:yaw=>{root.rotation.y=yaw},height:(x,z)=>surface()(x,z),open,fall:animals.fall,shot:living.report
  })
  function toggleHunt(){
    if(!request)hunt.toggle()
    else if(request.id==='aim'){
      if(hunt.stage==='idle')cancel(true)
      else hunt.toggle()
    }
  }
  let insulation=stores.insulation
  const tools=activities(day,{
    wild:hunt.choices,
    harvest:site=>{
      const outer=day.away?crossing().outer:undefined
      const area=outer?.supplies.sites.includes(site)?outer.supplies:day.away?crossing().wild:wild
      const taken=area.hit(site,root.rotation.y)
      w.invalidate()
      return taken
    },
    open:screen=>events.open(screen),enter:inside=>relocate(inside)
  })
  function cancel(silent=false){
    if(!request)return
    request=site=undefined;phase='done'
    fishing.stop();hunt.stop()
    motion.cancel()
    if(!silent)message(committed?'Finished':'Stopped')
  }
  function relocate(inside:boolean,point:Position=inside?room.spawn:door,yaw=inside?pi:0,region:Region='home'){
    cancel(true)
    motion.reset()
    attention=undefined
    lining.visible=!!stores.equipped.lining
    day.inside=inside
    day.region=region
    hunt.reset();animals.reset();living.reset()
    cache=bed=undefined;lastFord='';showPitch()
    day.sheltered=false;day.wading=0
    const {x,z}=point
    pos.set(x,surface()(x,z),z)
    root.rotation.y=yaw
    if(day.away){
      day.sampleAir()
      const region=crossing()
      region.scene.add(root)
      region.wild.restore()
      region.ready(true)
      region.conditions()
    }else{
      if(!inside)wild.syncWood()
      const destination=inside?room.scene:scene
      destination.add(root)
    }
    refreshSites();reset()
    document.body.classList.toggle('indoors',inside)
    events.changed()
  }
  function nearby(){
    const sites:Site[]=[]
    const score=(s:Site)=>{
      const dx=s.x-pos.x,dz=s.z-pos.z
      // Beside the ring, favour the fire over the blanket behind us.
      const tending=s.camp&&s.kind==='fire'&&s.stand&&Math.hypot(pos.x-s.stand.x,pos.z-s.stand.z)<.3
      // With tackle in hand, let the river win over driftwood at the
      // water's edge. Other actions remain available in the same menu.
      const angling=s.bank&&stores.pack.rod
      const priority=s.run?3.8:s.kind==='carcass'?6:s.kind==='animal'?14:s.print&&hunt.stalking?2:angling?(stores.equipped.rod||s.id==='fish-bridge'?4.6:1.35):0
      return Math.hypot(dx,dz)-(tending?.75:priority)-.14*(Math.sin(root.rotation.y)*dx+Math.cos(root.rotation.y)*dz)
    }
    for(const group of [sitesHere(),day.away?crossing().outer?.sites??[]:[]])for(const s of group){
      if(s.disabled||stores.pack.log&&s.kind!=='block')continue
      if(s.run&&!stores.pack.snare&&!stores.pack.boxTrap&&!atRun(day,s.run))continue
      const bridge=s.id==='fish-bridge'&&stores.pack.rod&&pos.x<12.1
      const r=s.run?2.48:s.kind==='hideFrame'?2.05:s.kind==='fish'?(bridge?4.1:3.25):s.kind==='journey'?2.7:day.inside?1.72:s.kind==='tree'||s.kind==='windfall'?2.42:s.kind==='door'||s.kind==='fire'||s.kind==='block'?2.1:1.66
      if(Math.abs(s.x-pos.x)<r&&Math.hypot(s.x-pos.x,s.z-pos.z)<r)sites.push(s)
    }
    if(stores.pack.log&&!sites.length)sites.push({kind:'haul',id:'carried',x:pos.x,z:pos.z})
    if(!day.inside&&!stores.pack.log){
      const water=day.away?crossing().water():waterSite(pos)
      if(water)sites.push(water)
      living.nearby(day,pos,sites)
      hunt.find(sites)
    }
    return sites.sort((a,b)=>score(a)-score(b))
  }
  let booked=false
  function start(choice:Choice,target?:Site){
    if(body.cause||request||target?.disabled)return false
    if(target?.id==='carried')return drop('log',1)
    if(!target&&stores.pack.log){message('Set down the log first');return false}
    if(choice.reason){message(choice.reason);return false}
    if(choice.id==='reload')target=undefined
    if(target?.quarry){
      target=hunt.prepare(target)
      if(!target){message('Find a clear approach');return false}
    }
    if(choice.id==='clean'){
      const stand=boardStand({x:pos.x,z:pos.z,yaw:root.rotation.y},open,surface())
      if(!stand){message('Find level ground for your knife work');return false}
      target={id:'board',kind:'fish',stand,x:stand.x,z:stand.z}
    }
    if(target?.kind==='block')target={...target,stand:{x:-.28,z:-1.55+(stores.round?1.195:.70),yaw:pi}}
    if(choice.id==='hew'&&target?.stand){
      const stand={...offset({...target,yaw:target.stand.yaw},0,-.854),yaw:target.stand.yaw}
      if(!open(stand.x,stand.z)){
        stand.yaw+=pi
        Object.assign(stand,offset({...target,yaw:stand.yaw},0,-.854))
      }
      target={...target,stand}
    }
    const path=target?approach(pos,target,open):[]
    if(!path){message('Try approaching from another side');return false}
    booked=choice.id==='sleep'&&target?.id==='inn'&&prepaid(day)
    request=workPace(day,choice);site=target;route=path;fraction=elapsed=0;committed=false;phase='approach'
    return true
  }
  function needsFire(choice:Choice){
    return choice.id==='boil'||choice.cue==='check roast'||!!choice.rackSize
  }
  function commit(){
    if(!request||committed)return
    const work=request
    const cooking=needsFire(work)
    if(cooking&&!canCook(day.fire)){cancel(true);message('The fire is too low');return}
    if(work.minutes&&work.work==='labor'&&!work.timed){
      const actual=day.advance(0,'labor',work.minutes)
      if(actual+.001<work.minutes){cancel(true);message(body.danger||'Interrupted');return}
    }
    committed=true
    const result=work.effect?.()
    wear(day,work.id)
    if(work.id==='pitch'||work.id==='drop'||site?.drop||site?.camp)refreshSites()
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
    if(choice.id==='aim'&&site?.quarry)return hunt.begin(site)
    if(choice.id==='fish'&&site?.bank)return fishing.begin(site)
    if(choice.id==='market'&&site&&isMerchant(site.id)){
      const id=site.id
      request=site=undefined
      phase='done'
      events.market(id)
      return
    }
    if(choice.id==='sleep'&&site?.id==='inn'){
      if(!takeBed(day,booked)){
        cancel(true);message(booked?'Your booking has expired':'Not enough coin for a bed')
        return
      }
      events.changed()
    }
    if(choice.id==='bed')bed=site
    if(choice.id==='larder')cache=stores.larder
    if(choice.id==='chest')cache=site?.camp?.stock??(
      site?.id==='fork'||site?.id==='landing'||site?.id==='winterPost'?day.reach[site.id]:undefined)
    if(!choice.clip){
      commit()
      request=site=undefined
      phase='done'
      return
    }
    const support=seat(choice)
    motion.start({
      action:support?'settled-'+support:choice.clip,speed:choice.speed??1,repetitions:choice.repeats??1,workingHeight:choice.height,
      onEvent:(cue,cycle)=>{
        if(cue.name==='wood-impact'){
          impact()
          living.chop()
        }
        if(site&&site.windfall&&cue.name==='wood-impact'){
          const area=day.away?crossing().wild:wild
          area.chip(site,root.rotation.y,choice.height!)
        }
        if(choice.cue===cue.name&&cycle+1===(choice.repeats??1))commit()
      },
      onComplete:()=>{
        if(!request)return
        if(!choice.cue)commit()
        phase='rise'
        const rise=choice.id==='sleep'?(!day.inside?['leave-sit']:['rest-up','rest-stand']):support?['leave-'+support]:[]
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
    const preparation=task.id==='sleep'?(!day.inside?['rest-fire']:['rest-edge','rest-lower']):
      task.id==='light'?['fire-tinder']:seat(task)?[task.clip!]:[]
    sequence(preparation,perform)
  }
  function move(dt:number,velocity:T.Vector2){
    if(request){
      velocity.set(0,0)
      if(phase==='approach')steer(dt)
      return
    }
    if(hunt.stalking)velocity.clampLength(0,1.04)
    const n=Math.ceil(dt*60)
    for(let i=0;i<n;i++){
      const dx=velocity.x*dt/n,dz=velocity.y*dt/n
      if(day.away)crossing().move(dx,dz,clear)
      else if(!day.inside)nav.move(pos,dx,dz,clear)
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
      region.outer?.supplies.advance(dt)
      const bar=Math.abs(pos.x-166)<14&&Math.abs(pos.z-516)<3
      const ford=Math.abs(pos.x)>east-.5||Math.abs(pos.z)>south-.5?'Edge of High Water':
        bar?(day.reach.level>=floodsAt?'Road flooded · Cross downstream at Sawyers’ Bridge':
          day.reach.level>.36?'Drowned road · Expect wet clothes':'Drowned road · Ford open'):
        Math.abs(pos.x)<8&&fordDistance(pos.z)<2.3?
        (pos.z<(narrowsZ+fordZ)/2?'Narrows · '+riverState(day.reach.level,true):'Ford · '+riverState(day.reach.level)):''
      if(ford&&ford!==lastFord)message(ford)
      lastFord=ford
    }else wild.advance(dt)
    if(insulation!==stores.insulation)body.insulation=insulation=stores.insulation
    lining.visible=!!stores.equipped.lining
    w.player.bag.visible=!!stores.equipped.satchel
    conditions()
    const speed=Math.hypot(vx,vz),haul=stores.pack.log>0
    // Turn toward a greeting at rest. Walking or starting work takes
    // immediate priority and the turn never displaces the traveller.
    if(attention!==undefined){
      if(request||speed>.04)attention=undefined
      else{
        const diff=attention-root.rotation.y
        const turn=Math.atan2(Math.sin(diff),Math.cos(diff))
        root.rotation.y+=T.MathUtils.clamp(turn,-dt*8,dt*8)
        if(Math.abs(turn)<=dt*8)attention=undefined
      }
    }
    const current=phase==='work'?request:undefined
    const active=current?.work??(speed>.1?(haul?'heavy':speed>2.5?'run':'walk'):'idle')
    // A long activity reaches its full clock cost at its completion cue.
    // Partial work spends only time actually endured, never the output.
    if(current?.id==='fish'){
      fishing.step(dt)
    }else if(current?.minutes&&(active!=='labor'||current.timed)&&!committed){
      const roasting=current.cue==='check roast'
      const swings=current.repeats??1
      const horizon=roasting?.64:current.id==='boil'?.79:current.clip==='trim'?(swings-1+.578)/swings:1
      const travel=current.id==='travel'
      const next=Math.min(1,travel?fraction+dt/3.6:(motion.progress+dt*motion.rate)/horizon)
      const cost=Math.max(0,(next-fraction)*current.minutes)
      // Consent belongs to this one trip. Neither a stop nor a save carries
      // it forward. Never suppress injury or move a dead traveller home.
      const riskHome=travel&&current.riskHome&&day.away&&site?.id==='return'
      const cooking=roasting||current.id==='clean'?'cook':current.id==='boil'?'boil':undefined
      const actual=day.advance(dt,active,cost,riskHome?'return':cooking,travel)
      fraction=next
      const tooLow=needsFire(current)&&!canCook(day.fire)
      if(actual+.0001<cost||tooLow||body.cause||travel&&!riskHome&&body.danger){
        cancel(true);message(tooLow?'The fire is too low':body.danger||'Interrupted')
      }else if(travel&&next<1&&!day.away){
        upriver.advance(next)
      }else if(travel&&next===1){
        if(day.away)relocate(false,homeTrail,-pi/2)
        else relocate(false,arrival,arrival.yaw,'crossing')
        message(day.away?'High Water · Open the river sketch to follow a trail':'Cabin woods · West across the bridge')
      }
    }else day.advance(dt,active)
    if(body.cause){cancel(true);return}
    animals.step(dt)
    pace=speed
    hunt.update(dt,speed,active==='labor'||current?.id==='chop'||current?.id==='split')
    const carried=haul?'log':hunt.stalking?(stores.pack.gun?'stalk':'sneak'):
      stores.equipped.gun?'gun':stores.equipped.rod?'rod':stores.equipped.axe?'axe':stores.pack.wood>=4?'firewood':undefined
    const water=request?.id==='fish'&&site?.bank?floatHeight(day,site.bank)-pos.y:0
    motion.update(dt,vx,vz,surface(),body,day.air,day.inside,carried,water,fishing.tug,hunt.pitch)
    if(request)elapsed+=dt
    const slope=request?.id==='sleep'&&phase==='work'&&site?.camp&&site.stand
    if(slope){
      const back=offset(slope,0,-.86),front=offset(slope,0,.86),h=surface()
      root.rotation.order='YXZ'
      root.rotation.x=Math.atan2(h(back.x,back.z)-h(front.x,front.z),1.72)
    }else root.rotation.x=0
  }
  function draw(t:number,camera:T.OrthographicCamera,center:T.Vector3,q:Quality){
    const held=phase==='work'&&request?.id!=='hew'?site:undefined
    if(rack)rack.root.visible=false
    if(!day.inside){
      const exterior=day.away?crossing().scene:scene
      field.draw(day,exterior,center,t,surface(),preview,held?.drop)
      sets.draw(day,exterior,surface(),held,held?.run?request?.clip:undefined)
      if(!day.away){
        const rack=day.line.rack
        hide.update(rack?.kind,rack?.dry??0,held===frame?request?.clip:undefined,motion.progress,day.air)
      }
      animals.draw(day,exterior,center,t,surface(),hunt.stalking,request?.id==='dress'?held:undefined)
      living.draw(exterior,t,pace,q,request?.id==='fish')
      ripples(day,exterior,center,t,request?.id==='fish'?held:undefined)
      if(held&&request?.rackSize){
        rack??=smoker()
        if(rack.root.parent!==exterior)exterior.add(rack.root)
        rack.root.visible=true
        rack.root.position.set(held.x,surface()(held.x,held.z),held.z)
        rack.root.rotation.y=root.rotation.y
        rack.update(t,day.air,motion.progress,request.id,request.rackSize)
      }
    }
    if(day.away){
      day.sampleAir()
      crossing().render(t,camera,center,q,held)
    }else if(day.inside)room.render(t,env,body.hearth,stores.chest.wood,stores.provisions,stores.larder)
    else {
      post.update(t,pos,camera,request?.id.startsWith('trade-')??false)
      round.visible=stores.round&&!(request?.id==='split'&&phase==='work')
      wild.update(t,env,pos,held?.kind==='log'||held?.kind==='branches'?held:undefined,camera)
    }
  }
  sites=outdoors
  return {living,room,nav,acknowledge,crossing,fishing,hunt,toggleHunt,makeCamp,drop,scout,pitch,exposure,showPitch,
    get preview(){return preview},get revision(){return revision},get sleepingSite(){return bed},events,move,advance,nearby,relocate,tools,start,cancel,draw,wild,root,
    get container(){return cache??stores.chest},
    get active(){return request},get site(){return site},
    get progress(){return request?.id==='aim'?hunt.progress:request?.id==='fish'?fishing.progress:phase==='rise'?1:phase==='work'?request?.id==='travel'?fraction:motion.progress:0},
    get elapsed(){return elapsed}, get sites(){
      const extra=day.away&&crossing().outer?.sites
      return extra?[...sitesHere(),...extra]:sitesHere()
    }}
}
