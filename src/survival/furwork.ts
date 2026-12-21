import type {Day} from './day'
import type {Choice} from './activities'
import type {Site} from './sites'
import {keeps,type Rack,type SetTrap} from './trapline'
import {runs,hideStand,type Run} from './runs'
import {offset} from './camp'

export const frame:Site={id:'hide-frame',kind:'hideFrame',stand:hideStand,...offset(hideStand,0,.602)}
export const waypoints:Site[]=runs.map(run=>({
  kind:'run',id:'run-'+run.id,stand:run,run,...offset(run,0,.62)
}))
export const atRun=(day:Day,run:Run)=>day.line.sets.find(s=>s.run===run.id)
const noRoom='Make room in the satchel'
const knife='Bring your hunting knife'
const occupied='The run is already set'
type Check=()=>string|undefined

// Check both before approaching and after the clock cost. The object in
// the world owns its contents until the hands finish the transfer.
function job(day:Day,id:string,name:string,minutes:number,clip:string,check:Check,
    commit:()=>string,labor=false):Choice{
  let done=false
  return {id,name:name+' · '+minutes+' min',minutes,work:labor?'labor':'idle',timed:true,clip,
    reason:check()||day.body.danger||(labor&&!day.body.canWork?'Catch your breath':undefined),
    effect(){
      if(done)return ''
      const reason=check()
      if(reason)return reason
      done=true
      return commit()
    }}
}

export function lineChoices(day:Day,run:Run):Choice[]{
  const {line,body,stores}=day,{pack}=stores
  const set=atRun(day,run)
  if(!set){
    const place=(kind:SetTrap['kind'])=>{
      const box=kind==='boxTrap',label=box?'Box trap':'Cord snare'
      return job(day,box?'setBox':'setSnare',box?'Set box trap':'Set snare',box?9:6,box?'line-box':'line-snare',
        ()=>atRun(day,run)?occupied:!pack[kind]?'Take the '+label.toLowerCase()+' from storage':undefined,()=>{
          pack[kind]--
          line.sets.push({kind,run:run.id,status:'armed',noted:'set',bait:false,checked:body.minutes,effort:0,caught:-1})
          return label+' set · '+run.name
        })
    }
    const cord=place('snare'),box=place('boxTrap')
    return pack.snare?[cord,box]:[box,cord]
  }
  const current=()=>atRun(day,run)===set?undefined:'The trap has moved'
  const box=set.kind==='boxTrap',suffix=box?'-box':'-snare'
  const note=(entry:SetTrap['noted'])=>{set.noted=entry;set.checked=body.minutes}
  if(set.status==='caught'){
    const minutes=12
    const mass=stores.amount('pelt')+stores.amount('hare')
    const check=()=>current()||(set.status!=='caught'?'No fresh catch':!pack.knife?knife:
      !stores.fits(mass)?noRoom:undefined)
    const take=job(day,'takeCatch','Dress hare',minutes,'line-take'+suffix,check,()=>{
      if(!stores.addFood('hare',1,body.minutes))return noRoom
      pack.pelt++
      set.status='sprung';set.caught=-1;note('taken')
      return 'Hare meat and pelt · Reset or pack the trap'
    })
    if(body.minutes+minutes+1>=set.caught+keeps)take.reason='Too late to dress'
    return [take]
  }
  const packUp=job(day,'packTrap','Pack up',4,'line-pack'+suffix,()=>current()||
    (set.status==='caught'?'Dress the hare first':!stores.room(set.kind)?noRoom:undefined),()=>{
      pack[set.kind]++
      line.sets.splice(line.sets.indexOf(set),1)
      return box?'Box trap packed':'Snare packed'
    })
  if(set.status!=='armed'){
    const reset=job(day,'resetTrap',set.status==='spent'?'Clear and reset':'Reset',5,'line-reset'+suffix,
      ()=>current()||(set.status==='armed'||set.status==='caught'?'Check the trap first':undefined),()=>{
        set.status='armed';set.caught=-1;set.effort=0;note('reset')
        return 'Reset · '+run.name
      })
    return [reset,packUp]
  }
  const check=job(day,'checkTrap','Check trap',2,'line-check'+suffix,()=>current()||
    (set.status!=='armed'?'Look again':undefined),()=>{
      note(set.bait?'baited':'empty')
      const game=day.wildlife[run.id]
      return game&&game.down>=0?'No fresh sign · Give it two days':
        set.bait?'Bait untouched · Still set':'Empty · Still set'
    })
  const options=[check,packUp]
  if(box&&!set.bait){
    const fruit=pack.berries?'berries':'driedBerries'
    const bait=job(day,'baitTrap',pack.berries||!pack.driedBerries?'Bait with berries':'Bait with dried berries',2,'line-bait-box',
      ()=>current()||(set.bait||set.status!=='armed'?'Check the trap first':!pack[fruit]?'Bring fresh or dried berries':undefined),()=>{
        if(!stores.removeFood(fruit,1))return 'No berries left'
        set.bait=true;note('baited')
        return 'Bait placed · Leave the run quiet'
      })
    options.splice(pack[fruit]?0:1,0,bait)
  }
  return options
}

export function frameChoices(day:Day):Choice[]{
  const {line,stores,body}=day,{rack}=line,{pack}=stores
  const sew=job(day,'sewLining','Sew fur lining',48,'sew-lining',
    ()=>!pack.leather||!pack.fur?'Bring buckskin and dressed fur':undefined,()=>{
      pack.fur--;pack.leather--;pack.lining++
      return 'Fur lining sewn · Equip in the satchel'
    })
  if(rack){
    const big=rack.kind==='hide',product=big?'leather':'fur'
    const finish=job(day,'finishHide',big?'Smoke buckskin':'Smoke fur',big?38:23,rack.kind+'-finish',
      ()=>line.rack!==rack?'Frame empty':rack.dry<1?'Drying · '+Math.floor(100*rack.dry)+'%':
        !pack.wood?'Bring one firewood':undefined,()=>{
        line.rack=null;pack.wood--;pack[product]++
        return big?'Buckskin finished':'Fur dressed'
      })
    return [finish,sew]
  }
  const prepare=(kind:Rack['kind'])=>{
    const big=kind==='hide'
    return job(day,big?'prepareHide':'preparePelt',big?'Stretch deer hide':'Stretch hare pelt',
      big?24:14,kind+'-prepare',()=>line.rack?'Frame in use':
        !pack[kind]?(big?'Bring a deer hide':'Bring a hare pelt'):!pack.knife?knife:undefined,()=>{
          pack[kind]--
          line.rack={kind,started:body.minutes,dry:0}
          return big?'Hide stretched · Allow a day to dry':'Pelt stretched · Allow half a day to dry'
        },true)
  }
  return [prepare('hide'),prepare('pelt'),sew].sort((a,b)=>Number(!!a.reason)-Number(!!b.reason))
}
