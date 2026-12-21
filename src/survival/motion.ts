import {Group} from 'three'
import type {Environment} from '../environment'
import {attachments} from '../animation/attachment'
import {rise} from '../animation/base'
import {Director,sample} from '../animation/director'
import * as gestures from '../animation/gestures'
import * as axe from '../animation/axe'
import * as timber from '../animation/timber'
import * as cooking from '../animation/cooking'
import * as meals from '../animation/meals'
import * as warmth from '../animation/warmth'
import * as rest from '../animation/rest'
import {ease,grips,keys,lerp,point} from '../animation/motion'
import {solve,type Rig} from '../animation/rig'
import {pose,type Clip,type Pose,type Request} from '../animation/types'
import type {Survival} from './sim'
import * as angling from './angling'

export type Carry='log'|'firewood'|'axe'|'rod'
const stand:Clip={id:'stand',name:'Stand',stance:'stand',category:'Postures',duration:3.7}
const families=[gestures,axe,timber,cooking,meals,warmth,rest,angling]
const clips=[stand,...families.flatMap(f=>f.actions)]
// Stay on the support through the accelerated interval. Use the same
// authored transfers as the library for the approach and recovery.
for(const from of ['bench','edge','sit'] as const){
  clips.push({id:'settled-'+from,name:'Seated',category:'Rest',stance:from,duration:3.8,
    sample(p,t){
      p.body[0]+=.028*Math.sin(t*Math.PI*2)
      p.head[1]+=.13*Math.sin(t*Math.PI*2)
    }})
  clips.push({id:'leave-'+from,name:'Rise',category:'Rest',stance:from,duration:from==='sit'?3.5:2.5,
    sample(p,t){rise(p,from,t)}})
}
const props=Object.assign({},...families.map(f=>f.props))
const loads:Record<Carry,Clip>={
  log:clips.find(c=>c.id==='shoulder-log')!,
  firewood:clips.find(c=>c.id==='carry-firewood')!,
  axe:clips.find(c=>c.id==='axe-walk')!,
  rod:angling.carry
}
const stack=clips.find(c=>c.id==='stack-firewood')!
clips.push({...stack,id:'take-firewood',name:'Retrieve firewood',
  events:[{name:'Take',at:.31}],breaks:[.03,.29,.91],
  sample(p,t,request){stack.sample!(p,1-t,request)}})

// The same contacts in reverse bring the load down from the shoulder.
// The ground owns the object again only after the release cue.
const lift=clips.find(c=>c.id==='lift-log')!,sticks=clips.find(c=>c.id==='pick-branches')!
clips.push({...lift,id:'lower-log',events:[{at:.57,name:'Release'}],
  sample(p,t,r){lift.sample!(p,1-t,r);shoulder(p,1-t)}})
clips.push({...sticks,id:'lower-sticks',events:[{at:.63,name:'Release'}],
  sample(p,t,r){sticks.sample!(p,1-t,r)}})
for(const lower of [false,true]){
  clips.push({...lift,id:lower?'lower-wood':'lift-wood',events:[{at:lower?.57:.43,name:lower?'Release':'Take'}],
    sample(p,t,r){
      lift.sample!(p,lower?1-t:t,r)
      const wood=p.props[0]
      wood.id='wood-armful'
      wood.pos[1]-=.05
      wood.r=[-.226,0,-.12];wood.l=[.226,0,-.12]
    }})
}
// Set the pegs and draw the line taut, or reverse the work to strike camp.
clips.push({id:'camp-lash',name:'Make camp',category:'Rest',stance:'kneel',duration:3.7,
  sample(p,t){
    const pull=ease((t-.39)/.24)-ease((t-.7)/.26)
    const lean=ease(t/.22)-ease((t-.69)/.31)
    p.body=[.26+lean*.64-pull*.43,.13*lean-.39*pull,-.1*pull]
    p.head=[.32-lean*.15,.08,.04]
    p.right=keys(t,[0,[-.27,.59,.31]],[.23,[-.18,.125,.57]],[.4,[.06,.137,.56]],
      [.64,[-.36,.56,.32]],[.86,[-.17,.24,.54]],[1,[-.27,.59,.31]])
    p.left=keys(t,[0,[.21,.595,.35]],[.22,[.22,.196,.61]],[.64,[.13,.205,.55]],[1,[.21,.595,.35]])
  }})
const scenery=new Set(['bed','bench','bedroll','rest-wool','rest-pillow','camp','fire-lick','fire-brand',
  'wood-block','wood-rick','felledBlock','brushLimb','hemlock','notch','shallows','foragePatch',
  'forageEarth','forageBramble','forageBough','forageLimb','forageRows','cookTable'])

