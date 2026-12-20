import * as exertion from './exertion'
import * as lantern from './lantern'
import * as objects from './objects'
import * as gestures from './gestures'
import * as dairy from './dairy'
import * as farm from './farm'
import * as textile from './textile'
import * as workshop from './workshop'
import * as animals from './animals'
import * as fish from './fish'
import * as pelts from './pelts'
import * as traps from './traps'
import * as reload from './reload'
import * as gun from './gun'
import * as rest from './rest'
import * as cooking from './cooking'
import * as meals from './meals'
import * as warmth from './warmth'
import * as timber from './timber'
import * as axe from './axe'
import {rise} from './base'
import {put} from './motion'
import {foundations,type Builder} from './models'
import type {Clip,Stance} from './types'

const names:Record<Stance,string>={
 stand:'Standing idle',walk:'Walk',run:'Run',sneak:'Crouch walk',stalk:'Cautious stalk',
 wade:'Shallow water',snow:'Deep snow',laden:'Heavy load',tired:'Exhausted walk',limp:'Limp',
 crouch:'Crouch',kneel:'One knee',knees:'Both knees',sit:'Ground seat',bench:'Sit on a bench',
 edge:'Bedside',lie:'Lie on the ground',sleep:'Sleep'
}
const gait:Partial<Record<Stance,number>>={walk:.676,run:.592,sneak:1.23,stalk:1.64,wade:1.14,snow:1.36,laden:1.17,tired:1.25,limp:1.05}
const support:Partial<Record<Stance,string>>={bench:'bench',edge:'bed',sleep:'bedroll',snow:'snowbank',wade:'shallows'}
const poses:Clip[]=(Object.keys(names) as Stance[]).map(stance=>({
  id:stance,name:names[stance],stance,category:gait[stance]?'Movement':'Postures',duration:gait[stance]??3.7,
  focus:stance==='lie'||stance==='sleep'?[0,.34,0]:undefined,
  events:gait[stance]?[{at:0,name:'right-step'},{at:stance==='limp'?.372:.5,name:'left-step'}]:[],
  sample(p){
    const id=support[stance]
    if(id)put(p,id,[0,0,id==='bench'||id==='bed'?-.26:0])
    if(stance==='laden')put(p,'crate',[0,p.pelvis[1]+.12,.45],[0,0,0],[-.28,0,0],[.28,0,0])
  }
}))
for(const from of ['sit','bench','edge','lie'] as const){
  poses.push({
    id:'rise-'+from,category:'Postures',name:'Rise from '+({sit:'ground seat',bench:'bench',edge:'bed',lie:'lying down'})[from],
    stance:from,mode:'once',duration:from==='lie'?3.65:2.25,
    events:[{at:.9,name:'standing'}],
    sample(p,t){rise(p,from,t);if(support[from])put(p,support[from]!,[0,0,-.26])}
  })
}
// One registration per family keeps the gallery and live library in sync.
const library:{actions:Clip[],props:Record<string,Builder>}[]=[
  axe,timber,warmth,cooking,meals,rest,
  gun,reload,traps,animals,pelts,fish,
  textile,workshop,farm,dairy,objects,lantern,
  gestures,exertion
]
export const clips:Clip[]=[...poses]
export const models:Record<string,Builder>={...foundations}
for(const family of library){
  clips.push(...family.actions)
  for(const [id,builder] of Object.entries(family.props)){
    if(Object.hasOwn(models,id))throw Error('Duplicate model '+id)
    models[id]=builder
  }
}
export {gear} from './equipment'
