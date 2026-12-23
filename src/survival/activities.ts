import {bankChoice} from '../changing/banks'
import {isMerchant,merchants} from './merchants'
import {barter} from './barter'
import {lineChoices,frameChoices} from './furwork'
import {reloadGun} from './hunt'
import type {Day} from './day'
import {assessJourney,trailMinutes,type JourneyWarning} from './journey'
import {canCook,ignite,extinguish,refuel,type Work} from './sim'
import {castChoice} from './fishing'
import {cleanTrout,cookingOptions} from './provisions'
import {food,isPerishable,type Food,type Item} from './supplies'
import {campChoices,fieldCut,takeLoad} from './fieldwork'
import type {Site} from './sites'

export const subjects={
  trade:'Pine Bank',larder:'Larder',run:'Hare run',hideFrame:'Hide frame',tracks:'Tracks',carcass:'Fallen game',animal:'Wildlife',fish:'Fishing bank',bundle:'Set down',haul:'Carried log',journey:'High Water',bed:'Bed',bench:'Bench',fire:'Fire',door:'Cabin',exit:'Cabin door',water:'Running water',
  block:'Chopping block',pile:'Woodpile',rack:'Wood rack',chest:'Storage chest',tree:'Standing deadwood',windfall:'Windfall',
  branches:'Fallen branches',berries:'Berry bush',mushrooms:'Chanterelles',trunk:'Fallen spruce',log:'Log'
}

const meals:Record<Food,string>={
  bread:'eat-bread',berries:'eat-berries',mushrooms:'eat-chanterelles',
  dried:'eat-strips',driedHare:'eat-strips',driedBerries:'eat-dried-berries',driedMushrooms:'eat-chanterelles',
  cooked:'eat-stew',roastHare:'eat-stew',roastTrout:'eat-fillet',smoked:'eat-fillet'
}

