import {actions as tackle} from '../animation/fish'
import {actions as flintlock} from '../animation/reload'
import {actions as needlework} from '../animation/textile'
import * as shop from '../animation/workshop'
import {ease} from '../animation/motion'
import type {Clip} from '../animation/types'

// The gun, sewing kit, fishing line and both edged tools are already in
// the field library. The stone is the only new attachment we need.
export const props={'shop-stone':shop.props['shop-stone']}

// Retain the workshop contacts but lift the entire workpiece and the
// moving tool together. Director resolves the hands from their grips after
// this pass. One request, one completion, no rewards on individual strokes.
function field(item:string,library:Clip[],source:string,seconds:number,passes=1):Clip{
  const study=library.find(c=>c.id===source)!
  const axe=source==='shop-axe'
  return {
    id:'care-'+item,name:study.name,category:'Field care',stance:'stand',mode:'once',duration:seconds,
    sample(p,t,request){
      study.sample!(p,t===1?1:t*passes%1,request)
      const lowered=1-ease(t/.086)+ease((t-.9)/.1)
      const dy=(axe?.179:.416)-lowered*.098,dz=axe?-.124:.136
      if(axe){
        // Brace the haft across the waist instead of leaning over a bench.
        p.body[0]-=.155
        p.head[0]+=.11
      }
      let n=0
      for(const part of p.props){
        if(part.id==='bench'||part.id==='shop-bench'||part.id==='tailKit')continue
        if(part.id==='axe'&&item==='hatchet'){
          part.id=part.key='hatchet'
          part.l=[0,-.278,-.164]
        }
        part.pos[1]+=dy
        part.pos[2]+=dz
        p.props[n++]=part
      }
      p.props.length=n
      if(p.target){p.target[1]+=dy;p.target[2]+=dz}
    }
  }
}

export const actions=[
  field('axe',shop.actions,'shop-axe',5.14,2),
  field('hatchet',shop.actions,'shop-axe',4.57,2),
  field('knife',shop.actions,'shop-knife',4.31,2),
  field('coat',needlework,'tail-repair',4.24),
  field('rod',tackle,'fish-tie',3.4),
  field('gun',flintlock,'gun-maintain',5.92)
]
