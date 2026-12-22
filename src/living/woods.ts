import * as T from 'three'
import {mix,smooth} from '../land'
import {barkPoint,type Tree} from '../trees'
import {ranges} from '../survival/ranges'
import {recoverable} from '../survival/hunt'
import type {Position} from '../survival/sites'
import type {Animal} from '../survival/wildlife'
import type {Frame,Habitat} from './frame'
import {runner,bird} from './woodsArt'

const {PI,sin,cos,atan2,hypot,min,max,abs}=Math
const tau=PI*2
const dist=(a:Position,b:Position)=>hypot(a.x-b.x,a.z-b.z)
const away=(a:Position,b:Position)=>atan2(a.x-b.x,a.z-b.z)
const turn=(angle:number,goal:number,s:number)=>angle+T.MathUtils.clamp(atan2(sin(goal-angle),cos(goal-angle)),-s,s)
const seed=(tree:Tree)=>(Math.imul(tree.seed,0x5bd1e995)>>>0)
const fair=({day:{air:e}}:Frame)=>e.snowfall<.5&&e.rain<.56&&e.wind<.78
const daylit=(f:Frame)=>fair(f)&&f.day.air.daylight>.52
const alarm=(f:Frame,p:Position,r:number)=>f.shot||dist(p,f.player)<r+(f.chop?6:.61*min(3.4,f.speed))

type Resident='squirrel'|'drummer'|'fox'
// A few familiar dens around the old trailheads. Elsewhere tree serials
// identify repeatable foraging sites independent of the order tiles arrive.
function home(tree:Tree,k:Resident,river:boolean){
  const {x,z}=tree
  if(k==='squirrel')return river?x===-23&&z===-1.3:x===7.8&&z===2.4
  if(k==='drummer')return river?x===-5.8&&z===-3.7:x===2&&z===-5.2
  return river?x===16&&z===3:x===18.7&&z===24.5
}
function habitat(k:Resident){
  let last:readonly Tree[]|undefined,found:Tree[]=[]
  return (f:Frame,avoid:number)=>{
    if(f.trees!==last){
      last=f.trees
      found=f.trees.filter(tree=>{
        if(home(tree,k,f.day.away))return true
        if(tree.height<5||tree.height>20)return false
        const id=seed(tree)
        if(k==='squirrel')return tree.kind!=='snag'&&id%83===17
        if(k==='drummer')return tree.kind!=='fir'&&id%(tree.kind==='snag'?22:149)===9
        return id%373===47
      })
    }
    let best:Tree|undefined,near=22
    for(const tree of found){
      const d=dist(tree,f.player)
      if(d>=near||tree.seed===avoid)continue
      best=tree;near=d
    }
    return best
  }
}

// Probe from the foot of the tree along several radials. The same clear
// line lets a startled animal retrace the route instead of crossing a rock.
function runout(f:Frame,tree:Tree){
  const yaw=home(tree,'squirrel',false)?2.3:
    home(tree,'fox',false)?.65:(seed(tree)%617)*.01
  for(let n=0;n<8;n++){
    const a=yaw+n*2.4,dx=sin(a),dz=cos(a)
    let span=.74
    for(;span<3.6;span+=.24)if(!f.open(tree.x+dx*span,tree.z+dz*span))break
    if(span>2.15)return {a,dx,dz,length:span-.24}
  }
}
function stand(f:Frame,root:T.Group,x:number,z:number,yaw:number,r:number){
  const dx=sin(yaw)*r,dz=cos(yaw)*r
  root.position.set(x,f.height(x,z),z)
  root.rotation.set(atan2(f.height(x-dx,z-dz)-f.height(x+dx,z+dz),2*r),yaw,0,'YXZ')
}

