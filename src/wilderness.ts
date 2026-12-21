// Authored stands fold into each other. Negative space is sampled independently
// of species, so a gap in the canopy doesn't require a painted trail.
import {openViews} from './sightlines'
import {bank,ground,landmarks,marsh,riverWidth,riverX,rng,shallowFord,slope,smooth,waterLevel} from './land'
import type {Tree} from './trees'
import type {Rock} from './rocks'
import type {Circle} from './region'

export const wildPlaces={
  'Old pines':[-70,-8], 'Burn scar':[-67,68], 'Birch hollow':[-51,-62],
  'Glade':[-81,20], 'Granite crown':[75,43], 'Black spruce':[64,-56]
}
const {abs,min,max,hypot,sin,cos}=Math
function patch(x:number,z:number,cx:number,cz:number,rx:number,rz:number){
  return smooth(1.2,.38,((x-cx)/rx)**2+((z-cz)/rz)**2)
}
export function expand(trees:Tree[],circles:Circle[],stones:Rock[],ripples:Rock[]){
  const random=rng(767199)
  const sites=Object.values({...landmarks,...wildPlaces})
  const reserved=(x:number,z:number,r:number)=>sites.some(([cx,cz])=>(cx-x)**2+(cz-z)**2<r*r)
  const near=new Map<number,Tree[]>()
  const key=(x:number,z:number)=>Math.floor(x/6)+64*Math.floor(z/6)
  function register(t:Tree){
    // Store neighbours against the candidate cell, once, at build time.
    const k=key(t.x,t.z)
    for(let i=-1;i<=1;i++)for(let j=-64;j<=64;j+=64){
      const bin=k+i+j
      if(!near.has(bin))near.set(bin,[])
      near.get(bin)!.push(t)
    }
  }
  // Retain the designed central groves. Feather them into the larger stands.
  for(let i=trees.length-1;i>=0;i--){
    const t=trees[i],distance=max(abs(t.x),abs(t.z))
    if(distance>48||distance>34&&(bank(t.x,t.z)<.78||reserved(t.x,t.z,2))){
      trees.splice(i,1);circles.splice(i,1)
    }else register(t)
  }
  for(let i=stones.length-1;i>=0;i--){
    const s=stones[i]
    if(shallowFord(s.x,s.z)||reserved(s.x,s.z,s.rx+.47)&&max(abs(s.x),abs(s.z))>44)stones.splice(i,1)
  }
  const outcrops:Rock[]=[]
  function stone(x:number,z:number,r:number,h:number,wet=false){
    if(shallowFord(x,z)||reserved(x,z,r+.88))return
    if(near.get(key(x,z))?.some(t=>hypot(t.x-x,t.z-z)<r+.35))return
    const rock={x,z,y:ground(x,z)-.04,h,rx:r,rz:r*(.48+random()*.48),seed:stones.length+1120,wet}
    if(wet&&rock.y+h>waterLevel(x,z))ripples.push(rock)
    stones.push(rock);outcrops.push(rock)
  }
  // Fracture belts run across the eastern granite and around the old burn.
  for(const [cx,cz,length,angle,height] of [
    [72,47,21,-.5,2.5],[83,36,15,-.42,1.85],[53,61,12,-.57,1.4],[80,66,11,.25,1],
    [-56,-14,14,-.7,1.18],[-84,-29,15,.3,1.75],[-45,-41,8,.7,1.46],[-73,61,17,-.55,2],
    [47,-65,18,.8,1.5],[-23,-77,14,.65,1.2],[27,-84,7,-.63,1],[58,-7,12,.3,1.64],
    [-46,76,11,.46,1.2],[-80,11,12,.9,1.25],[38,82,13,.46,1.7]
  ]){
    for(let j=0;j<length*1.85;j++){
      const d=(random()-.5)*length,x=cx+cos(angle)*d+random()*2,z=cz+sin(angle)*d+random()*2
      if(bank(x,z)<.55)continue
      const r=.16+random()**2*1.74
      stone(x,z,r,r*(.28+height*random()*.8))
    }
  }
  for(let i=0;i<290;i++){
    const z=(random()<.5?-1:1)*(45+random()*55)
    const x=riverX(z)+(random()<.5?-1:1)*(riverWidth(z)-1.15+random()*2.4)
    const r=.12+.95*random()**3
    stone(x,z,r,r*(.6+random()*.5),true)
  }
  for(let i=0;i<15200;i++){
    const x=random()*236-118,z=random()*236-118
    const distance=max(abs(x),abs(z))
    if(distance<43||bank(x,z)<.76||reserved(x,z,1.68))continue
    const ancient=patch(x,z,-70,-8,35,27)
    const black=patch(x,z,66,-58,34,39)
    const fire=patch(x,z,-67,69,32,25)
    const birch=patch(x,z,-51,-63,35,26)
    const bare=max(patch(x,z,-81,20,11,9),patch(x,z,76,43,15,12),patch(x,z,35,-56,9,7),patch(x,z,-34,85,13,10))
    const wet=marsh(x,z)
    const band=sin(x*.22+z*.13)+.7*cos(x*.36-z*.19)+.32*sin(x*.8+z*.47)
    if(bare+wet*.68+band*.12>.74||slope(x,z)>1.11)continue
    const thick=max(ancient,black)
    const spacing=distance>105?4.6:Math.max(2.42,3.55+.61*band+1.75*fire-.71*thick+wet*2)
    if(near.get(key(x,z))?.some(t=>(t.x-x)**2+(t.z-z)**2<spacing**2))continue
    if(outcrops.some(t=>abs(t.x-x)<t.rx+.37&&abs(t.z-z)<t.rz+.37))continue
    const roll=random()
    const kind=roll<.065+.55*fire?'snag':roll<.18+birch*.57+wet*.29-thick*.11?'birch':
      roll<.27+birch*.54+wet*.19-thick*.21?'aspen':roll<.6+ancient*.29-black*.32?'pine':'fir'
    const mature=(kind==='pine'||kind==='fir')&&random()<.032+ancient*.16
    const height=mature?16+random()*6:random()<.16?2+random()*4:min(15,7+random()*6+2*thick-2*fire-3*wet)
    const t={x,z,y:ground(x,z)-.08,kind,height,seed:Math.floor(random()*1600000)} as Tree
    trees.push(t);register(t);circles.push({x,z,r:height*(kind==='pine'?.021:.018)})
  }

  openViews(trees,ground,[
    [-81,21,5.6],[-67,68,3.7],[-51,-62,3.2],[-70,-8,2.7],[64,-56,2.5],
    [-27,1,2.8],[-10,10,2.8],[7,-7,2.8],[27,-4,3.1]
  ])
}
