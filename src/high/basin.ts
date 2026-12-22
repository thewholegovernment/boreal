import * as T from 'three'
import type {Tree} from '../trees'
import type {Quality} from '../world'
import type {Day} from '../survival/day'
import type {Site} from '../survival/sites'
import {resources} from '../survival/resources'
import {limit,Stream,tileSource} from '../survey/stream'
import {landscape} from '../survey/view'
import {tile,key} from '../survey/land'
import {floor} from '../crossing/land'
import {build} from './tile'
import {village} from './village'
import {relics} from './relics'
import {waterworks} from './waterworks'
import {bank,fen,track,crossing,harvests,radius,passTerrain} from './land'

const {abs,max,hypot}=Math
const inner=(i:number,j:number)=>i>=-5&&i<5&&j>=-5&&j<5
export function basin(scene:T.Scene,day:Day,p:T.Vector3,open:(x:number,z:number)=>boolean){
  const surface=landscape(scene,limit)
  const source=tileSource(()=>new Worker(new URL('./worker.ts',import.meta.url),{type:'module'}),build)
  const crowns=new Map<number,Tree[]>()
  const stream=new Stream(source.load,t=>{
    const k=key(t.i,t.j),release=surface.attach(t)
    crowns.set(k,t.trees)
    return ()=>{crowns.delete(k);release()}
  },inner)
  const old=relics(scene),river=waterworks(scene)
  let town:ReturnType<typeof village>|undefined
  // Seven cells on each axis at two harvests and up to two logs per site.
  const supplies=resources(scene,open,day.stores.records,[],floor,day.env,{day,region:'crossing'},196)
  let lastI=Infinity,lastJ=Infinity
  const sites:Site[]=[]
  function focus(reset=false,working=false){
    const {x,z}=p
    stream.focus(x,z)
    const i=tile(x),j=tile(z)
    if(!reset&&(working||i===lastI&&j===lastJ))return false
    lastI=i;lastJ=j
    if(!town&&abs(x-350)<148&&abs(z-980)<176)town=village(scene)
    const rows=[]
    for(let a=i-3;a<=i+3;a++)for(let b=j-3;b<=j+3;b++)if(!inner(a,b))rows.push(...harvests(a,b))
    supplies.replace(rows)
    sites.length=0
    sites.push(...supplies.sites,...old.sites,...(town?.sites??[]))
    return true
  }
  function passable(x:number,z:number,level:number){
    if(!passTerrain(x,z,level,p))return false
    if(crossing(x,z))return !town||town.open(x,z)
    if(!stream.clear(x,z)||!old.open(x,z)||!river.open(x,z)||town&&!town.open(x,z))return false
    for(const c of supplies.circles)if(abs(c.x-x)<.6&&(x-c.x)**2+(z-c.z)**2<(c.r+.23)**2)return false
    return true
  }
  function water():Site|undefined{
    const {x,z}=p
    if(crossing(x,z)||bank(x,z)>2.4)return
    // Work in the local shore normal, including islands and the pond chain.
    const yaw=Math.atan2(bank(x-.32,z)-bank(x+.32,z),bank(x,z-.32)-bank(x,z+.32))
    const dx=Math.sin(yaw),dz=Math.cos(yaw)
    for(let t=1.8;t>=-.55;t-=.12){
      const a=x+dx*t,b=z+dz*t
      if(!open(a,b)||bank(a,b)>.86||bank(a+.7*dx,b+.7*dz)>.12)continue
      return {kind:'water',id:'shore',stand:{x:a,z:b,yaw},x:a+.48*dx,z:b+.48*dz}
    }
  }
  return {focus,stream,sites,supplies,passable,water,
    greet:(answer=false)=>town?.greet(p,answer),
    residents:()=>town?.roll()??[],
    trees:()=>Array.from(crowns.values()).flat(),
    roof:(x:number,z:number)=>old.roof(x,z)||!!town?.roof(x,z),
    render(t:number,camera:T.OrthographicCamera,q:Quality,held?:Site){
      const e=day.air
      surface.render(t,p,camera,e,q,day.reach.level)
      supplies.update(t,e,p,held,camera)
      river.render(t,e,day.reach.level)
      old.render(t,p,e,camera)
      town?.render(t,p,e,camera)
    }}
}
export const distant=(p:T.Vector3)=>radius(p.x,p.z)>50
export function slopeSpeed(x:number,z:number,dx:number,dz:number,level:number){
  const l=hypot(dx,dz)
  if(!l)return 1
  const grade=(floor(x+dx*.45/l,z+dz*.45/l)-floor(x,z))/.45
  const mire=fen(x,z)
  const drag=mire>0?mire*(.08+.21*level)*(.31+.69*Math.min(1,track(x,z)/2)):0
  return (1-drag)/(hypot(1,grade)*(1+.49*max(0,grade)))
}
