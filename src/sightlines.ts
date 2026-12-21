import type {Tree} from './trees'
import {smooth} from './land'

// Thin just the near edge of a clearing at world construction. Leave
// irregular young growth with the full canopy behind. Keep the placement
// seed, trunks and collision radii stable across visits and saved journeys.
export function openViews(trees:Tree[],ground:(x:number,z:number)=>number,views:[number,number,number][]){
  for(const [cx,cz,span] of views){
    const level=ground(cx,cz)
    for(const t of trees){
      const dx=t.x-cx,dz=t.z-cz
      const depth=dx*.407+dz*.914,side=Math.abs(dx*.914-dz*.407)
      if(depth<=0||depth>30||side>span+2.3)continue
      const edge=smooth(span-1,span+2.3,side)
      const limit=level-t.y+depth*.65-.18+(t.seed%7)*.11
      t.height=Math.min(t.height,Math.max(1.55,limit+edge*t.height))
    }
  }
}
