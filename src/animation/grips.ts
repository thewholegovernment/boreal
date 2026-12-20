import * as T from 'three'
import type {Hold,V} from './types'

// The socket origin is the clip's r/l position (it can slide along a haft).
// The mesh bore is +Z toward the index finger. Roll turns the knuckles
// around the shaft from a second, blade-fixed reference. Rake sets the
// diagonal from wrist to grip without tilting the bore. Angles in radians.
function frame(shaft:V,reference:V){
  const z=new T.Vector3(...shaft)
  const y=new T.Vector3(...reference).negate()
  const x=new T.Vector3().crossVectors(y,z)
  const base=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
  return (roll:number,rake:number)=>({
    rake,rotation:base.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,0,roll)))
  })
}

const haft=frame([0,1,0],[0,0,1]) // bit
const knife=frame([0,-1,0],[1,0,0]) // straight spine
const board=frame([0,0,1],[0,-1,0]) // edge down
const carry=haft(.24,.68),honing=haft(-.4,.38)
const split=[haft(.91,.65),haft(-1.08,.65)]
const fell=[haft(.4,.45),haft(-2.33,.67)]
const scrape=[frame([1,0,0],[0,0,1])(1.18,.22),frame([-1,0,0],[0,0,1])(-1.13,.22)]
const skin=knife(1.6,.56)
const holds={
  fine:knife(1.8,.71),portion:knife(.63,.57),carve:knife(.72,.36),
  hone:knife(-.2,.74),whittle:knife(1.57,.69),draw:knife(1.69,.65),tension:knife(1.91,.71)
}
const belt=frame([0,-1,0],[0,0,1])(-.11,.48)
const kitchen=board(1,.56),fillet=board(1.2,.68),sickle=board(.54,.72)

export function socket(id:string,right:boolean,hold?:Hold){
  const i=right?0:1
  switch(id){
    case 'hatchet':return carry
    case 'axe':
      if(hold==='split')return split[i]
      if(hold==='fell')return fell[i]
      return right?carry:honing
    case 'hunting-knife':return hold&&hold in holds?holds[hold as keyof typeof holds]:skin
    case 'obj-knife':return belt
    case 'cookBlade':return kitchen
    case 'fish-knife':return fillet
    case 'farm-sickle':return sickle
    case 'tailFlesher':return scrape[i]
  }
}