function squirrel(group:T.Group){
  const {root,pose}=runner(group,false),find=habitat('squirrel')
  let tree:Tree|undefined,line:ReturnType<typeof runout>,start=0,flight=0,last=-1,cooldown=0,facing=0
  root.scale.setScalar(1.16)
  const point=new T.Vector3()
  return (f:Frame)=>{
    const {t,dt}=f
    root.visible=false
    if(!tree&&f.day.air.daylight<.1)last=-1
    if(f.reset){tree=undefined;last=-1;cooldown=0}
    if(tree&&dist(f.player,tree)>26)tree=undefined
    if(!tree&&t>=cooldown&&daylit(f)){
      tree=find(f,last)
      if(!tree)return
      line=runout(f,tree)
      if(!line){last=tree.seed;tree=undefined;cooldown=t+2;return}
      start=t;flight=-1;last=-1
    }
    if(!tree||!line)return
    const {a,dx,dz,length}=line
    // Two short hops interrupt a longer interval of scratching at the duff.
    const age=t-start,nibble=.5+.5*sin(6.7*t)
    const hop=age%9.5
    const shift=.82*(smooth(2.45,2.98,hop)-smooth(7.3,7.95,hop))
    if(flight<0){
      const heading=a+PI*smooth(1.98,2.45,hop)*(1-smooth(6.82,7.3,hop))
      stand(f,root,tree.x+dx*(length-shift),tree.z+dz*(length-shift),heading,.115)
      pose(t,hop>=7.3?1.64-shift:shift,smooth(.01,.12,min(shift,.82-shift)),nibble,0)
      if(alarm(f,root.position,3.24)||!daylit(f)){
        flight=0;facing=heading
        line.length-=shift
        f.call('chatter',root.position.x,root.position.z,.78)
      }
    }else{
      flight+=dt
      const travel=max(0,flight-.128)*3.97
      const lift=travel-length+.51
      const curve=smooth(-.32,.24,lift)
      const reach=max(.22,length-travel)
      stand(f,root,tree.x+dx*reach,tree.z+dz*reach,
        mix(facing,a+PI,smooth(0,.127,flight)),.112)
      if(curve>0){
        const up=.22+max(0,lift),around=a+smooth(.8,3.5,up)*2.96
        barkPoint(tree,up,around,point)
        root.position.lerp(point,curve)
        root.rotation.set(mix(root.rotation.x,-PI*.5,curve),around+PI,0,'YXZ')
        if(up>min(tree.height*.76,4.8)){
          last=tree.seed;tree=undefined;cooldown=t+17;return
        }
      }
      pose(t,travel,smooth(.042,.16,flight),0,1)
    }
    root.visible=true
  }
}

