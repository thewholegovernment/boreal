import {patches,snags} from '../crossing/land'
import {harvests,radius} from '../high/land'
import type {Day} from '../survival/day'
import type {Site} from '../survival/sites'
import {windfallSites} from '../survival/windfallSites'

const brush=patches.filter(([kind])=>kind==='branches').map(([,x,z,id])=>({x,z,id}))
const falls=windfallSites.filter(site=>site.region==='home')

// Only observed wood belongs in a player's map. Revisit the gap to learn
// about a new fall. The game clock, not the planner, replenishes these sites.
export function woodland(d:Day,sight:number,miss:()=>boolean){
  const {stores:s,woodland:w}=d
  const field=new Map<string,Site>()
  function observeHome(known:Map<string,Site>){
    const here=d.observer!
    for(const {x,z,id:windfall} of falls){
      if(Math.abs(here.x-x)>sight||Math.hypot(x-here.x,z-here.z)>sight)continue
      const id='fall-'+windfall,fall=w.falls[windfall]
      if(fall&&fall.stage!=='spent'&&!known.has(id)&&!miss())
        known.set(id,{kind:'windfall',id,x,z,windfall})
    }
  }
  // Query the same 24 m cells as the game for kindling or camp fuel.
  function observeTrail(timber=false){
    const brushNeeded=s.pack.tinder<2||s.pack.branches<2
    if(!brushNeeded&&!timber)return
    const here=d.observer!
    function see(kind:'tree'|'branches',serial:number,x:number,z:number){
      if(Math.hypot(x-here.x,z-here.z)>sight)return
      const id=kind+'-'+serial
      if(!s.records[id]&&!field.has(id)&&!miss())field.set(id,{kind,id,x,z})
    }
    const r=radius(here.x,here.z)
    if(r<140){
      if(brushNeeded)for(const {id,x,z} of brush)see('branches',id,x,z)
      if(timber)for(const [,id,x,z] of snags)see('tree',id,x,z)
    }
    if(r<110)return
    for(let i=Math.floor((here.x-sight)/24);i<=Math.floor((here.x+sight)/24);i++)
      for(let j=Math.floor((here.z-sight)/24);j<=Math.floor((here.z+sight)/24);j++)
        for(const [kind,id,x,z] of harvests(i,j))
          if(kind==='branches'&&brushNeeded||kind==='tree'&&timber)see(kind,id,x,z)
  }
  // Match resources.hit without creating scenery or animations in a worker.
  function harvest(t:Site){
    if(t.windfall!==undefined){
      const fall=w.falls[t.windfall]
      if(fall?.stage!==(t.kind==='windfall'?'fallen':'log'))return false
      fall.stage=t.kind==='windfall'?'log':'spent'
      fall.at=Math.floor(d.body.minutes)
      return true
    }
    s.records[t.id]=1
    if(t.kind==='branches'){
      const serial=Number(t.id.slice('branches-'.length))
      // Streamed patches have no brush renewal ledger.
      if(serial<100000)w.brush[serial]=Math.floor(d.body.minutes)
    }
    return true
  }
  return {field,observeHome,observeTrail,harvest}
}
