import {build} from './tile'

// One request in flight. Return ownership of the typed arrays without
// cloning a forest's worth of vertex data on the main thread.
self.onmessage=({data:{i,j}})=>{
  const tile=build(i,j)
  const arrays=[tile.pos,tile.normal,tile.relief,tile.cover,...Object.values(tile.brush),...Object.values(tile.stone)]
  if(tile.field)arrays.push(tile.field)
  self.postMessage(tile,{transfer:arrays.map(a=>a.buffer)})
}