// Both corvids and the drummer break contact with their perch before
// spreading their primaries. The launch trajectory stays above rising ground.
function launch(model:ReturnType<typeof bird>){
  const {root,pose}=model,p=root.position
  let age=0,yaw=0,initial=0
  function start(f:Frame,a:number){
    age=0;yaw=a;initial=root.rotation.y
    f.call('wings',p.x,p.z,.6)
  }
  function rise(f:Frame){
    const {dt,t}=f
    age+=dt
    const u=smooth(0,.27,age)
    root.rotation.y=turn(initial,yaw,u*PI)
    root.rotation.x*=1-u
    p.x+=dt*sin(yaw)*(2+5.4*u)
    p.z+=dt*cos(yaw)*(2+5.4*u)
    p.y=max(p.y+dt*(4.2+1.42*u),f.height(p.x,p.z)+smooth(0,.46,age))
    pose(t,smooth(0,.154,age),0,0)
    return age<4.8
  }
  return {start,rise}
}
function drummer(group:T.Group){
  const model=bird(group,true),{root,pose}=model,flight=launch(model)
  root.scale.setScalar(1.12)
  const find=habitat('drummer')
  let tree:Tree|undefined,airborne=false,next=0,hit=-1,azimuth=0,base=0,cooldown=0,last=-1
  return (f:Frame)=>{
    const {t}=f
    root.visible=false
    if(f.reset){tree=undefined;airborne=false;cooldown=0;last=-1}
    if(!tree&&f.day.air.daylight<.1)last=-1
    if(airborne){
      root.visible=airborne=flight.rise(f)
      return
    }
    if(tree&&dist(f.player,tree)>27)tree=undefined
    if(!tree&&t>=cooldown&&daylit(f)){
      tree=find(f,last)
      if(!tree)return
      azimuth=seed(tree)%2===0?-.55:1.33
      base=home(tree,'drummer',false)?1.35:min(tree.height*.222,2.017)
      next=t+1.06+(seed(tree)%107)*.017
      hit=-1;last=-1
    }
    if(!tree)return
    root.visible=true
    const cycle=hit<0?1:t-hit
    const peek=smooth(1,2.4,cycle)*sin(t*1.55)
    const thump=cycle<.62?(1-cos(cycle*tau*6/.62))*.5:0
    const bearing=azimuth+.071*peek
    barkPoint(tree,base+.04*peek,bearing,root.position)
    root.rotation.y=bearing+PI
    pose(t,0,thump,peek*.65)
    if(alarm(f,tree,2.6)||!daylit(f)){
      flight.start(f,bearing);airborne=true
      cooldown=t+30;last=tree.seed;tree=undefined
    }else if(t>=next){
      hit=t
      next=t+15.3+(seed(tree)%83)*.17+4.52*sin(t)
      f.call('knock',tree.x,tree.z)
    }
  }
}

// A fox noses around a verge, stops to listen, then bolts away. Only look
// ahead locally. These are fleeting encounters rather than hunting targets.
function fox(group:T.Group){
  const {root,pose}=runner(group,true),p=root.position,find=habitat('fox')
  let den:Tree|undefined,at=0,last=-1,cooldown=0,flee=-1
  let yaw=0,speed=0,mileage=0,heading=0,steer=0
  function direction(f:Frame,goal:number){
    // Check the shoulders too so the nose never leads the body into a rock.
    for(let i=0;i<11;i++){
      const a=goal+(i%2?-1:1)*Math.ceil(i/2)*.556,dx=sin(a),dz=cos(a)
      if(f.open(p.x+dx*1.15,p.z+dz*1.15)&&f.open(p.x+dx*.56-dz*.12,p.z+dz*.56+dx*.12)&&
         f.open(p.x+dx*.56+dz*.12,p.z+dz*.56-dx*.12))return a
    }
  }
  return (f:Frame)=>{
    const {day,t,dt}=f,e=day.air
    root.visible=false
    if(f.reset){den=undefined;last=-1;cooldown=0}
    if(!den&&e.daylight<.04)last=-1
    if(den&&(dist(p,f.player)>25||dist(den,p)>44)){
      last=den.seed;den=undefined;cooldown=t+34
    }
    if(!den&&t>=cooldown&&fair(f)&&e.daylight>.06){
      den=find(f,last)
      if(!den)return
      const line=runout(f,den)
      // During the middle of the day only the quieter dens are active.
      if(!line||abs(e.hour-12)<2.9&&seed(den)%3!==0&&!home(den,'fox',day.away)){
        last=den.seed;den=undefined;cooldown=t+8;return
      }
      heading=yaw=line.a-.64
      p.set(den.x+line.dx*line.length,0,den.z+line.dz*line.length)
      at=t;speed=mileage=steer=0;flee=-1
    }
    if(!den)return
    const range=dist(p,f.player),age=t-at
    if(flee<0&&(alarm(f,p,5.4)||!fair(f)||e.daylight<.03)){
      flee=t+(f.shot?0:.24);steer=0
      f.call('rustle',p.x,p.z,.79)
    }
    const running=flee>=0&&t>=flee
    const watch=flee>=0||range<8.4
    const walk=!watch&&age%7.62>4.75
    let v=running?4.72:walk?.91:0
    if(v>0&&t>=steer){
      const goal=running?away(p,f.player):dist(den,p)>4.3?away(den,p):heading+.39*sin(age*2.7)
      const clear=direction(f,goal)
      if(clear===undefined)v=0
      else{heading=clear;steer=t+(running?.105:.42)}
    }
    if(!running&&watch)heading=away(f.player,p)
    yaw=turn(yaw,heading,dt*(running?10:3.4))
    speed=mix(speed,v*max(0,cos(yaw-heading)),min(1,dt*(running?8:5)))
    if(speed>.01){
      const step=speed*dt,dx=sin(yaw),dz=cos(yaw)
      const x=p.x+dx*step,z=p.z+dz*step
      if(f.open(x+dx*.47,z+dz*.47)&&f.open(x,z)){
        mileage+=step;p.x=x;p.z=z
      }else speed=steer=0
    }
    stand(f,root,p.x,p.z,yaw,.27)
    const sniff=watch?0:(1-smooth(.03,.8,speed))*smooth(-.73,.36,sin(age*1.41))
    pose(t,mileage,min(1,speed/.76),sniff,watch?1:0)
    root.visible=true
  }
}