/** Shared between the static splitting block, the placing action and the
 * strike. Origin is on the underside of the round, .433 m above the ground. */
export function placedRound(){
  const item=new Group()
  axe.props.roundWood(item)
  return item
}
props['wood-round']=(group:Group)=>{
  const round=placedRound()
  round.rotation.z=-Math.PI/2
  round.position.x=-.295/2
  group.add(round)
}

// The lifting study ends with the log at waist height. Roll it onto
// the shoulder during recovery so it matches the first loaded walking pose.
function shoulder(p:Pose,t:number){
  if(t<.72)return
  const log=p.props.find(v=>v.id==='wood-log')!
  const k=ease((t-.72)/.28)
  const target=point(p.pelvis,p.body,[-.263,.588,-.038])
  log.pos=keys(t,[.72,log.pos],[.89,[-.277,1.465,.281]],[1,target])
  log.rot=lerp(log.rot,[.054,-Math.PI/2,0],k)
  log.r=lerp(log.r!,[.365,-.067,.106],k)
  const support=point(log.pos,log.rot,log.l!)
  log.l=undefined
  p.left=lerp(support,[.334,.812,.152],ease((t-.845)/.155))
  p.head[2]-=.164*k
  p.elbowR=[-.87,-1,.25]
  grips(p)
}

// World props own their state until their transfer cue. Include held items
// and effects, never the duplicate lab scenery or its permanent fire.
function liveProps(p:Pose,t:number,clip:string){
  if(clip==='lift-log')shoulder(p,t)
  let n=0
  for(const item of p.props){
    const {id,key}=item
    if((clip==='lower-log'||clip==='lower-wood')&&t>=.57||clip==='lower-sticks'&&t>=.63)continue
    if(scenery.has(id)||key.startsWith('camp-spark'))continue
    if(id==='wood-billet'&&(clip==='take-firewood'?t<.31:t>=.69))continue
    if(id==='roundWood'&&t>=.578)continue
    if(id==='wood-round'){
      // The block in the forest is lower than the one in the timber study.
      const drop=(.54+.414/2-.433-.295/2)*ease((t-.09)/.44)*(1-ease((t-.63)/.15))
      p.right[1]-=drop;p.left[1]-=drop
      if(t>=.53)continue
      item.pos[1]-=drop
    }
    p.props[n++]=item
  }
  p.props.length=n
}

/** The live gait and authored clips share the same bones. Never blend root
 * translation or yaw here – those belong to the movement controller. */
