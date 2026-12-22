import type {Day} from '../survival/day'
import type {Plan} from './roads'
import {radius,walkHeight} from './land'

// Sample the climb once on selection. The clock advances on the same
// stride at either playback speed. Allow for a burden and current condition,
// but a worsening storm, fatigue or a ford can still change the arrival.
export function estimate(path:Plan,day:Day){
  let cost=path.distance
  for(let i=1;i<path.line.length;i++){
    const [x,z]=path.line[i-1],[u,v]=path.line[i]
    if(radius(x,z)<120)continue
    const d=Math.hypot(u-x,v-z)
    if(!d)continue
    const n=Math.ceil(d/3),step=d/n
    let h=walkHeight(x,z)
    for(let k=1;k<=n;k++){
      const y=walkHeight(x+(u-x)*k/n,z+(v-z)*k/n)
      cost+=Math.hypot(step,y-h)*(1+.49*Math.max(0,y-h)/step)-step
      h=y
    }
  }
  const rate=2.25*day.stores.slow*day.body.speedFactor*(day.stores.pack.log?.85:1)
  return Math.max(1,Math.round(cost*(day.env.speed||.45)/rate))
}
