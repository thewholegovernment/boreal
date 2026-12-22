import type {Habitat,Frame} from '../living/frame'
import {pathDistance,rng} from '../land'
import {trail} from '../crossing/land'
import {postRoad} from '../survival/pineRoute'
import {seed} from '../survey/land'
import {windfall} from './stormArt'

// Project one storm record onto the existing local tree sample. The
// chosen limbs belong to their tree, independent of tile or visit order.
export const stormView:Habitat=parent=>{
  let batch:ReturnType<typeof windfall>|undefined
  let trees:Frame['trees']|undefined,last:Frame['day']['changes']['home']['gale']=null
  let oldAge=-1,oldCover=-1,oldDay=-1
  return f=>{
    const d=f.day,gale=d.changes[d.region].gale
    const days=gale?(d.body.minutes-gale.at)/1440:Infinity
    if(!gale||days>=10||days<0){
      if(batch)batch.mesh.visible=false
      trees=undefined
      return
    }
    const age=Math.floor(days*2)*.5
    const cover=Math.round(d.air.snow*6)/6
    if(!f.reset&&trees===f.trees&&last===gale&&oldAge===age&&oldCover===cover&&oldDay===d.env.day)return
    trees=f.trees;last=gale;oldAge=age;oldCover=cover;oldDay=d.env.day
    batch??=windfall(parent)
    batch.begin()
    const wind=gale.bearing*Math.PI/180
    for(const t of trees){
      if((t.x-f.player.x)**2+(t.z-f.player.z)**2>28*28||t.height<2.8)continue
      const id=seed(t.seed,gale.seed),r=rng(id^87316)
      // Gaps through the canopy expose the bordering trees to the wind.
      // Debris in the gaps is also easier to see than tips lost in the duff.
      const stress=r()/(.26+.41*gale.force)
      if(stress>1||r()*6+4<=age)continue
      const rand=rng(id),blow=1.3+rand()*(1.1+gale.force*1.7)
      const angle=wind+(rand()-.5)*1.22
      const x=t.x+Math.sin(angle)*blow,z=t.z-Math.cos(angle)*blow
      if(stress>.37&&!(d.away?trail(x,z)<1.72:pathDistance(x,z)<.74||postRoad(x,z,.66)))continue
      if(f.open(x,z))batch.scatter(f,t,id,wind,gale.force,age,cover,x,z)
    }
    batch.end()
  }
}