// A scavenger gives a second cue when returning to a kill. The existing
// animal record owns both location and lifetime; birds never change yields.
function crow(group:T.Group){
  const model=bird(group,false),{root,pose}=model,flight=launch(model)
  const p=root.position
  let meal:Animal|undefined,airborne=false,next=0,at=0,cooldown=0
  let bearing=0,radius=0
  function choose(f:Frame){
    const {day,player}=f
    for(const r of ranges){
      if(r.region!==day.region)continue
      const a=day.wildlife[r.id]
      if(!a||!recoverable(a,day.body.minutes)||day.body.minutes-a.down<2)continue
      const distance=dist(a,player)
      if(distance>21||distance<4.7)continue
      radius=r.species==='deer'?.84:.44
      for(let j=0;j<6;j++){
        bearing=a.yaw+PI*.5+PI*j/3
        if(f.open(a.x+sin(bearing)*radius,a.z+cos(bearing)*radius))return a
      }
    }
  }
  return (f:Frame)=>{
    const {t}=f
    root.visible=false
    if(f.reset){meal=undefined;airborne=false;cooldown=0}
    if(airborne){
      root.visible=airborne=flight.rise(f)
      return
    }
    if(meal&&dist(f.player,p)>27)meal=undefined
    if(!meal&&t>=cooldown&&daylit(f)){
      meal=choose(f)
      if(!meal){cooldown=t+.86;return}
      at=f.reset?t:t+1.64;next=at+1.27
    }
    if(!meal)return
    const glide=smooth(0,2.5,max(0,at-t))
    const phase=max(0,t-at)%6.1
    const hop=smooth(2.26,2.57,phase)-smooth(5.68,5.97,phase)
    const yaw=bearing+hop*.41
    const approach=radius+glide*11
    stand(f,root,meal.x+sin(yaw)*approach,meal.z+cos(yaw)*approach,yaw+PI,.15)
    p.y+=sin(PI*hop)*.114+glide*7
    const peck=phase<2.9?0:smooth(-.38,.83,sin((phase-3.11)*7.3))*(1-smooth(5,5.55,phase))
    const spread=smooth(0,.28,at-t)
    pose(t,spread,peck,(1-spread)*(1-peck)*.78*sin(t*2.34))
    root.visible=true
    if(!recoverable(meal,f.day.body.minutes)||alarm(f,meal,3.88)||!daylit(f)){
      flight.start(f,away(p,f.player));airborne=true;meal=undefined;cooldown=t+31
    }else if(t>=next){
      f.call('crow',p.x,p.z);next=t+18.3
    }
  }
}

export const woodsLife:Habitat=group=>{
  const updates=[squirrel(group),drummer(group),fox(group),crow(group)]
  return f=>{for(const update of updates)update(f)}
}
