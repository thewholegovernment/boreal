import {merchants} from './merchants'
import {newWoodland} from './woodland'
import {windfallSites} from './windfallSites'
import {$,field} from '../input'
import {applyPreset} from '../presets'
import {stops} from '../high/roads'
import {riverState} from '../crossing/basin'
import {bridgeZ,fordZ} from '../crossing/land'
import {homeTrail} from '../crossing/scene'
import {Survival,extinguish,ignite,refuel} from './sim'
import {stockReport} from './larder'
import {isPerishable,items,type Item} from './supplies'
import {routes,gameName} from './hunt'
import {banks} from './fishingBanks'
import {runs,hideStand} from './runs'
import type {Day} from './day'
import type {Play} from './play'
import type {Journal} from './save'

export function diagnostics(day:Day,play:Play,save:Journal){
  const {body,stores,env}=day
  const details=document.createElement('details')
  details.id='diagnostics'
  const stats=['health','hunger','thirst','warmth','fatigue','stamina','wetness','insulation','rate'] as const
  details.innerHTML=`
    <summary style="cursor:pointer;line-height:44px;color:var(--gold)">Survival simulation</summary>
    <small>Edits affect the current game and its autosave. Scenarios reset conditions, weather and home fires. Winter clears loose firewood at home and in your pack.</small>
    <div style="display:grid;gap:8px;margin-block:10px">
      <div class="row"><select id="scenario" aria-label="Test scenario"></select><button id="applyScenario">Apply</button></div>
      <div class="row"><select id="locationTest" aria-label="Destination"></select><button id="relocateTest">Travel</button></div>
      <label>River level<input type="range" id="sim-level" min="0" max="1" step="0.01"><output></output></label>
      <small id="testRiver"></small>
      <div class="row"><select id="spawnItem" aria-label="Spawn item"></select><button id="spawn">Add one</button></div>
      <div class="row"><select id="fireTest" aria-label="Fire"><option value="hearth">Hearth</option><option value="camp">Campfire</option><option value="shelter">Shelter</option><option value="field">Nearby fire ring</option></select>
        <select id="testFlame" aria-label="Fire state">
          <option value="0">Out</option><option value="1">Embers</option><option value="2">Kindling</option>
          <option value="3">Burning</option><option value="4">Full</option>
        </select><button id="applyFire">Set</button>
      </div>
      <button id="restoreWild">Restore resources &amp; return traps</button>
      <small id="testResult" role="status"></small>
    </div>
    ${stats.map(k=>
      '<label>'+ (k==='rate'?'Depletion':k)+'<input type="range" id="sim-'+k+'" min="0" step="0.01" max="'+(k==='rate'?12:k==='insulation'?1:100)+'"><output></output></label>').join('')}
    <label>Unlimited stamina<input id="unlimited" type="checkbox"></label>
    <label>Invulnerable<input id="invulnerable" type="checkbox"></label>
    <small id="diagnosis" style="display:block;white-space:pre-line;line-height:1.7;margin:8px 0"></small>
    <button id="inspectSave">Inspect local save</button>
    <pre id="testSave" hidden style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:32dvh;overflow:auto;font-size:12px;user-select:text"></pre>`
  const survey=document.createElement('button')
  survey.textContent='Terrain survey ↗'
  survey.onclick=()=>window.open('?survey','_blank','noopener')
  const bots=document.createElement('button')
  bots.textContent='Playtest lab'
  bots.onclick=()=>window.open('playtest.html','_blank','noopener')
  $('openLab').after(bots,survey,details)
  for(const input of details.querySelectorAll('input[type=range]'))(input as HTMLElement).style.touchAction='none'
  details.querySelectorAll('select').forEach(select=>select.style.cssText='width:64%;min-width:0;padding:0 5px;font-size:14px')
  function result(text:string){
    $('testResult').textContent=text
    play.events.changed()
  }
  const destinations:Record<string,()=>void|string>={
    'Cabin door':()=>play.relocate(false),
    'Campfire':()=>play.relocate(false,{x:2,z:1.5},Math.PI/2),
    'Chopping block':()=>play.relocate(false,{x:-.28,z:-.31},Math.PI),
    'Woodpile':()=>play.relocate(false,{x:.4,z:-5.09},-Math.PI/2),
    'Windfall · Home':()=>windfall('home'),
    'Windfall · High Water':()=>windfall('crossing'),
    'Standing timber':()=>play.relocate(false,{x:4,z:-2.75},Math.PI),
    'Hide frame':()=>play.relocate(false,hideStand,hideStand.yaw),
    'Hearth':()=>indoor('fire'),
    'Bed':()=>indoor('bed'),
    'Chest':()=>indoor('chest'),
    'Larder':()=>indoor('larder'),
    'Fen clearing':()=>play.relocate(false,{x:-52,z:31}),
    'My bedroll':()=>{
      const bed=day.camps.find(c=>c.bed)
      if(bed)play.relocate(false,bed,bed.yaw,bed.region)
    },
    'Pine Bank':()=>play.relocate(false,{x:-84,z:4},Math.PI),
    'Home trail sign':()=>play.relocate(false,homeTrail,homeTrail.yaw),
    'Fork':()=>play.relocate(false,{x:-11.7,z:fordZ},Math.PI,'crossing'),
    'Ford':()=>play.relocate(false,{x:-4.4,z:fordZ},Math.PI/2,'crossing'),
    'Bridge':()=>play.relocate(false,{x:0,z:bridgeZ},Math.PI/2,'crossing'),
    'Shelter':()=>play.relocate(false,{x:11.15,z:-12.78},0,'crossing'),
    'Landing':()=>play.relocate(false,{x:8,z:7},Math.PI,'crossing')
  }
  for(const [place,x,z] of [
    ['Three Sisters',46,-12],['Wintering post',76,-31],['Birch Vale',55,18],
    ['Long Lake',-27,-63],['Narrows',-5,-94],['Beaver lodge',-17.6,44.8],
    ['Log bridge',0,79],['Old Burn',-74,-52],['White Meadow',-68,28]
  ] as const)destinations[place]=()=>play.relocate(false,{x,z},Math.PI,'crossing')
  for(const [name,[x,z]] of Object.entries(stops))destinations['Basin · '+name]=()=>play.relocate(false,{x,z},0,'crossing')
  for(const run of runs)destinations['Run · '+run.name]=()=>play.relocate(false,run,run.yaw,run.region)
  for(const bank of banks)destinations['Fish · '+bank.name]=()=>play.relocate(false,bank,bank.yaw,bank.region)
  for(const r of routes){
    const label='Track · '+gameName(r)+' · '+r.range.id
    destinations[label]=()=>{
      const p=r.point(Math.max(0,r.birth(0).s-8))
      play.relocate(false,p,p.yaw,r.range.region)
    }
  }
  function windfall(region:'home'|'crossing'){
    const falls=windfallSites.filter(s=>s.region===region&&day.woodland.falls[s.id]?.stage==='fallen')
    const p=falls.find(s=>s.id===2001)??falls[0]
    if(!p)return 'No uncut windfalls in this region.'
    play.relocate(false,{x:p.x-Math.sin(p.yaw)*.854,z:p.z-Math.cos(p.yaw)*.854},p.yaw,region)
  }
  function indoor(id:string){
    const p=play.room.sites.find(s=>s.id===id)!.stand!
    play.relocate(true,p,p.yaw)
  }
  function setFire(key:'hearth'|'camp'|'shelter'|'field',state:number){
    const f=key==='field'?day.nearCamp?.fire:key==='shelter'?day.reach.fire:body[key]
    if(!f)return
    extinguish(f)
    if(state===1)f.embers=.8
    if(state>=2)ignite(f)
    if(state>=3){
      for(let i=0;i<(state===3?2:5);i++)refuel(f)
      f.intensity=state===3 ? .75 : 1
    }
  }
  // Reproduce a catchment event through the real clock, including stores,
  // fires and traps, with the player safely waiting inside the cabin.
  function afterStorm(ford:boolean){
    applyPreset(env,'storm')
    env.seek(247);env.setHour(6);env.wetness=1
    play.relocate(true)
    day.advance(0,'rest',180)
    env.setWeather('partly')
    if(ford)day.advance(0,'rest',420)
    env.wetness=ford?.46:.86
    if(ford)play.relocate(false,{x:-4.25,z:1.6},Math.PI/2,'crossing')
    else play.relocate(false,{x:0,z:1},.65)
  }
  const scenarios:Record<string,()=>void>={
    'Summer morning':()=>{applyPreset(env,'summer');env.setHour(8);env.temperature=19},
    'Alderwick · Workday':()=>{applyPreset(env,'summer');env.setHour(9);play.relocate(false,{x:352.4,z:981.2},.37,'crossing')},
    'Alderwick · Supper':()=>{applyPreset(env,'summer');env.setHour(19.12);play.relocate(false,{x:354,z:971},.37,'crossing')},
    'Alderwick · Thunderstorm':()=>{applyPreset(env,'storm');play.relocate(false,{x:354,z:971},.37,'crossing')},
    'After the gale · +3 h':()=>afterStorm(false),
    'Receding ford · +10 h':()=>afterStorm(true),
    'Hungry & dehydrated':()=>{applyPreset(env,'summer');body.hunger=90;body.thirst=93},
    'Cold & wet in autumn':()=>{
      applyPreset(env,'mist');env.setWeather('downpour');env.setHour(17.5)
      body.warmth=29;body.wetness=87
    },
    'Exhausted after work':()=>{applyPreset(env,'sunset');body.fatigue=94;body.stamina=0},
    'Winter · clear wood':()=>{
      applyPreset(env,'moon');indoor('fire')
      setFire('hearth',2);body.warmth=46;body.indoorTemp=3
      stores.pack.wood=stores.chest.wood=stores.pile=0
    },
    'Blizzard at the door':()=>{applyPreset(env,'blizzard');body.warmth=53;body.wetness=24},
    'Recovery at the hearth':()=>{
      applyPreset(env,'dusk');indoor('fire');setFire('hearth',4)
      body.warmth=21;body.wetness=83;body.indoorTemp=17;body.health=74
    }
  }
  for(const shop of Object.values(merchants)){
    destinations['Alderwick · '+shop.name]=()=>{
      applyPreset(env,'summer');env.setHour(10)
      play.relocate(false,{x:shop.x,z:shop.z},Math.PI,'crossing')
    }
  }
  for(const key of Object.keys(scenarios))$('scenario').append(new Option(key,key))
  for(const key of Object.keys(destinations))$('locationTest').append(new Option(key,key))
  for(const [key,item] of Object.entries(items))$('spawnItem').append(new Option(item.name,key))
  $('applyScenario').onclick=()=>{
    if(stores.pack.log)return result('Set the log on the block first.')
    const scenario=field('scenario').value
    Object.assign(body,new Survival(),{minutes:body.minutes,insulation:stores.insulation})
    play.relocate(false)
    scenarios[scenario]()
    if(!day.inside)body.indoorTemp=env.temperature+3
    env.speed=.45
    body.stamina=Math.min(body.stamina,body.maxStamina)
    result('Applied · '+scenario)
  }
  $('relocateTest').onclick=()=>{
    const place=field('locationTest').value
    if(stores.pack.log&&(day.away||place!=='Chopping block'))return result('Set down the log before travel.')
    if(place==='My bedroll'&&!day.camps.some(c=>c.bed))return result('The bedroll is packed.')
    result(destinations[place]()||'At '+place)
  }
  $('spawn').onclick=()=>{
    const key=field('spawnItem').value as Item
    if(key==='log'&&stores.round)return result('Split the log on the block first.')
    if(key==='log'&&day.inside)return result('Spawn logs outdoors.')
    if(stores.unique(key)&&stores.pack[key])return result('Already in the pack.')
    if(!stores.room(key))return result('No room in the pack.')
    const trap=key==='snare'||key==='boxTrap'
    const stored=(trap||stores.unique(key))&&day.storage.find(stock=>stock[key]>0)
    if(!stored&&(key==='bedroll'||key==='canvas'))return result('Pack up your camp to recover this gear.')
    if(!stored&&trap)return result('No spare traps. Pack up a set or check the satchel.')
    if(!stored&&key==='gun')return result('No gun in storage.')
    if(!stored&&key==='rod')return result('No rod found in storage.')
    play.cancel(true)
    if(stored)return result(stores.transfer(key,1,false,stored))
    if(isPerishable(key)){
      if(!stores.addFood(key,1,body.minutes))return result('Could not add this food.')
    }else stores.pack[key]++
    result(items[key].name+' × '+stores.pack[key]+' in pack')
  }
  $('applyFire').onclick=()=>{
    play.cancel(true)
    const key=field('fireTest').value
    if(key==='field'&&!day.nearCamp)return result('Move closer to a fire ring.')
    setFire(key==='shelter'||key==='hearth'||key==='field'?key:'camp',Number(field('testFlame').value))
    result('Fire updated.')
  }
  $('restoreWild').onclick=()=>{
    play.cancel(true)
    for(const id of Object.keys(stores.records))delete stores.records[id]
    day.changes.cuts={}
    day.changes.picked={}
    Object.assign(day.woodland,newWoodland(stores.records,body.minutes,day))
    day.woodRevision++
    for(const set of day.line.sets)stores.chest[set.kind]++
    day.line.sets.length=0
    day.fishing={};day.wildlife={};play.hunt.reset()
    play.wild.restore()
    if(day.away){
      play.crossing().wild.restore()
      play.crossing().outer?.supplies.restore()
    }
    result('Resources restored · Placed traps returned to the cabin chest.')
  }
  $('inspectSave').onclick=()=>{
    const box=$('testSave')
    box.hidden=!box.hidden
    if(!box.hidden)box.textContent=save.inspect()
    $('inspectSave').textContent=box.hidden?'Inspect local save':'Hide local save'
  }
  const sliders=stats.map(k=>{
    const input=field('sim-'+k),output=input.nextElementSibling!
    input.oninput=()=>body[k]=input.valueAsNumber
    return ()=>{
      if(!input.matches(':active'))input.valueAsNumber=body[k]
      output.textContent=body[k].toFixed(k==='rate'||k==='insulation'?2:0)
    }
  })
  const flags=['unlimited','invulnerable'] as const
  for(const k of flags)field(k).onchange=()=>body[k]=field(k).checked
  const level=field('sim-level')
  level.oninput=()=>day.reach.level=level.valueAsNumber
  level.onchange=()=>play.events.changed()
  let stamp=-100
  return ()=>{
    if(!details.open||$('panel').hidden||performance.now()-stamp<90)return
    stamp=performance.now()
    if(!level.matches(':active'))level.valueAsNumber=day.reach.level
    level.nextElementSibling!.textContent=Math.round(day.reach.level*100)+'%'
    $('testRiver').textContent=riverState(day.reach.level,day.away&&play.root.position.z<bridgeZ)
    for(const refresh of sliders)refresh()
    for(const k of flags)field(k).checked=body[k]
    const {x,z}=play.root.position
    const pantry=stockReport(day,stores.larder)
    const land=day.changes[day.region]
    const ago=(at:number)=>at?((body.minutes-at)/60).toFixed(1)+' h ago':'—'
    const stream=day.away&&play.crossing().outer?.stream
    const locals=stream&&Math.abs(x-350)<82&&Math.abs(z-972)<82?play.crossing().outer?.residents()??[]:[]
    $('diagnosis').textContent=[
      ...locals.filter(a=>a.visible&&Math.hypot(x-a.x,z-a.z)<10).map(a=>a.name+' · '+a.trade+' · '+a.action),
      ...(stream?['Tiles '+stream.count+' · Built '+stream.built+' · Peak attach '+stream.maxUpload.toFixed(1)+' ms · Altitude '+Math.round(play.root.position.y)+' m']:[]),
      [body.thermal,body.danger].filter(Boolean).join(' · '),
      'Max stamina '+Math.round(body.maxStamina)+' · Speed ×'+body.speedFactor.toFixed(2),
      'Air '+Math.round(day.air.temperature)+'°C · Interior '+Math.round(body.indoorTemp)+'°C',
      'Field camps '+day.camps.length+' · Dropped loads '+day.drops.length+(day.nearCamp?' · Ring '+Math.ceil(day.nearCamp.fire.fuel)+' min':''),
      'Rain pools '+Math.round(land.pools*100)+'% · Soil '+Math.round(land.soak*100)+'%',
      'Gale '+ago(land.gale?.at??0)+' · Soaking rain '+ago(land.flush),
      'River deposits '+ago(day.changes.banks.left)+' · Recent cuts '+Object.keys(day.changes.cuts).length,
      'Uncut windfalls · Woods '+windfallSites.filter(s=>s.region==='home'&&day.woodland.falls[s.id]?.stage==='fallen').length+
        ' · High Water '+windfallSites.filter(s=>s.region==='crossing'&&day.woodland.falls[s.id]?.stage==='fallen').length,
      'Larder '+pantry.ready+' ready · '+pantry.raw+' raw · '+pantry.days.toFixed(1)+' days',
      'Load '+stores.weight+' / '+stores.capacity+' kg',
      'Fuel (min) · Hearth '+Math.ceil(body.hearth.fuel)+' · Camp '+Math.ceil(body.camp.fuel)+' · Shelter '+Math.ceil(day.reach.fire.fuel),
      (day.away?'Crossing':day.inside?'Cabin':'Woods')+' · '+x.toFixed(2)+', '+z.toFixed(2)+' · '+Math.floor(body.minutes)+' min survived'
    ].join('\n')
  }
}
