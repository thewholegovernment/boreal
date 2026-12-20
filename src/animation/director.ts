import type {Clip,Pose,Request} from './types'
import {pose} from './types'
import {base} from './base'
import {blend,clamp,ease,grips,point} from './motion'
import {equip} from './equipment'

export function sample(clip:Clip,t:number,request:Request={action:clip.id}):Pose {
  const p=pose()
  t=clamp(t)
  base(p,request.posture??clip.stance,t)
  clip.sample?.(p,t,request)
  grips(p)
  if(request.equipment&&request.equipment!=='Auto')equip(p,request.equipment)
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
    this.clip=clip;this.request=request
    this.speed=request.speed??1
    this.loop=(request.repetitions??0)>1||clip.mode!=='once'
    this.seek(0);this.playing=true
    this.fade=Math.max(0,Math.min(transition,clip.duration))
  }
  seek(seconds:number){
    this.time=Math.max(0,Math.min(seconds,this.clip.duration))
    this.cycle=0;this.interrupt=false;this.finished=false;this.fade=0
    this.event=''
    for(const cue of this.clip.events??[])if(cue.at*this.clip.duration<=this.time)this.event=cue.name
  }
  read(){
    const p=sample(this.clip,this.time/this.clip.duration,this.request)
    if(this.previous&&this.fade>0&&!this.cycle){
      const k=ease(this.time/this.fade)
      if(k<1){
        blend(p,this.previous,k)
        // Keep shared props registered to the hands throughout a transfer.
        for(const item of p.props){
          if(!item.r&&!item.l)continue
          // A second hand moving onto a carried tool is free until contact.
          // Pinning it immediately would pull both the tool and hand sideways.
          if(item.r&&item.l){
            const old=this.previous.props.find(prev=>prev.id===item.id&&prev.key===item.key)
            if(!old?.l)item.l=undefined
            else if(!old.r)item.r=undefined
          }
          // Pivot about the interpolated grip, even if the model's origin
          // is at the far end of a tool. Share residuals between both arms.
          const r=item.r&&point(item.pos,item.rot,item.r)
          const l=item.l&&point(item.pos,item.rot,item.l)
          for(let i=0;i<3;i++){
            const deltaR=r?p.right[i]-r[i]:0
            const deltaL=l?p.left[i]-l[i]:0
            item.pos[i]+=(deltaR+deltaL)/(r&&l?2:1)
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
    if(!Number.isFinite(remain))throw new RangeError('Nonfinite animation step')
    const repetitions=req.repetitions??(this.loop?Infinity:1)
    const limit=req.duration??Infinity
    while(remain>0){
      const start=this.time
      const safe=this.interrupt?(breaks?.find(at=>at*duration>start)??1)*duration:duration
      const deadline=Math.max(0,limit-this.cycle*duration)
      const end=Math.min(start+remain,safe,deadline)
      this.time=end
      for(const cue of events??[]){
        const at=cue.at*duration
        if((at>start||at===0&&start===0)&&at<=end){
          this.event=cue.name;req.onEvent?.(cue,this.cycle)
          if(req!==this.request)return
        }
      }
      if(this.interrupt&&end>=safe||end>=deadline||end===duration&&(this.cycle+1>=repetitions||!this.loop)){
        this.playing=false
        if(!this.finished){
          this.finished=true
          req.onComplete?.(this.interrupt?'interrupted':'finished')
        }
        return
      }
      if(end<duration)break
      remain-=end-start
      this.cycle++;this.time=0;this.previous=undefined
    }
  }
}
