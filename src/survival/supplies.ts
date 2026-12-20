export const food={
  berries:{name:'Wild berries',nutrition:10,water:8},
  mushrooms:{name:'Chanterelles',nutrition:12,water:3},
  bread:{name:'Hardtack',nutrition:28,water:-2},
  dried:{name:'Dried venison',nutrition:36,water:-4},
  cooked:{name:'Roast venison',nutrition:52,water:4}
}
export type Food=keyof typeof food
export function supplies(){
  return {axe:1,hatchet:1,knife:1,steel:1,canteen:1,pot:1,coat:1,satchel:1,
    wood:2,branches:2,tinder:2,log:0,berries:0,mushrooms:0,bread:2,dried:2,raw:0,cooked:0}
}
export type Stock=ReturnType<typeof supplies>
export type Item=keyof Stock
export class Stores {
  pack=supplies()
  chest:Stock=Object.assign(Object.fromEntries(Object.keys(supplies()).map(k=>[k,0])),{raw:3,dried:2,bread:2,wood:3,tinder:2,branches:2}) as Stock
  pile=3
  round=false
  records:Record<string,number>={}
  get provisions(){
    const {raw,dried,bread,berries,cooked,mushrooms}=this.chest
    return raw+dried+bread+berries+cooked+mushrooms
  }
  room(_item:Item,_n=1){return true}
}
