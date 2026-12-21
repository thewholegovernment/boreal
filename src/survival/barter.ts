import type {Day} from './day'
import type {Choice} from './activities'
import {items,isPerishable} from './supplies'

const week=7*1440
const offers=[
  ['pelt','shot',2],['fur','shot',4],['hide','shot',4],['leather','shot',6],
  ['smoked','bread',2],['driedBerries','bread',1]
] as const

// Restock on elapsed survival time. Reading an offer never changes a save.
export function stock(day:Day){
  const history=day.stores.records
  const left=(history['trade-due']??0)-day.body.minutes
  return left>0?{shot:history['trade-shot'],bread:history['trade-bread'],left}:{shot:12,bread:6,left:0}
}
export function barter(day:Day):Choice[]{
  const {stores:s}=day
  return offers.map(([give,get,n])=>{
    const price=items[give].name
    const goods=n+' '+(get==='shot'?'charges':'hardtack')
    function blocked(){
      if(stock(day)[get]<n)return 'Short of stock'
      if(!s.pack[give])return 'Bring '+price.toLowerCase()
      if(!s.fits(n*s.amount(get)-s.amount(give)))return 'Make room in your satchel'
    }
    return {id:'trade-'+give,name:price+' → '+goods,reason:blocked(),
      clip:'gesture-equipment',cue:'heft',speed:1.25,effect(){
        const reason=blocked()
        if(reason)return reason
        const supply=stock(day)
        if(isPerishable(give)){
          if(!s.removeFood(give,1))return 'Check your provisions'
        }else s.pack[give]--
        s.pack[get]+=n
        supply[get]-=n
        s.records['trade-shot']=supply.shot
        s.records['trade-bread']=supply.bread
        if(!supply.left)s.records['trade-due']=Math.ceil(day.body.minutes)+week
        return 'Received '+goods
      }}
  })
}
