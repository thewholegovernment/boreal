import {canCook,type Fire} from './sim'
import type {Day} from './day'
import type {Choice} from './activities'

// Transform the oldest portion first. All outputs are lighter than
// their inputs. Time, weather and fire consumption run before transfer.
function prepare(day:Day,input:'trout'|'dressed',output:'dressed'|'roastTrout'|'smoked',n:number,minutes:number){
  const {stores:s,body}=day,{pack}=s
  const old=s.remaining(pack,input,body.minutes)
  const amount=pack[input]
  const reason=!amount?'Bring a trout':old<=minutes+1?'Too close to spoiling':
    pack.log?'Set down your load':undefined
  function effect(){
    if(pack[input]!==amount||!s.removeFish(input,n))return 'The fish spoiled'
    // Capacity was checked when work began. Fishing cannot change the
    // satchel during work, so this is always a reduction in carried mass.
    s.addFish(output,n,body.minutes)
    return output==='dressed'?'Trout cleaned · Roast or smoke it at a fire':
      output==='roastTrout'?'Trout roasted':'Smoked trout × '+n+' · Keeps for 12 days'
  }
  return {reason,effect,minutes}
}

export function cleanTrout(day:Day):Choice{
  const work=prepare(day,'trout','dressed',1,5)
  return {id:'clean',name:'Clean trout · 5 min',clip:'fish-clean',work:'idle',...work,
    reason:!day.stores.pack.knife?'Bring a hunting knife':day.wading?'Find dry ground':work.reason}
}

export function cookingOptions(day:Day,fire:Fire):Choice[]{
  const {pack}=day.stores
  const options:Choice[]=[]
  const weak=canCook(fire)?undefined:'Build up the fire'
  const more=weak||(fire.fuel<105?'Add firewood for a long burn':undefined)
  const rack={clip:'fire-stir',work:'idle' as const,repeats:3,speed:1.24,minutes:90}
  if(pack.hare)options.push({id:'roastHareMeat',name:'Roast hare · 15 min',work:'idle',clip:'cook-roast',
    minutes:15,cue:'check roast',reason:weak,effect(){
      if(!pack.hare)return 'Bring hare meat'
      pack.hare--;pack.roastHare++;return 'Hare roasted'
    }})
  if(pack.dressed){
    const roast=prepare(day,'dressed','roastTrout',1,12)
    options.push({id:'roast',name:'Roast trout · 12 min',clip:'roast-trout',work:'idle',cue:'check roast',
      ...roast,reason:weak||roast.reason})
    if(!day.inside){
      const n=Math.min(3,pack.dressed),smoke=prepare(day,'dressed','smoked',n,90)
      options.push({id:'smoke',name:'Smoke trout'+(n>1?' × '+n:'')+' · 90 min',
        ...rack,...smoke,reason:more||smoke.reason})
    }
  }
  if(!day.inside&&pack.raw){
    const n=Math.min(3,pack.raw)
    options.push({id:'dry',name:'Smoke venison'+(n>1?' × '+n:'')+' · 90 min',...rack,
      reason:more||(!pack.knife?'Bring your knife':undefined),effect(){
        if(pack.raw<n)return 'Bring raw venison'
        pack.raw-=n;pack.dried+=n
        return 'Cured venison × '+n
      }})
  }
  return options
}
