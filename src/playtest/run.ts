// An accelerated policy experiment. The body, clock, food and action rules
// are the game's. Travel between observations is approximate. Chromium
// independently checks real controls, collision and readability.
import {Day} from '../survival/day'
import {activities,type Choice} from '../survival/activities'
import {trailMinutes} from '../survival/journey'
import {emptyStock,food,type Food} from '../survival/supplies'
import {homeHarvests} from '../survival/homeHarvests'
import {fishingSites,castChoice,drift} from '../survival/fishing'
import {dress,routes,recoveryMinutes,recoverable} from '../survival/hunt'
import {makePitch,campChoices,fieldCut} from '../survival/fieldwork'
import {distance,nextId} from '../survival/camp'
import type {Site,Position} from '../survival/sites'
import {radius,walkHeight} from '../high/land'
import {plan,stops} from '../high/roads'
import {add,recorder} from './record'
import {random,seasons,type Trial} from './config'

// Planning horizon, radius of local search, hunting accuracy, travel and
// probability of overlooking a resource on each pass.
const habits={
  Newcomer:   {reserve:18,range:22,aim:.37,trip:.03,miss:.42},
  Homesteader:{reserve:63,range:32,aim:.60,trip:0,miss:.08},
  Explorer:   {reserve:43,range:65,aim:.58,trip:.85,miss:.17},
  Hunter:     {reserve:37,range:48,aim:.78,trip:.16,miss:.11},
  Cautious:   {reserve:70,range:24,aim:.53,trip:.06,miss:.06},
  Wanderer:   {reserve:22,range:76,aim:.43,trip:.57,miss:.25}
}
const cabin={x:-4,z:0},port={x:-25,z:3},sign={x:23,z:-1}
const foods=Object.keys(food) as Food[]
const banks={home:fishingSites('home'),crossing:fishingSites('crossing')}
const plants=homeHarvests.map(([kind,serial,x,z])=>({kind,id:kind+'-'+serial,x,z,serial}))
export function simulate(config:Trial){
  const rng=random(config.seed),style=habits[config.persona],{reserve}=style
  const d=new Day(),{stores:s,body:b,env}=d,{pack:p,chest}=s
  env.seek(seasons[config.season])
  env.setHour(8)
  if(config.weather!=='natural')env.setWeather(config.weather)
  d.sampleAir()
  b.indoorTemp=env.temperature
  const here=d.observer={...cabin}
  const {log,event,visit,flag}=recorder(d,config)
  const travel=rng()<style.trip||config.preset==='expedition'||config.preset==='exploration'
  const hunting=config.persona==='Hunter'||config.preset==='hunting'||rng()<.24
  if(config.kit==='lean'){p.dried=p.wood=0;p.bread=d.water=1}
  if(hunting||config.kit==='outfitted')s.takeHuntingKit()
  if(travel||config.kit==='outfitted')s.takeCampKit()
  if(config.kit==='outfitted'){s.transfer('dried',2,false);s.transfer('bread',2,false)}
  if(config.persona!=='Newcomer'||rng()>.55)s.transfer('rod',1,false)
  b.insulation=s.insulation
  const action=activities(d,{enter:v=>{d.inside=v},open:()=>{},harvest:t=>{s.records[t.id]=1}})
  const known=new Map<string,Site>(),revisit=new Map<string,number>()
  const sight=13-style.miss*10
  function ripe(t:typeof plants[number]){
    if(t.kind!=='berries'&&t.kind!=='mushrooms')return true
    const early=t.kind==='mushrooms'
    return env.day>=(early?158:181)+t.serial*13%31&&env.day<=(early?269:277)+t.serial*17%23
  }
  function observe(){
    if(d.inside)return
    for(const t of banks[d.region])if(distance(here,t)<sight)known.set(t.id,t)
    if(d.away)return
    for(const t of plants){
      if(Math.abs(here.x-t.x)>sight||distance(here,t)>sight||s.records[t.id]||known.has(t.id))continue
      if(!ripe(t))continue
      if(rng()>style.miss)known.set(t.id,t)
    }
  }
  function walk(to:Position){
    const start={...here},len=distance(start,to),n=Math.ceil(len/(d.away?24:7))
    if(!n)return
    d.inside=d.inBedroll=false;d.nearCamp=undefined;d.fireDistance=Infinity
    for(let i=1;i<=n&&!b.cause;i++){
      const oldX=here.x,oldZ=here.z
      here.x=start.x+(to.x-start.x)*i/n;here.z=start.z+(to.z-start.z)*i/n
      let cost=len/n
      if(d.away&&radius(oldX,oldZ)>120){
        const climb=walkHeight(here.x,here.z)-walkHeight(oldX,oldZ)
        cost=Math.hypot(cost,climb)*(1+.49*Math.max(0,climb)/cost)
      }
      d.advance(cost/(2.25*s.slow*b.speedFactor),'walk')
      log.metres+=len/n;observe();visit()
    }
  }
  function enter(){
    walk(cabin)
    d.inside=true;d.fireDistance=1
  }
  function doWork(c?:Choice){
    if(!c||c.reason||b.cause)return false
    const rescue=['cook','roast','roastHareMeat'].includes(c.id)?'cook':c.id==='boil'?'boil':undefined
    const m=d.advance(c.minutes?4:3,c.work??'idle',c.minutes,rescue)
    if(b.cause||m+.0001<(c.minutes??0)){add(log.counts,'interrupted');return false}
    c.effect?.()
    add(log.counts,'action.'+c.id)
    return true
  }
  const use=(kind:Site['kind'],id:string)=>doWork(action.choices({...here,kind,id:kind}).find(o=>o.id===id))
  const nearest=(kind:Site['kind'])=>{
    let best:Site|undefined,dist=Infinity
    for(const t of known.values()){
      if(t.kind!==kind||s.records[t.id]||(revisit.get(t.id)??0)>b.minutes)continue
      if(kind==='fish'&&t.bank?.region!==d.region)continue
      if((t.kind==='mushrooms'||t.kind==='berries')&&!ripe(t as typeof plants[number]))continue
      const m=distance(here,t)
      if(m<dist){best=t;dist=m}
    }
    return best
  }
  const water=()=>banks[d.region].filter(t=>known.has(t.id)).sort((a,c)=>distance(a,here)-distance(c,here))[0]
  const keep=new Map<string,number>()
  function forage(site:Site){
    walk(site)
    revisit.set(site.id,b.minutes+90)
    if(site.kind!=='tree')return doWork(action.choices(site)[0])
    let hits=keep.get(site.id)??0
    while(hits<4){
      if(!use(hits===3?'trunk':'tree',hits===3?'buck':'chop'))return false
      keep.set(site.id,++hits)
    }
    return doWork(fieldCut(d,()=>{
      keep.set(site.id,hits+1)
      if(hits===5)s.records[site.id]=1
    }))
  }
  function hunt(){
    if(!s.loaded&&!doWork(action.reload()))return false
    for(const r of routes){
      if(r.range.region!==d.region)continue
      const id=r.range.id
      let a=d.wildlife[id]??=r.birth(b.minutes,env)
      if(a.down>=0&&b.minutes-a.down>=recoveryMinutes(r)&&distance(here,a)>19)
        a=d.wildlife[id]=r.birth(b.minutes,env)
      if(distance(here,a)>sight||a.down>=0&&!recoverable(a,b.minutes))continue
      if(a.down<0){
        d.advance(16,'idle')
        s.loaded=false
        if(rng()>style.aim){add(log.counts,'miss');return false}
        a.down=b.minutes
      }
      walk(a)
      return doWork(dress(d,r,a))
    }
    return false
  }
  function angle(site:Site){
    walk(site)
    const cast=castChoice(d,site)
    if(cast.reason){revisit.set(site.id,b.minutes+180);return false}
    const {bite,minutes}=drift(d,site)
    const rec=d.fishing[site.id]??={attempts:0,returns:[]}
    rec.attempts++
    if(d.advance(4,'idle',minutes)<minutes||!bite||rng()<style.miss)return false
    return doWork(cast)
  }
  let nextTrip=0,goal='',path:number[][]=[]
  function cross(){
    const away=d.away
    walk(away?port:sign)
    const m=trailMinutes(d)
    if(d.advance(4,'walk',m,away?'return':undefined,true)<m)return false
    d.region=away?'home':'crossing'
    Object.assign(here,away?sign:port)
    d.sampleAir()
    nextTrip=b.minutes+1440*2
    observe()
    return true
  }
  function follow(){
    if(!d.away)return cross()
    if(!path.length){
      if(goal==='Portage'){goal='';return cross()}
      const names=Object.keys(stops).slice(1)
      goal=goal?'Portage':names[Math.floor(rng()*names.length)]
      const route=plan(here.x,here.z,goal,d.reach.level)
      if(!route){add(log.counts,'route closed');goal='';return false}
      path=route.line.slice()
    }
    const start=log.metres
    while(path.length&&!b.cause&&log.metres-start<145){
      const [x,z]=path.shift()!
      walk({x,z})
    }
    if(!path.length){
      add(log.counts,'visited '+goal)
      if(goal!=='Portage')d.advance((90+rng()*190)/env.speed,'idle')
    }
    return true
  }
  function shelter(){
    const stand={...here,yaw:0}
    const camp={...stand,bed:true,cover:!!p.canvas,id:nextId(d.camps),region:d.region,
      ring:true,stock:emptyStock(),fire:{fuel:0,intensity:0,embers:0}}
    if(!doWork(makePitch(d,{camp,stand,wind:0})))return false
    d.nearCamp=camp;d.fireDistance=1
    return true
  }
  event('start','Check supplies')
  observe()
  // A remembered bridge on the printed cabin map. Other pools and crops
  // enter memory when observed on foot.
  const bridge=banks.home[0]
  known.set(bridge.id,bridge)
  const cool=new Map<string,number>()
  let decisions=0,lastYear=env.year
  while(b.minutes<1440*config.days&&!b.cause){
    if(++decisions>config.days*380+200){log.end='policy stalled';flag('stall','Decision budget exhausted');break}
    if(lastYear!==env.year){known.clear();known.set(bridge.id,bridge);lastYear=env.year}
    const night=env.hour>21.5||env.hour<env.sunrise,near=d.nearCamp
    const foodItem=foods.filter(k=>p[k]).sort((i,j)=>Math.abs(food[i].nutrition-b.hunger)-Math.abs(food[j].nutrition-b.hunger))[0]
    const hungry=b.hunger>60-reserve*.37,low=!foodItem||b.hunger>73
    const cold=b.warmth<37+reserve*.36,bedtime=b.fatigue>81||night&&b.fatigue>24
    const cooking=p.raw?'cook':p.dressed?'roast':p.hare?'roastHareMeat':''
    const start=b.minutes
    let decision={name:'rest',why:'Catch breath',score:0,run:()=>!!d.advance(40/env.speed,'rest')}
    function consider(name:string,why:string,score:number,run:()=>boolean){
      if((cool.get(name)??0)>b.minutes)return
      score+=rng()*(4+style.miss*26)
      if(score>decision.score)decision={name,why,score,run}
    }
    const bank=water()
    if(d.water&&b.thirst>64-reserve*.42)consider('drink','Thirst',b.thirst*2,()=>doWork(action.sip()))
    if(bank&&!d.water&&!near)consider('refill','Empty canteen',52+b.thirst,()=>{
      walk(bank)
      if(b.thirst>48)use('water','water')
      return use('water','fill')
    })
    if(foodItem&&hungry)consider('eat','Hunger',2*b.hunger,()=>{
      if(!doWork(action.meal(foodItem)))return false
      add(log.calories,foodItem,food[foodItem].nutrition)
      return true
    })
    if(!d.away&&!near){
      const supply=!foodItem&&(chest.bread||chest.dried||chest.raw&&!p.raw)
      if(supply||!p.wood&&chest.wood||!p.tinder&&chest.tinder||p.hide||p.pelt||p.wood>5)
        consider('stores','Repack at home',supply?77:45,()=>{
          enter()
          for(const item of ['hide','pelt','wood','branches'] as const){
            const count=p[item]-(item==='wood'||item==='branches'?3:0)
            if(count>0)s.transfer(item,count,true)
          }
          for(const item of ['dried','bread','raw','wood','tinder','branches'] as const)
            if(!p[item]&&chest[item])s.transfer(item,Math.min(2,chest[item]),false)
          return !!d.advance(5/env.speed,'idle')
        })
      for(const kind of ['berries','mushrooms','branches','tree'] as const){
        const t=nearest(kind)
        if(!t)continue
        const need=kind==='tree'?!p.wood&&s.fits(s.amount('log')):kind==='branches'?!p.tinder||!p.branches:low&&!cooking
        if(need)consider(kind,'Local supplies',kind==='tree'||kind==='branches'?65:57,()=>forage(t))
      }
    }
    if(!near&&d.away&&p.bedroll&&(bedtime||cold||!!cooking&&low||goal&&goal!=='Portage'&&!path.length&&b.fatigue>45))
      consider('pitch','Stop for shelter',90,shelter)
    if(near&&!b.danger&&b.fatigue>45&&!bedtime&&!cold)consider('nap','Rest before the return',83,()=>{
      d.inBedroll=true;const ok=doWork(action.sleep(225));d.inBedroll=false;return ok
    })
    if(near&&(!bedtime&&!cold&&!cooking||b.danger)){
      consider('break camp','Resume journey',64,()=>{
        if(d.fire.fuel||d.fire.embers)use('fire','out')
        const ok=doWork(campChoices(d,near).find(x=>x.id==='pack'))
        if(ok){d.nearCamp=undefined;d.fireDistance=Infinity}
        return ok
      })
    }
    if(p.trout)consider('clean','Fresh catch',68,()=>doWork(action.clean()))
    if(near||!d.away){
      if(cold||cooking||bedtime&&d.air.temperature<3||!d.boiled&&d.water&&reserve>55)
        consider('fire',cold?'Cold':cooking?'Prepare food':'Prepare for rest',cold?90:67,()=>{
          if(!near)enter()
          if(!d.fire.fuel&&!use('fire',d.fire.embers&&p.wood?'fuel':'light'))return false
          if(p.wood&&d.fire.fuel<(bedtime?410:75))use('fire','fuel')
          if(cold)return use('fire','warm')
          if(cooking)return use('fire',cooking)
          if(!d.boiled&&d.water)return use('fire','boil')
          return false
        })
      if(bedtime)consider('sleep','Night or exhaustion',b.fatigue+25,()=>{
        if(!near)enter()
        d.inBedroll=!!near
        const ok=doWork(action.sleep(night?Math.max(65,Math.min(510,d.morning)):225))
        d.inBedroll=false
        return ok
      })
    }
    if(!near){
      const fish=nearest('fish')
      if(fish&&p.rod&&!p.trout&&!cooking&&(!foodItem||b.hunger>32))
        consider('fish','Seek protein',low?51:20,()=>angle(fish))
      if(p.gun&&(s.loaded||p.shot)&&!cooking&&(low||hunting))
        consider('hunt','Search for game',hunting?52:34,()=>hunt())
      if(d.away||travel&&b.minutes>=nextTrip&&!bedtime&&d.water&&foodItem)
        consider('trail','Follow map',d.away?43:48,follow)
      if(!d.away)consider('scout','Look for forage and water',18,()=>{
        const theta=rng()*Math.PI*2,r=style.range*(.25+.75*rng())
        walk({x:-4+Math.cos(theta)*r,z:Math.sin(theta)*r})
        return !!d.advance((12+rng()*45)/env.speed,'idle')
      })
    }
    const {name,why,run}=decision
    const done=run()
    if(!done){
      cool.set(name,b.minutes+20+rng()*35)
      add(log.counts,'failed.'+name)
      if(!b.cause)d.advance(6/env.speed,'idle')
    }
    if(b.minutes===start&&!b.cause)d.advance(1/env.speed,'idle')
    event(name,why,done?'ok':'unsuccessful')
  }
  log.metres=Math.round(log.metres)
  log.counts.spoiled=d.spoiled
  return log
}
