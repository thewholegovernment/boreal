// An accelerated policy experiment. The body, clock, food and action rules
// are the game's. Travel between observations is approximate. Chromium
// independently checks real controls, collision and readability.
import {Day} from '../survival/day'
import {activities,type Choice} from '../survival/activities'
import {trailMinutes} from '../survival/journey'
import {emptyStock,food,foodDates,isPerishable,type Food} from '../survival/supplies'
import {lifeLeft} from '../survival/larder'
import {homeHarvests} from '../survival/homeHarvests'
import {fishingSites,castChoice,drift,pool} from '../survival/fishing'
import {stock} from '../survival/barter'
import {wear,workPace,care,tools} from '../survival/gear'
import {circuit} from './commerce'
import {winterTasks} from './winter'
import {runs} from '../survival/runs'
import {atRun,lineChoices} from '../survival/furwork'
import {dress,routes,recoveryMinutes,recoverable} from '../survival/hunt'
import {makePitch,campChoices,fieldCut} from '../survival/fieldwork'
import {distance,nextId,ringDistance} from '../survival/camp'
import type {Site,Position} from '../survival/sites'
import {woodland} from './wood'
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
  // A batch uses consecutive seeds. Spread the first draw as well as
  // subsequent draws so neighbouring players make different trip plans.
  const rng=random(Math.imul(config.seed,2654435761)>>>0),style=habits[config.persona],{reserve}=style
  const d=new Day(),{stores:s,body:b,env}=d,{pack:p,chest}=s
  env.seek(seasons[config.season])
  env.setHour(8)
  if(config.weather!=='natural')env.setWeather(config.weather)
  d.sampleAir()
  b.indoorTemp=env.temperature
  const here=d.observer={...cabin}
  const {log,event,visit,flag}=recorder(d,config)
  const wilderness=config.preset==='wilderness',economy=config.preset==='economy'
  const expedition=config.preset==='expedition'||config.preset==='exploration'
  const travel=!wilderness&&(rng()<style.trip||expedition||economy)
  const hunting=wilderness||config.persona==='Hunter'||config.preset==='hunting'||rng()<.24
  if(config.kit==='lean'){p.dried=p.wood=0;p.bread=d.water=1}
  if(hunting||config.kit==='outfitted')s.takeHuntingKit()
  if(travel||config.kit==='outfitted')s.takeCampKit()
  if(config.kit==='outfitted'){s.transfer('dried',2,false);s.transfer('bread',2,false)}
  if(wilderness||config.persona!=='Newcomer'||rng()>.55)s.transfer('rod',1,false)
  const prudent=wilderness||reserve>50,trap=economy||prudent||config.persona==='Hunter'
  if(trap)s.transfer('snare',2,false)
  if(wilderness)s.transfer('boxTrap',1,false)
  const rounds=runs.filter(t=>t.region==='home').slice(0,3)
  // Skills learned during a freeze persist when the water opens again.
  let winterKit=false
  let blocked=''
  // A bot can learn that a bank is frozen on its first visit. All the
  // local pools share the same ice sheet. Check again when conditions change.
  const frozen={home:false,crossing:false}
  b.insulation=s.insulation
  const known=new Map<string,Site>(),revisit=new Map<string,number>()
  const sight=13-style.miss*10
  const woods=woodland(d,sight,()=>rng()<style.miss)
  const action=activities(d,{enter:v=>{d.inside=v},open:()=>{},harvest:woods.harvest})
  // Only remember deer that crossed the player's local search radius.
  const deerRuns=new Map<string,Position>()
  const homeDeer=routes.filter(r=>r.deer&&r.range.region==='home')
  function ripe(t:typeof plants[number]){
    if(t.kind!=='berries'&&t.kind!=='mushrooms')return true
    const early=t.kind==='mushrooms'
    return env.day>=(early?158:181)+t.serial*13%31&&env.day<=(early?269:277)+t.serial*17%23
  }
  function observe(){
    if(d.inside)return
    for(const t of banks[d.region])if(distance(here,t)<sight)known.set(t.id,t)
    if(d.away)return woods.observeTrail(economy&&p.wood<4&&d.air.temperature<6)
    woods.observeHome(known)
    for(const r of homeDeer){
      const id=r.range.id,a=d.wildlife[id]??=r.birth(b.minutes,env)
      if(a.down<0&&distance(here,a)<sight)deerRuns.set(id,{x:a.x,z:a.z})
    }
    for(const t of plants){
      if(Math.abs(here.x-t.x)>sight||distance(here,t)>sight||s.records[t.id]||known.has(t.id))continue
      if(!ripe(t))continue
      if(rng()>style.miss)known.set(t.id,t)
    }
  }
  function walk(to:Position){
    const start={...here},len=distance(start,to),n=Math.ceil(len/(d.away?24:7))
    if(!n)return
    d.inside=d.inBedroll=d.sheltered=false;d.nearCamp=undefined;d.fireDistance=Infinity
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
    if(!c||c.reason||b.cause){
      blocked=b.cause||c?.reason||'Action unavailable'
      return false
    }
    c=workPace(d,c)
    const rescue=['cook','roast','roastHareMeat'].includes(c.id)?'cook':c.id==='boil'?'boil':undefined
    const m=d.advance(c.minutes?4:3,c.work??'idle',c.minutes,rescue)
    if(b.cause||m+.0001<(c.minutes??0)){
      blocked=b.cause||b.danger||'Interrupted'
      add(log.counts,'interrupted');return false
    }
    const outcome=c.effect?.()
    if(outcome&&/spoiled|slipped free|too low|could not store|no food left|no fresh catch/i.test(outcome)){
      blocked=outcome
      add(log.counts,'lost.'+c.id)
      return false
    }
    wear(d,c.id)
    add(log.counts,'action.'+c.id)
    return true
  }
  const use=(kind:Site['kind'],id:string)=>doWork(action.choices({...here,kind,id:kind}).find(o=>o.id===id))
  const nearest=(kind:Site['kind'])=>{
    let best:Site|undefined,dist=Infinity
    const sites=d.away&&(kind==='branches'||kind==='tree')?woods.field:known
    for(const t of sites.values()){
      if(t.kind!==kind||s.records[t.id]||(revisit.get(t.id)??0)>b.minutes)continue
      if(kind==='fish'&&t.bank?.region!==d.region)continue
      if((t.kind==='mushrooms'||t.kind==='berries')&&!ripe(t as typeof plants[number]))continue
      const m=distance(here,t)
      if(d.away&&m>42)continue
      if(m<dist){best=t;dist=m}
    }
    return best
  }
  const water=()=>banks[d.region].filter(t=>known.has(t.id)&&(!d.away||distance(t,here)<42))
    .sort((a,c)=>distance(a,here)-distance(c,here))[0]
  const keep=new Map<string,number>()
  function forage(site:Site){
    walk(site)
    revisit.set(site.id,b.minutes+90)
    if(site.windfall!==undefined){
      const fall=d.woodland.falls[site.windfall]
      if(fall?.stage==='fallen'&&!doWork(action.choices(site)[0]))return false
      if(!doWork(fieldCut(d,()=>woods.harvest({...site,kind:'log'}))))return false
      known.delete(site.id)
      return true
    }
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
  function sighting(){
    for(const r of routes){
      if(r.range.region!==d.region)continue
      const id=r.range.id
      let a=d.wildlife[id]??=r.birth(b.minutes,env)
      if(a.down>=0&&b.minutes-a.down>=recoveryMinutes(r)&&distance(here,a)>19){
        const candidate=r.birth(b.minutes,env)
        if(distance(here,candidate)>19)a=d.wildlife[id]=candidate
      }
      // Save scarce charges for deer when the trapline can provide hare.
      if(a.down<0&&((!r.deer&&(winterKit||wilderness))||(revisit.get(id)??0)>b.minutes))continue
      if(distance(here,a)<=sight&&(a.down<0||recoverable(a,b.minutes)))return {r,a}
    }
  }
  function hunt({r,a}:NonNullable<ReturnType<typeof sighting>>){
    if(a.down<0){
      if(!s.loaded&&!doWork(action.reload()))return false
      d.advance(16,'idle')
      s.loaded=false
      if(rng()>style.aim){
        revisit.set(r.range.id,b.minutes+120)
        blocked='Missed shot';add(log.counts,'miss');return false
      }
      a.down=b.minutes
      revisit.set(r.range.id,b.minutes+recoveryMinutes(r))
    }
    walk(a)
    return doWork(dress(d,r,a))
  }
  // Only read a trap after walking to it. A remembered visit, not
  // knowledge of when an animal was caught, determines the next round.
  function checkLine(t:typeof rounds[number]){
    walk(t)
    revisit.set(t.id,b.minutes+620+240*rng())
    const next=()=>lineChoices(d,t)[0]
    const job=next()
    if(!doWork(job))return false
    if(job.id==='takeCatch')doWork(next())
    return true
  }
  function preserve(kind:'smoke'|'dry'|'smokeHare'){
    walk({x:3,z:1.7})
    d.inside=false;d.fireDistance=1
    if(!d.fire.fuel&&!use('fire',d.fire.embers&&p.wood?'fuel':'light'))return false
    if(d.fire.fuel<110&&!use('fire','fuel'))return false
    const result=kind==='smoke'?'smoked':kind==='dry'?'dried':'driedHare'
    const before=p[result]
    if(!use('fire',kind)||p[result]<=before)return false
    const n=p[result]-before
    enter()
    s.transfer(result,n,true,s.larder)
    add(log.counts,'put by',n)
    return true
  }
  function angle(site:Site){
    walk(site)
    const cast=castChoice(d,site)
    if(cast.reason){
      if(pool(d,site).icebound){
        frozen[d.region]=true
        add(log.counts,'icebound')
      }
      blocked=cast.reason
      revisit.set(site.id,b.minutes+180)
      return false
    }
    const {bite,minutes}=drift(d,site)
    const rec=d.fishing[site.id]??={attempts:0,returns:[]}
    rec.attempts++
    if(d.advance(4,'idle',minutes)<minutes||!bite||rng()<style.miss){
      blocked=b.danger||(!bite?'No bite':'Missed strike')
      return false
    }
    return doWork(cast)
  }
  const market=economy?circuit(d,log,{walk,enter,flag,sleep:m=>doWork(action.sleep(m,false))}):undefined
  let nextTrip=0,goal='',path:number[][]=[],visitedVillage=false
  const junction={...port}
  // The final approach takes less time than pitching and warming a camp.
  const nearTavern=()=>goal==='Alderwick'&&path.length>0&&market?.nearby()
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
    if(!d.away){
      if(market&&!market.pack()){blocked='No room for sale goods';return false}
      return cross()
    }
    // Return to the last known point after leaving a road for water.
    // Assisted planning can only start within five metres of a trail.
    walk(junction)
    if(goal&&goal!=='Portage'&&path.length&&!nearTavern()&&(
      (!d.water&&b.thirst>60)||(!p.wood&&d.air.temperature<4)||b.warmth<33)){
      // Cut a trip short on the actual road graph. The return still costs
      // the full walk and portage, including any dangerous exposure.
      const back=plan(junction.x,junction.z,'Portage',d.reach.level)
      if(back){
        goal='Portage'
        path=back.line.slice()
        add(log.counts,'turned back')
      }
    }
    if(!path.length){
      if(goal==='Portage'){
        const ok=cross()
        if(ok){
          goal=''
          if(visitedVillage)add(log.counts,'village returns')
          visitedVillage=false
        }
        return ok
      }
      const names=Object.keys(stops).slice(1)
      const target=goal?'Portage':market?'Alderwick':names[Math.floor(rng()*names.length)]
      const route=plan(here.x,here.z,target,d.reach.level)
      if(!route){add(log.counts,'route closed');return false}
      goal=target
      path=route.line.slice()
    }
    const start=log.metres
    while(path.length&&!b.cause&&log.metres-start<145){
      const [x,z]=path.shift()!
      junction.x=x;junction.z=z
      walk(junction)
    }
    if(!path.length){
      add(log.counts,'visited '+goal)
      if(market&&goal==='Alderwick'&&!b.cause){
        visitedVillage=true
        market.visit()
      }
      else if(goal!=='Portage')d.advance((90+rng()*190)/env.speed,'idle')
    }
    return true
  }
  function shelter(){
    const stand={...here,yaw:Math.PI+d.air.bearing*Math.PI/180}
    const camp={...stand,bed:true,cover:!!p.canvas,id:nextId(d.camps),region:d.region,
      ring:true,stock:emptyStock(),fire:{fuel:0,intensity:0,embers:0}}
    if(!doWork(makePitch(d,{camp,stand,wind:0})))return false
    d.nearCamp=camp;d.fireDistance=ringDistance;d.sheltered=camp.cover
    return true
  }
  const {gear,trade,insulate,tend}=winterTasks(d,{enter,walk,doWork,use},expedition,prudent||hunting)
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
    // Eat short-lived food first. A pack of cooked venison is a reason
    // to save the next charge, even when a deer is visible.
    const fresh=p.cooked+p.roastHare+p.roastTrout
    const foodItem=foods.filter(k=>p[k]).sort((i,j)=>{
      const soon=(k:Food)=>isPerishable(k)&&foodDates(p)[k][0]-b.minutes<2*1440?1:0
      return soon(j)-soon(i)||Math.abs(food[i].nutrition-b.hunger)-Math.abs(food[j].nutrition-b.hunger)
    })[0]
    const hungry=b.hunger>60-reserve*.37,low=!foodItem||b.hunger>73
    const cold=b.warmth<37+reserve*.36,bedtime=b.fatigue>81||night&&b.fatigue>24
    const winterStores=s.larder.smoked+s.larder.dried+s.larder.driedHare
    // Without a source of powder, keep the twelve charges for deer and put
    // by the autumn surplus. Hare keeps longer on the shelf than trout.
    const preserving=wilderness&&env.day>=246&&env.day<335&&winterStores<135
    const saving=wilderness?preserving:prudent&&env.day>=215&&env.day<320&&winterStores<16
    const cooking=p.raw?'cook':p.dressed?'roast':p.hare?'roastHareMeat':''
    const start=b.minutes
    if(frozen[d.region]&&!pool(d,banks[d.region][0]).icebound)frozen[d.region]=false
    const freeze=frozen[d.region]
    const frost=d.air.temperature<2||freeze
    const deficit=!foodItem&&!cooking&&!p.trout
    const supplies=p.wood+(d.away?0:chest.wood)
    const coldNight=bedtime&&frost
    const hearth=d.away?d.fire:b.hearth
    const feeding=(cold||coldNight)&&hearth.fuel<(coldNight?340:80)
    const canLight=p.branches&&p.tinder
    const kindlingHome=!d.away&&(p.branches+chest.branches)&&(p.tinder+chest.tinder)
    const fireReady=hearth.fuel||hearth.embers&&supplies||canLight||kindlingHome
    // A reserve buys a daylight trip to find windfall before the hearth
    // goes out. Cautious players bring more home than a newcomer would.
    const fuelLow=supplies<=(frost?2+Math.floor(reserve/10):0)
    const kindlingLow=p.tinder+chest.tinder<=(wilderness?2:0)||!p.branches&&!chest.branches
    const windfall=!d.away&&nearest('windfall')
    const stockUp=windfall&&prudent&&env.day>=215&&supplies<reserve&&b.warmth>60&&s.fits(s.amount('log'))
    const short=fuelLow||kindlingLow
    const timber=windfall||short&&!d.away&&nearest('tree')
    const needSpace=short&&!s.fits(s.amount('log'))&&!!(p.rod||p.canvas||p.bedroll||p.gun)
    const safe=b.warmth>45&&b.thirst<80&&b.hunger<82
    blocked=''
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
      if(safe&&!bedtime&&!cold){
        const tool=tools.find(t=>p[t]&&(s.durability[t]??100)<=32)
        if(tool)consider('maintain','Care for '+tool,56,()=>{
          enter()
          if(!doWork(care(d,tool)))return false
          add(log.counts,'field repairs')
          add(log.counts,'maintained.'+tool)
          return true
        })
      }
      if(!winterKit&&(freeze||frost&&(prudent||deficit||hunting)))
        consider('gear','Change gear for winter',78,()=>{
          winterKit=true
          return gear(frozen.home)
        })
      if(!frost&&!short&&s.room('rod')&&chest.rod&&(winterKit||wilderness||economy))
        consider('thaw','Collect rod for open water',45,()=>{
          enter()
          s.transfer('rod',1,false)
          d.advance(2,'idle')
          return !!p.rod
        })
      if(!p.gun&&chest.gun&&s.room('gun')&&!short&&!b.danger&&(hunting||winterKit&&deficit))
        consider('retrieve','Pick up hunting kit',68,()=>{
          enter()
          s.transfer('gun',1,false)
          if(chest.shot)s.transfer('shot',chest.shot,false)
          d.advance(2,'idle')
          return !!p.gun
        })
      if(!wilderness&&!economy&&winterKit&&p.gun&&p.shot<3&&safe&&stock(d).shot>=2&&
        (chest.pelt+p.pelt||(stock(d).shot>=4&&chest.hide+p.hide)))
        consider('barter','Exchange pelts for charges',59,trade)
      if((winterKit||saving||hunting)&&!s.equipped.lining&&safe&&!cooking){
        const rack=d.line.rack
        if(rack?rack.dry>=1&&p.wood:(!p.leather&&p.hide+chest.hide)||(!p.fur&&p.pelt+chest.pelt)||(p.leather&&p.fur))
          consider('lining','Prepare a warmer coat',58,insulate)
      }
      if((trap||winterKit)&&!cooking&&!b.danger){
        const run=rounds.find(t=>(p.snare||p.boxTrap||atRun(d,t))&&(revisit.get(t.id)??0)<=b.minutes)
        if(run)consider('trapline','Check the line',deficit?74:54,()=>checkLine(run))
      }
      if(winterStores&&hungry&&(deficit||b.hunger>72)&&(wilderness?freeze||b.hunger>75:frost||env.day>=320||env.day<100||b.hunger>70))
        consider('larder','Draw on reserves',87,()=>{
          enter()
          const item=wilderness?(['smoked','driedHare','dried'] as const).filter(k=>s.larder[k])
            .sort((a,b)=>lifeLeft(d,s.larder,a)-lifeLeft(d,s.larder,b))[0]:
            s.larder.smoked?'smoked':s.larder.driedHare?'driedHare':'dried'
          s.transfer(item,1,false,s.larder)
          d.advance(2,'idle')
          return p[item]>0
        })
      const surplus=wilderness?(!freeze&&(!p.dressed||env.day>=293)&&(foodItem||b.hunger<30)):foodItem
      if(saving&&!hungry&&surplus&&cooking&&p.wood&&p.tinder&&p.branches&&!cold)
        consider('preserve','Smoke surplus outdoors',80,()=>preserve(p.raw?'dry':p.hare?'smokeHare':'smoke'))
      const supply=!foodItem&&(chest.bread||chest.dried||chest.raw&&!p.raw)
      if(!supplies&&s.pile&&s.room('wood')){
        consider('woodpile','Fetch stacked wood',75,()=>{
          walk({x:.4,z:-5.09})
          return use('pile','take')
        })
      }
      const repack=needSpace||!p.wood&&chest.wood||!p.tinder&&chest.tinder||!p.branches&&chest.branches||
        p.hide||p.pelt||p.wood>5||p.tinder>5||p.branches>5
      if(supply||repack)
        consider('stores',needSpace?'Make room for timber':'Repack at home',needSpace?85:supply?77:45,()=>{
          enter()
          for(const item of ['hide','pelt','wood','branches','tinder'] as const){
            const count=p[item]-(item==='hide'||item==='pelt'?0:needSpace&&item==='wood'?1:3)
            if(count>0)s.transfer(item,count,true)
          }
          if(needSpace){
            for(const item of ['rod','canvas','bedroll','gun'] as const){
              if(s.fits(s.amount('log')))break
              if(p[item])s.transfer(item,1,true)
            }
          }
          for(const item of ['dried','bread','raw','wood','tinder','branches'] as const)
            if(!p[item]&&chest[item]&&(item!=='raw'||deficit))s.transfer(item,Math.min(2,chest[item]),false)
          return !!d.advance(5/env.speed,'idle')
        })
      // Take storm wood before cutting another standing tree. A single
      // split log yields a curl of bark even when no loose brush is left.
      if(timber&&!b.danger&&s.fits(s.amount('log'))&&(fuelLow||kindlingLow&&!nearest('branches')||stockUp))
        consider(timber.kind,'Cut fuel',feeding?91:65,()=>forage(timber))
      for(const kind of ['berries','mushrooms','branches'] as const){
        const t=nearest(kind)
        if(!t)continue
        const need=kind==='branches'?kindlingLow:low&&!cooking
        if(need)consider(kind,'Local supplies',kind==='branches'?feeding?91:65:57,()=>forage(t))
      }
    }
    if(!near&&d.away&&(p.tinder<2||p.branches<2)){
      const sticks=nearest('branches')
      if(sticks)consider('gather','Collect kindling along the trail',canLight?49:93,()=>forage(sticks))
    }
    if(economy&&d.away&&!near&&!b.danger&&p.wood<3&&d.air.temperature<6&&s.fits(s.amount('log'))){
      const snag=nearest('tree')
      if(snag)consider('trail wood','Split fuel before making camp',cold?84:69,()=>forage(snag))
    }
    const needFire=cold||!!cooking&&low
    const needCamp=bedtime||goal&&goal!=='Portage'&&!path.length&&b.fatigue>45
    if(!near&&d.away&&p.bedroll&&!b.danger&&(needFire&&canLight||needCamp&&(!cold&&!frost||canLight&&p.wood)))
      consider('pitch','Stop for shelter',90,shelter)
    if(near&&!b.danger&&b.fatigue>(economy?69:45)&&!bedtime&&!cold)consider('nap','Rest before the return',83,()=>{
      d.inBedroll=true;const ok=doWork(action.sleep(225));d.inBedroll=false;return ok
    })
    if(near&&(!bedtime&&!cold&&!cooking||b.danger||!fireReady&&(!bedtime||cold||frost))){
      consider('break camp','Resume journey',64,()=>{
        if(d.fire.fuel||d.fire.embers)use('fire','out')
        const ok=doWork(campChoices(d,near).find(x=>x.id==='pack'))
        if(ok){d.nearCamp=undefined;d.fireDistance=Infinity;d.sheltered=false}
        else if(b.danger||!s.fits(s.amount('bedroll')+(near.cover?s.amount('canvas'):0))){
          // A critical condition can prevent packing. Leave real gear
          // behind rather than get trapped retrying the timed action.
          add(log.counts,'abandoned camp')
          walk({x:here.x+4,z:here.z})
        }
        return ok
      })
    }
    if(p.trout)consider('clean','Fresh catch',68,()=>doWork(action.clean()))
    if(near||!d.away){
      // Away from commerce, preserve tinder by boiling a canteen on a
      // fire already lit for cooking or heat.
      const boil=!d.boiled&&d.water&&reserve>55&&(!wilderness||hearth.fuel>25)
      if(fireReady&&(cold||cooking||boil||coldNight&&feeding&&supplies))
        consider('fire',cold?'Cold':cooking?'Prepare food':'Prepare for rest',cold?90:67,()=>{
          // In mild weather the initial kindling fire can boil water or
          // roast a portion. Save billets for sustained heat and long jobs.
          const warmTarget=economy&&near?90:185
          if(!tend(coldNight?410:cold?warmTarget:frost||near?75:22))return false
          if(cold)return use('fire','warm')
          if(cooking)return use('fire',cooking)
          if(boil)return use('fire','boil')
          return true
        })
      if(bedtime&&!b.danger&&!(coldNight&&feeding&&(!supplies||!fireReady)&&b.fatigue<90))consider('sleep','Night or exhaustion',b.fatigue+25,()=>{
        if(!near)enter()
        if(coldNight)tend(410)
        const length=night?Math.max(65,Math.min(510,d.morning)):225
        const interval=coldNight?Math.max(65,Math.floor(d.fire.fuel*.87)):length
        d.inBedroll=!!near
        const ok=doWork(action.sleep(Math.min(length,interval)))
        d.inBedroll=false
        return ok
      })
    }
    if(!near){
      const fish=nearest('fish')
      if(fish&&!freeze&&!b.danger&&p.rod&&!p.trout&&!cooking&&fresh<2&&(!foodItem||b.hunger>32||preserving&&!cold&&env.day>=270))
        consider('fish','Seek protein',low?51:20,()=>angle(fish))
      // Searches without a sighting are walks, not missed shots.
      const saveShot=wilderness&&(s.equipped.lining||p.hide||chest.hide||p.leather||d.line.rack?.kind==='hide')&&
        (!freeze||fresh||winterStores>15)&&b.hunger<70
      const needGame=!saveShot&&!cooking&&!b.danger&&fresh<2&&(low||hunting||winterKit&&b.hunger>30)
      const armed=p.gun&&(s.loaded||p.shot)
      const seen=!d.inside&&armed&&needGame&&sighting()
      if(seen)consider('hunt','Game in sight',hunting?52:34,()=>hunt(seen))
      if(!d.away&&!seen&&safe&&armed&&needGame&&(winterKit&&deficit||hunting&&!fresh)){
        for(const [id,point] of deerRuns){
          if((revisit.get(id)??0)>b.minutes)continue
          consider('track','Revisit a deer run',47,()=>{
            walk(point)
            // Look for new sign before moving on. Even an empty search
            // costs daylight and exposure. A sighting still requires a shot.
            d.advance(10/env.speed,'idle')
            if(!sighting())revisit.set(id,b.minutes+360)
            return !b.cause
          })
          break
        }
      }
      // Resume travel after the thaw, including a shelter stowed for logging.
      if(travel&&!d.away&&!frost&&!short&&safe&&b.minutes>=nextTrip&&
        (p.bedroll||chest.bedroll)&&(p.canvas||chest.canvas)&&(!p.canvas||!p.bedroll)){
        const kg=(p.canvas?0:s.amount('canvas'))+(p.bedroll?0:s.amount('bedroll'))
        if(s.fits(kg))consider('outfit','Collect shelter for the journey',44,()=>{
          enter()
          if(!p.bedroll)s.transfer('bedroll',1,false)
          if(!p.canvas)s.transfer('canvas',1,false)
          d.advance(4/env.speed,'idle')
          return !!p.bedroll&&!!p.canvas
        })
      }
      const ready=!frost||p.wood>=4&&p.tinder>=2&&p.branches>=2&&p.canvas&&b.warmth>73
      // In an explicit cold expedition, load the shelter and fuel at the
      // cabin door. Ordinary winter play may stay home through a hard freeze.
      const winterTrip=(expedition||economy)&&frost&&s.equipped.lining&&supplies>=6&&
        p.tinder+chest.tinder>=2&&p.branches+chest.branches>=2&&b.warmth>73&&
        d.air.weather!=='blizzard'&&!night&&safe&&!!(p.bedroll||chest.bedroll)&&!!(p.canvas||chest.canvas)
      if(d.away||travel&&(!market||market.ready())&&(ready||winterTrip)&&b.minutes>=nextTrip&&!bedtime&&d.water>=2&&foodItem&&b.fatigue<55&&(p.bedroll||winterTrip))
        consider('trail',market?'Alderwick trade circuit':'Follow map',d.away?(cold&&nearTavern()?108:43):market?64:48,()=>{
          if(!d.away&&winterTrip){
            enter()
            for(const [item,n] of [['bedroll',1],['canvas',1],['tinder',2],['branches',2],['wood',6]] as const){
              if(p[item]>=n)continue
              if(!s.room(item,n-p[item])&&p.gun)s.transfer('gun',1,true)
              s.transfer(item,n-p[item],false)
              if(p[item]<n){blocked='Too heavy for winter supplies';return false}
            }
            d.advance(6/env.speed,'idle')
          }
          return follow()
        })
      if(!d.away&&frost&&(night||d.air.weather==='blizzard')&&!short&&foodItem&&!cold&&!b.danger)
        consider('shelter','Wait out the cold by the hearth',28,()=>{
          enter()
          return !!d.advance(30/env.speed,'rest')
        })
      if(!d.away)consider('scout','Look for forage and water',18,()=>{
        // Survey farther along the forest edge if the local fuel supply
        // is thinning out. Even remembered clearings need to be revisited.
        const wider=short&&!timber||kindlingLow&&!nearest('branches')||
          !windfall&&frost&&supplies<16&&b.warmth>60&&rng()<.38
        const extent=style.range+(winterKit&&deficit?24:0)
        const theta=rng()*Math.PI*2,r=wider?52+44*rng():Math.min(96,extent*(.25+.75*rng()))
        const dx=Math.cos(theta),dz=Math.sin(theta)
        const length=wider?r/Math.max(Math.abs(dx),Math.abs(dz)):r
        walk({x:(wider?0:-4)+dx*length,z:dz*length})
        return !!d.advance((frost?6+rng()*12:12+rng()*45)/env.speed,'idle')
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
    event(name,!done&&blocked?blocked:why,done?'ok':'unsuccessful')
  }
  log.metres=Math.round(log.metres)
  log.counts.spoiled=d.spoiled
  return log
}
