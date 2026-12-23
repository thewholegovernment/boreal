import {options,trial} from './config'
import {simulate} from './run'
self.onmessage=({data})=>{
  const c=options(data)
  for(let i=0;i<c.players;i++)postMessage(simulate(trial(c,i)))
}
