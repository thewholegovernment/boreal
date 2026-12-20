import {$,message} from '../input'
import {bank,onBridge} from '../land'
import type {Day} from './day'
import {canCook} from './sim'

export function fieldKit(day:Day,position:{x:number,z:number}){
  const kit=document.createElement('div')
  kit.id='kit'
  kit.innerHTML='<button id="drink">Drink</button><button id="fill">Fill canteen</button><button id="boil">Boil water</button><button id="rest">Rest 30m</button><button id="sleep">Sleep 8h</button><button id="morning">Sleep to dawn</button>'
  $('tasks').after(kit)
  const readout=document.createElement('div')
  readout.id='readout'
  kit.before(readout)
  const s=day.body
  function advance(work:'rest'|'sleep',minutes:number){
    day.advance(0,work,minutes)
    message(s.danger||'You feel rested')
  }
  $('rest').onclick=()=>advance('rest',30)
  $('sleep').onclick=()=>advance('sleep',480)
  $('morning').onclick=()=>advance('sleep',day.morning)
  const nearWater=()=>!onBridge(position.x,position.z)&&bank(position.x,position.z)<1.35
  $('drink').onclick=()=>{if(!day.drink(nearWater()))message('Empty canteen')}
  $('fill').onclick=()=>day.fill()
  $('boil').onclick=()=>{
    if(day.advance(0,'warm',10)>=9.99&&canCook(day.fire))day.boiled=true
  }
  const end=document.createElement('div')
  end.id='end';end.hidden=true
  end.innerHTML='<h1>Winter takes its toll</h1><p></p><button>Begin again</button>'
  end.querySelector('button')!.onclick=()=>location.reload()
  kit.after(end)
  return ()=>{
    if(s.cause){
      end.hidden=false
      end.querySelector('p')!.textContent=s.cause+' · Survived '+Math.floor(s.minutes/60)+' hours'
    }
    const text='Day '+day.days+' · '+s.thermal+' · Health '+Math.round(s.health)+' · Stamina '+Math.round(s.stamina)+'\nHunger '+Math.round(s.hunger)+' · Thirst '+Math.round(s.thirst)+' · Fatigue '+Math.round(s.fatigue)
    if(readout.textContent!==text)readout.textContent=text
    $('drink').textContent=nearWater()?'Drink from stream':'Canteen · '+day.water
    $('fill').hidden=!nearWater()
    $('boil').hidden=day.boiled||!day.water||day.fireDistance>2||!canCook(day.fire)
  }
}