export interface Choice {
  id:string
  name:string
  reason?:string
  clip?:string
  cue?:string
  timed?:boolean
  speed?:number
  repeats?:number
  minutes?:number
  work?:Work
  rackSize?:number
  warning?:JourneyWarning
  riskHome?:boolean
  height?:number
  effect?:()=>string
}
type Hooks={wild?:(site:Site)=>Choice[],harvest:(site:Site)=>void|boolean,enter:(inside:boolean)=>void,open:(screen:'sleep'|'chest')=>void}
export function activities(day:Day,hooks:Hooks){
  const {body,stores}=day
  const tool=(id:Item,label:string)=>stores.pack[id]?undefined:'Bring '+label
  const room=(item:Item,n=1)=>stores.room(item,n)?undefined:'Make room in your satchel'
  const labor=()=>body.canWork?undefined:'Catch your breath'
  function meal(item:Food):Choice{
    const f=food[item]
    const clip=meals[item]
    return {id:item,name:'Eat '+f.name.toLowerCase(),clip,
      cue:clip==='eat-stew'?'taste':'bite',speed:1.3,reason:!stores.pack[item]?'None left':undefined,
      effect:()=>{
        if(!stores.pack[item])return 'None left'
        if(isPerishable(item)){
          if(!stores.removeFood(item,1))return 'None left'
        }else stores.pack[item]--
        body.eat(f.nutrition,f.water)
        return f.name+' eaten'
      }}
  }
  function sip():Choice{
    return {id:'canteen',name:'Drink',clip:'drink-canteen',cue:'sip',speed:1.3,
      reason:tool('canteen','your canteen')||(!day.water?'Empty canteen':undefined),
      effect:()=>day.drink()?'Drank from the canteen':'Empty canteen'}
  }
  function sleep(minutes:number,outside=!day.inside):Choice{
    return {id:'sleep',name:'Sleeping',clip:outside?'rest-bedroll':'rest-bed',minutes,work:'sleep',
      repeats:Math.max(1,Math.ceil(minutes/360)),reason:body.danger||undefined,effect:()=>!outside?'You wake in the cabin':day.inBedroll?'You wake in camp':day.inTavern?'You wake at the Moon':'You wake by the river'}
  }
  function choices(site:Site,view:'nearby'|'menu'='nearby'):Choice[]{
    const {kind}=site,{pack}=stores,fire=site.camp?.fire??day.fire
    const axe=tool('axe','your axe')||labor()
    const hit=()=>hooks.harvest(site)
    if(kind==='haul')return [{id:'drop',name:'Set down log'}]
    const cache:Choice={id:'chest',name:'Open camp cache',effect:()=>{hooks.open('chest');return ''}}
    if(pack.log&&kind!=='block')return []
    if(kind==='branches'){
      const salvage=bankChoice(day,site)
      if(salvage)return [salvage]
    }
    switch(kind){
      case 'trade':return isMerchant(site.id)?
        [{id:'market',name:merchants[site.id].name}]:barter(day)
      case 'run':return lineChoices(day,site.run!)
      case 'hideFrame':return frameChoices(day)
      case 'tracks':case 'carcass':case 'animal':return hooks.wild?.(site)??[]
      case 'fish':return [castChoice(day,site),...pack.trout?[cleanTrout(day)]:[]]
      case 'bundle':return takeLoad(day,site.drop!)
      case 'journey':{
        const minutes=trailMinutes(day)
        const destination=day.away?'Return to cabin woods':'Walk to High Water'
        const forecast=view==='menu'?assessJourney(day,minutes):undefined
        const warning=forecast?.risks.length?forecast:undefined
        const riskHome=!!warning&&day.away&&site.id==='return'
        const name=riskHome?'Risk the walk home':warning?destination:destination+' · '+minutes+' min'
        return [{id:'travel',name,work:'walk',minutes,warning,riskHome,
          reason:!riskHome&&body.danger||undefined}]
      }
      case 'door':case 'exit':return [{id:kind,name:kind==='door'?'Enter cabin':'Step outside',effect:()=>{hooks.enter(kind==='door');return ''}}]
      case 'bench':return [{id:'rest',name:'Sit · 30 min',work:'rest',clip:'rest-bench',minutes:30,effect:()=>'You rested for a while'}]
      case 'bed':return [
        {id:'bed',name:'Sleep',effect:()=>{hooks.open('sleep');return ''}},
        {id:'rest',name:'Rest · 1 hour',work:'rest',clip:day.inside?'rest-edge':'rest-fire',minutes:60,effect:()=>'You rested for an hour'},
        ...site.camp?[cache,...campChoices(day,site.camp)]:[]]
      case 'larder':return [{id:'larder',name:'Open larder',effect:()=>{hooks.open('chest');return ''}}]
      case 'chest':return [{id:'chest',name:day.away?'Open cache':'Open chest',effect:()=>{hooks.open('chest');return ''}}]
      case 'water':return [
        {id:'water',name:'Drink',clip:'drink-stream',cue:'sip',speed:1.25,effect:()=>{day.drink(true);return 'Drank fresh water'}},
        {id:'fill',name:'Fill canteen',clip:'fill-canteen',cue:'lift',reason:tool('canteen','your canteen')||(!stores.fits(.25*(3-day.water))?'Make room in your satchel':undefined),
          effect:()=>{day.fill();return 'Canteen filled · Untreated'}}]
      case 'tree':return [{id:'chop',name:'Chop',clip:'chop',work:'labor',cue:'wood-impact',minutes:2,reason:axe,
        effect:()=>{hit();return site.disabled?'Timber falling':''}}]
      case 'windfall':return [{id:'limb',name:'Trim spruce',clip:'trim',cue:'wood-impact',height:.328,
        repeats:3,work:'labor',minutes:7,timed:true,reason:tool('hatchet','your hatchet')||labor(),
        effect:()=>hit()===false?'Timber already cut':'One log · Carry it or split it here'}]
      case 'trunk':return [{id:'buck',name:'Cut into logs',clip:'trim',cue:'wood-impact',work:'labor',minutes:4,height:.41,
        reason:tool('hatchet','your hatchet')||labor(),effect:()=>{hit();return 'Cut two logs'}}]
      case 'log':return [{id:'log',name:'Lift log',clip:'lift-log',work:'labor',cue:'Lift off',reason:labor()||room('log')||(stores.round?'Split the wood on the block first':undefined),
        effect:()=>{if(hit()===false)return 'Log unavailable';pack.log=1;return 'Carry to a block or set it down'}},fieldCut(day,hit)]
      case 'block':
        if(stores.round)return [{id:'split',name:'Split firewood',clip:'split',cue:'wood-impact',work:'labor',minutes:4,reason:axe||(!stores.fits(stores.amount('log'))?'Lighten your pack first':undefined),
          effect:()=>{
            // 7 billets (8.75 kg) plus a stick and a curl of dry bark (.25 kg).
            stores.round=false;pack.wood+=7;pack.branches++;pack.tinder++
            return 'Seven pieces of firewood, kindling and tinder'
          }}]
        return [{id:'place',name:'Place log',reason:pack.log?undefined:'Bring a log',clip:'place-round',cue:'Set down',
          effect:()=>{stores.round=true;pack.log=0;return 'Log on the block'}}]
      case 'berries':case 'branches':case 'mushrooms':{
        const branch=kind==='branches',again=site.afterRain,n=branch?3:again?1:2
        return [{id:kind,name:branch?'Gather kindling':again?'Gather new growth':'Gather',clip:branch?'pick-branches':kind==='berries'?'pick-berries':'pick-mushroom',
          cue:branch?'Lift fork':'pluck',reason:branch&&!stores.fits(n*stores.amount(kind)+stores.amount('tinder'))?'Make room in your satchel':room(kind,n),
          effect:()=>{
            if(site.disabled||site.afterRain!==again)return 'Nothing left to gather'
            if(branch){pack.branches+=n;pack.tinder++}
            else if(!stores.addFood(kind,n,body.minutes))return 'Make room in your pack'
            hit()
            if(again)return 'Gathered fresh chanterelles after rain'
            return branch?'Gathered 3 sticks and dry tinder':'Gathered '+n+' '+food[kind].name.toLowerCase()
          }}]
      }
      case 'rack':case 'pile':{
        const amount=kind==='rack'?stores.chest.wood:stores.pile
        const change=(n:number)=>{
          pack.wood-=n
          if(kind==='rack')stores.chest.wood+=n
          else stores.pile+=n
        }
        const n=Math.min(pack.wood,4)
        return [{id:'take',name:'Take firewood · '+amount,clip:'take-firewood',cue:'Take',reason:amount?room('wood'):'Empty',
          effect:()=>{change(-1);return 'Took a piece of firewood'}},
          {id:'store',name:'Stack firewood'+(n?' · '+n:''),clip:'stack-firewood',cue:'Release',reason:n?undefined:'Bring firewood',
            effect:()=>{change(n);return 'Stored '+n+' pieces of firewood'}}]
      }
      case 'fire':{
        const options:Choice[]=[]
        if(!fire.fuel)options.push({id:'light',name:'Light fire',clip:'fire-flint',cue:'catch',
          reason:tool('steel','flint and steel')||(!pack.tinder||!pack.branches?'Gather branches for tinder and sticks':undefined),
          effect:()=>{
            if(!ignite(fire))return ''
            pack.tinder--;pack.branches--;return 'The kindling catches'
          }})
        if(fire.fuel||fire.embers){
          options.push({id:'fuel',name:fire.fuel?'Add firewood':'Rekindle embers',clip:'fire-log',cue:'log-lands',
            reason:!pack.wood?'Bring firewood':fire.fuel>600?'Fire is full':undefined,
            effect:()=>{if(!refuel(fire))return 'No more fuel needed';pack.wood--;return 'Firewood added'}})
        }
        if(fire.fuel){
          const weak=canCook(fire)?undefined:'Build up the fire'
          options.push(
            {id:'warm',name:'Warm hands · 20 min',work:'warm',clip:'fire-palms',minutes:20,effect:()=>'You warmed your hands'},
            ...pack.trout?[cleanTrout(day)]:[],
            ...cookingOptions(day,fire),
            {id:'boil',name:'Boil water · 10 min',work:'idle',clip:'cook-stir',minutes:10,cue:'scrape rim',
              reason:weak||tool('pot','a cooking pot')||tool('canteen','your canteen')||(!day.water?'Fill your canteen':day.boiled?'Water already boiled':undefined),
              effect:()=>{day.boiled=true;return 'Water boiled'}},
            {id:'sit',name:'Sit by fire · 30 min',work:'rest',clip:'fire-sit',minutes:30,effect:()=>'You rested beside the fire'})
        }
        if(fire.fuel||fire.embers)options.push({id:'out',name:'Extinguish',clip:'fire-stir',cue:'roll-brand',effect:()=>{extinguish(fire);return 'Fire extinguished'}})
        if(site.camp){
          if(fire.fuel&&pack.branches)options.push({id:'sticks',name:'Feed sticks',clip:'fire-kindling',cue:'sticks-land',
            reason:fire.fuel>700?'Fire is full':undefined,effect:()=>{
              if(!fire.fuel||!pack.branches)return 'The fire went out'
              pack.branches--;fire.fuel+=18
              return 'Added kindling'
            }})
          if(!site.camp.bed)options.push(cache,...campChoices(day,site.camp))
        }
        return options
      }
    }
  }
  return {meal,sip,sleep,choices,reload:()=>reloadGun(day),clean:()=>cleanTrout(day)}
}
