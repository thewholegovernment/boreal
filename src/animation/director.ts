import type {Clip,Pose,Request,V} from './types'
import {pose} from './types'
import {base} from './base'
import {blend,clamp,ease,grips,put,point} from './motion'

export function sample(clip:Clip,t:number,request:Request={action:clip.id}):Pose {
  const p=pose()
  t=clamp(t)
  base(p,request.posture??clip.stance,t)
  clip.sample?.(p,t,request)
  const gear=request.equipment
  grips(p)
  if(gear==='None')p.props=p.props.filter(x=>!x.r&&!x.l)
  else if(gear&&gear!=='Auto'&&!p.props.some(x=>x.id===gear)){
    p.props=p.props.filter(x=>!x.r&&!x.l&&x.id!==gear)
    if(gear==='satchel')put(p,gear,[p.pelvis[0]-.24,p.pelvis[1]+.11,p.pelvis[2]],[0,-1.4,0])
    else if(gear==='crate')put(p,gear,[0,p.pelvis[1]+.12,p.pelvis[2]+.42],[0,0,0],[-.28,0,0],[.28,0,0])
    else if(gear==='stick'){
      const hand=p.right
      const y=Math.max(.933,hand[1])
      put(p,gear,[hand[0],y,hand[2]],[0,0,0],[0,hand[1]-y,0])
    }else {
      // Clearance checks for alternate kit preserve the original right-hand path.
      const axe=gear==='axe'||gear==='hatchet'
      const grip:V=axe?[0,gear==='axe'?-.396:-.26,-.164]:gear==='mess-cup'?[-.121,-.068,.064]:[0,0,0]
      const rot:V=axe?[.5,0,.11]:gear==='mess-cup'?[0,-1.6,0]:[0,0,0]
      const d=point([0,0,0],rot,grip)
      put(p,gear,[p.right[0]-d[0],p.right[1]-d[1],p.right[2]-d[2]],rot,grip)
    }
  }
  grips(p)
  return p
}

// All timing here is in seconds. Cue locations and authoring curves use
// normalized time so a change in speed cannot skip a contact.
export class Director {
  time=0
  cycle=0
  speed=1
  playing=true
  loop=true
  event=''
  private previous?:Pose
  private fade=0
  private interrupt=false
  private finished=false
  private request:Request
  clip:Clip
  constructor(readonly clips:Clip[]){
    this.clip=clips[0];this.request={action:this.clip.id}
  }
  start(request:Request,transition=.22){
    const clip=this.clips.find(c=>c.id===request.action)
    if(!clip)throw Error('Unknown animation '+request.action)
    this.previous=transition>0?this.read():undefined
    this.fade=Math.max(0,transition)
    this.clip=clip;this.request=request
    this.speed=request.speed??1
    this.loop=(request.repetitions??0)>1||clip.mode!=='once'
    this.seek(0);this.playing=true
    this.fade=transition
  }
  seek(seconds:number){
    this.time=Math.max(0,Math.min(seconds,this.clip.duration))
    this.cycle=0;this.interrupt=false;this.finished=false;this.fade=0
    this.event=''
    for(const cue of this.clip.events??[])if(cue.at*this.clip.duration<=this.time)this.event=cue.name
  }
  read(){
    const p=sample(this.clip,this.time/this.clip.duration,this.request)
    if(this.previous&&this.fade>0){
      const k=ease(this.time/this.fade)
      if(k<1){
        blend(p,this.previous,k)
        // Keep shared props registered to the hands throughout a transfer.
        for(const item of p.props){
          if(!this.previous.props.some(old=>old.key===item.key&&old.id===item.id)){
            const grip=item.r??item.l
            if(!grip)continue
            const hand=item.r?p.right:p.left
            const anchor=point(item.pos,item.rot,grip)
            for(let i=0;i<3;i++)item.pos[i]+=hand[i]-anchor[i]
          }
        }
        grips(p)
      }else this.previous=undefined
    }
    return p
  }
  stop(){this.interrupt=true}
  advance(dt:number){
    if(!this.playing||dt<=0||this.speed<=0)return
    const {duration,events,breaks}=this.clip,req=this.request
    if(req.interruptWhen?.())this.interrupt=true
    let remain=dt*this.speed
    const repetitions=req.repetitions??(this.loop?Infinity:1)
    const limit=req.duration??Infinity
    while(remain>0){
      const start=this.time
      const safe=this.interrupt?(breaks?.find(at=>at*duration>start)??1)*duration:duration
      const end=Math.min(start+remain,safe,limit-this.cycle*duration)
      this.time=end
      for(const cue of events??[]){
        const at=cue.at*duration
        if((at>start||at===0&&start===0)&&at<=end){
          this.event=cue.name;req.onEvent?.(cue,this.cycle)
          if(req!==this.request)return
        }
      }
      if(this.interrupt&&end>=safe||end+this.cycle*duration>=limit||end===duration&&(this.cycle+1>=repetitions||!this.loop)){
        this.playing=false
        if(!this.finished){
          this.finished=true
          req.onComplete?.(this.interrupt?'interrupted':'finished')
        }
        return
      }
      if(end<duration)break
      remain-=end-start
      this.cycle++;this.time=0
    }
  }
}