export function motions(player:Rig){
  const director=new Director(clips)
  const attach=attachments(player.root,props)
  const empty=pose()
  const joints=[player.pelvis,player.body,player.head,player.tail,player.bag,
    ...player.legs.flatMap(l=>[l.hip,l.knee,l.heel,l.shoulder,l.elbow,l.wrist])]
  const memory=joints.map(j=>({j,p:j.position.clone(),q:j.quaternion.clone()}))
  let fade=0,idle=0,cooldown=0,sequence=0,stride=0
  let mode:'gait'|'reaction'|'action'|'carry'='gait'
  let load:Carry|undefined
  let duration=1
  let lastTug=0

  function transition(){
    for(const {j,p,q} of memory){
      p.copy(j.position)
      q.copy(j.quaternion)
    }
    fade=1
  }
  function gait(){
    // Gait replaces only hinge flexion. Remove residual twist, shoulder
    // extensions and changes to the satchel from the articulated solver.
    player.bag.position.set(.194,.139,-.108)
    for(const l of player.legs){
      l.shoulder.position.set(l.side*.23,.432,-.012)
      l.knee.quaternion.identity()
      l.elbow.quaternion.identity()
      l.wrist.quaternion.identity()
      l.relaxed.visible=true
      l.closed.visible=false
      if(l.fist)l.fist.visible=false
    }
  }
  function reset(){
    mode='gait'
    load=undefined
    director.playing=false
    attach(empty)
    gait()
    fade=idle=cooldown=sequence=stride=lastTug=0
  }
  function reaction(s:Survival,e:Environment,inside:boolean){
    if(!inside&&e.snowfall>.18&&sequence%4===2)return 'cold-brush'
    if(!inside&&e.wind>.36&&sequence%3===1)return 'cold-hunch'
    if(sequence%3===2)return 'cold-rub'
    return s.warmth<24?'cold-severe':'cold-mild'
  }
  function start(request:Request){
    if(mode!=='action'&&mode!=='reaction')director.start({action:'stand'},0)
    const repetitions=request.repetitions??1
    director.start({...request,repetitions},.23)
    duration=Math.min(request.duration??Infinity,repetitions*director.clip.duration)
    mode='action'
    fade=idle=0
  }
  function cancel(){
    if(mode!=='action')return
    // Replace the request immediately. Even cancellation from inside a cue
    // callback must prevent other same-frame cues or completion rewards.
    director.start({action:'stand'},0)
    director.playing=false
    mode='gait'
    transition()
    attach(empty)
  }
  function carry(item:Carry,dt:number,speed:number){
    // Keep the actual distance-driven boot plants and slope correction. Only
    // replace the upper body and grips with the library's carrying pose.
    const clip=loads[item]
    const walking=speed>.08
    stride=(stride+dt*speed/(item==='firewood'?1.16:1.52))%1
    const p=sample(clip,stride,{action:clip.id,posture:walking?clip.stance:'stand'})
    const offset=player.pelvis.position.y-p.pelvis[1]
    player.pelvis.position.toArray(p.pelvis)
    for(const leg of player.legs){
      const right=leg.side<0
      const foot=right?p.footR:p.footL,boot=right?p.bootR:p.bootL
      foot[0]=leg.side*.108;foot[1]=leg.y;foot[2]=leg.forward
      boot[0]=leg.pitch;boot[1]=0;boot[2]=leg.roll
    }
    p.right[1]+=offset;p.left[1]+=offset
    for(const prop of p.props)prop.pos[1]+=offset
    solve(player,p)
    attach(p)
  }
  function update(dt:number,vx:number,vz:number,ground:(x:number,z:number)=>number,s:Survival,e:Environment,
      inside=false,item?:Carry,waterOffset=0,tug=0){
    const speed=Math.hypot(vx,vz)
    const cold=!item&&s.warmth<53&&speed<.05
    idle=cold&&mode!=='action'?idle+dt:0
    cooldown=Math.max(0,cooldown-dt)
    if(mode==='action'&&!director.playing||mode==='reaction'&&(!cold||!director.playing)||mode==='carry'&&item!==load){
      transition()
      mode='gait'
      attach(empty)
      cooldown=3+s.warmth*.22
    }
    if(mode==='gait'&&idle>1.4&&!cooldown){
      transition()
      director.start({action:reaction(s,e,inside),repetitions:1},0)
      sequence++
      mode='reaction'
    }
    if(mode==='action'||mode==='reaction'){
      director.advance(dt)
      const p=director.read()
      const t=director.time/director.clip.duration
      liveProps(p,t,director.clip.id)
      if(director.clip.category==='Fishing'&&director.clip.id!=='fish-clean'){
        if(director.clip.id!=='fish-bite')lastTug=tug
        angling.onBank(p,t,director.clip.id,waterOffset,lastTug)
      }
      // Match the slope of the felled timber until its weight leaves the ground.
      const liftTime=director.clip.id==='lower-log'?1-t:t
      if((director.clip.id==='lift-log'||director.clip.id==='lower-log'&&t<.57)&&liftTime<.72){
        const log=p.props.find(v=>v.id==='wood-log')!
        const {position,rotation}=player.root
        const x=Math.cos(rotation.y),z=Math.sin(rotation.y)
        const cx=position.x+z*.48,cz=position.z+x*.48
        const contact=1-ease((liftTime-.43)/.29)
        log.pos[1]+=contact*(ground(cx,cz)-position.y)
        log.rot[2]+=contact*Math.atan2(ground(cx+.7*x,cz-.7*z)-ground(cx-.7*x,cz+.7*z),1.4)
        grips(p)
      }
      solve(player,p)
      attach(p)
    }else {
      if(fade>0||mode==='carry')gait()
      player.update(dt,vx,vz,ground)
      if(item){
        load=item
        mode='carry'
        carry(item,dt,speed)
      }
    }
    if(fade>0){
      fade=Math.max(0,fade-dt/.25)
      const weight=ease(fade)
      for(const {j,p,q} of memory){
        j.position.lerp(p,weight)
        j.quaternion.slerp(q,weight)
      }
      // During the short return to carrying, the pose above has already
      // moved the hand away from the sampled travelling grip.
      if(mode==='carry'&&load==='rod'){
        const rod=player.root.children.find(v=>v.name==='stowed-rod')!
        player.root.worldToLocal(player.legs[0].grip.getWorldPosition(rod.position))
      }
    }
  }
  return {update,reset,start,cancel,
    get playing(){return mode==='action'&&director.playing},
    get rate(){return director.speed/duration},
    get progress(){return mode==='action'?(director.cycle*director.clip.duration+director.time)/duration:0}
  }
}
