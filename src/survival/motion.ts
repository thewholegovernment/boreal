import type {Environment} from '../environment'
import {attachments} from '../animation/attachment'
import {Director} from '../animation/director'
import {actions,props} from '../animation/gestures'
import {ease} from '../animation/motion'
import {solve,type Rig} from '../animation/rig'
import {pose} from '../animation/types'
import type {Survival} from './sim'

/** The live gait and authored clips share the same bones. Never blend root
 * translation or yaw here – those belong to the movement controller. */
export function motions(player:Rig){
  const director=new Director(actions)
  const attach=attachments(player.root,props)
  const empty=pose()
  const joints=[player.pelvis,player.body,player.head,player.tail,player.bag,
    ...player.legs.flatMap(l=>[l.hip,l.knee,l.heel,l.shoulder,l.elbow,l.wrist])]
  const memory=joints.map(j=>({j,p:j.position.clone(),q:j.quaternion.clone()}))
  let fade=0,active=false,idle=0,cooldown=0,sequence=0

  function transition(){
    for(const {j,p,q} of memory){
      p.copy(j.position)
      q.copy(j.quaternion)
    }
    fade=1
  }
  function release(){
    attach(empty)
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
    active=false
  }
  function reset(){
    release()
    fade=idle=cooldown=sequence=0
  }
  function reaction(s:Survival,e:Environment){
    if(e.snowfall>.18&&sequence%4===2)return 'cold-brush'
    if(e.wind>.36&&sequence%3===1)return 'cold-hunch'
    if(sequence%3===2)return 'cold-rub'
    return s.warmth<24?'cold-severe':'cold-mild'
  }

  function update(dt:number,vx:number,vz:number,ground:(x:number,z:number)=>number,s:Survival,e:Environment){
    const cold=s.warmth<53&&Math.hypot(vx,vz)<.05
    idle=cold?idle+dt:0
    cooldown=Math.max(0,cooldown-dt)
    if(active&&(!cold||!director.playing)){
      transition()
      release()
      cooldown=3+s.warmth*.22
    }
    if(!active&&idle>1.4&&!cooldown){
      transition()
      director.start({action:reaction(s,e),repetitions:1},0)
      sequence++
      active=true
    }
    if(active){
      director.advance(dt)
      const p=director.read()
      solve(player,p)
      attach(p)
    }else {
      if(fade>0)release()
      player.update(dt,vx,vz,ground)
    }
    if(fade>0){
      fade=Math.max(0,fade-dt/.25)
      const weight=ease(fade)
      for(const {j,p,q} of memory){
        j.position.lerp(p,weight)
        j.quaternion.slerp(q,weight)
      }
    }
  }
  return {update,reset}
}
