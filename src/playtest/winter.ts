import type {Choice} from '../survival/activities'
import type {Day} from '../survival/day'
import type {Position,Site} from '../survival/sites'
import {stock} from '../survival/barter'
import {hideStand} from '../survival/runs'
import {frameChoices} from '../survival/furwork'

interface Tasks {
  walk(point:Position):void
  enter():void
  doWork(c?:Choice):boolean
  use(kind:Site['kind'],id:string):boolean
}

// Sequences of ordinary actions shared by all profiles. The policy in run.ts
// decides when a player can afford the walk, the pack space and the time.
export function winterTasks(d:Day,{enter,walk,doWork,use}:Tasks,expedition:boolean,extraTrap:boolean){
  const {body:b,stores:s}=d,{chest,pack:p}=s
  // No free kit or food. This visit uses the normal cabin, trapline and
  // trader stocks. Pack space for field cutting matters more than a spare rod.
  function gear(frozen:boolean){
    enter()
    if(p.rod&&frozen)s.transfer('rod',1,true)
    if(!expedition){
      for(const k of ['canvas','bedroll'] as const)if(p[k])s.transfer(k,1,true)
    }
    if(!p.gun&&chest.gun)s.transfer('gun',1,false)
    if(p.gun&&chest.shot)s.transfer('shot',chest.shot,false)
    if(!p.snare&&chest.snare)s.transfer('snare',chest.snare,false)
    if(extraTrap&&chest.boxTrap)s.transfer('boxTrap',1,false)
    d.advance(6/d.env.speed,'idle')
    return !!p.gun
  }
  function trade(){
    enter()
    const old=p.shot
    for(const item of ['pelt','hide'] as const){
      const count=Math.min(item==='pelt'?4:2,chest[item])
      if(count)s.transfer(item,count,false)
    }
    walk({x:-84,z:4})
    for(const item of ['hide','pelt'] as const){
      const price=item==='hide'?4:2
      while(p[item]&&stock(d).shot>=price){
        if(!use('trade','trade-'+item))break
      }
    }
    return p.shot>old
  }
  function insulate(){
    enter()
    for(const item of ['hide','pelt'] as const)
      if(!p[item]&&chest[item]&&!p[item==='hide'?'leather':'fur'])s.transfer(item,1,false)
    walk(hideStand)
    const job=d.line.rack?'finishHide':p.leather&&p.fur?'sewLining':
      !p.leather&&p.hide?'prepareHide':'preparePelt'
    if(!doWork(frameChoices(d).find(c=>c.id===job)))return false
    if(p.lining&&!s.equipped.lining){
      s.equip('lining')
      b.insulation=s.insulation
    }
    return true
  }
  function tend(target:number){
    if(!d.nearCamp){
      enter()
      for(const item of ['wood','tinder','branches'] as const)
        if(!p[item]&&chest[item])s.transfer(item,1,false)
    }
    if(!d.fire.fuel&&!use('fire',d.fire.embers&&p.wood?'fuel':'light'))return false
    while(d.fire.fuel<target){
      if(!p.wood&&d.inside&&chest.wood)s.transfer('wood',1,false)
      if(!p.wood||!use('fire','fuel'))break
    }
    return !!d.fire.fuel
  }
  return {gear,trade,insulate,tend}
}
