import {setup} from './high-browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const scenes=[
  ['green',352.4,981.2,9,236],['inn',354,971,19.25,258],['work',351.5,980.8,10.15,175],
  ['store',368.6,978.3,9.91,191],['forge',336.2,986,9.55,209],['wharf',389.12,990.5,9.96,244],
  ['mill',375.39,969.5,9,270],['gate',370.66,1004.9,9,193],
  ['fields',323.86,922,8.47,189],['lanterns',351,980,21.1,262],
  ['snow',351,981,9.32,15,'flurries'],['storm',353.9,971.3,10.32,189,'storm'],
  ['crossroads',353.52,981,12.42,260],['pier',392,989.7,7.15,187,'mist'],
  ['yard',368,984,10.15,200],['freight',378,990,10.28,200],
  ['rain',352,980.4,10.89,205,'storm'],['night',352,980.4,0,215],
  ['morning',327.22,973.56,6.4225,211],['street',339.75,985.1,9.67,254],
  ['greet',354.82,980.85,9,195],['portrait',352,981,9,217],['landscape',354,970.7,19.12,242]
]
const out=process.env.OUT||'docs/inhabitants'
mkdirSync(out,{recursive:true})
const args=process.argv.slice(2)
for(const mode of ['desktop','portrait','landscape']){
  const selected=scenes.filter(([name])=>(!args.length||args.includes(name))&&
    (['portrait','landscape'].includes(name)?mode===name:mode==='desktop'))
  if(!selected.length)continue
  const {page,at,close}=await setup(...(mode==='desktop'?[1024,576]:mode==='portrait'?[390,844,true]:[844,390,true]))
  try{
    for(const [name,x,z,h,d,w] of selected){
      await at(x,z,h,d,w)
      const visible=await page.evaluate(d=>{
        const {step,draw,play,player,day}=window.boreal
        day.env.temperature=d<50?-12:16
        if(!play.crossing().passable(player.x,player.z))throw Error('Blocked camera '+[player.x,player.z])
        for(let i=0;i<12;i++)step(1/15)
        draw()
        const list=play.crossing().outer.residents()
        if(!list.length)throw Error('Missing village')
        return list.filter(r=>r.visible).map(r=>r.name.split(' ')[0]+' '+r.action)
      },d)
      await page.waitForTimeout(80)
      await page.evaluate(()=>window.boreal.step(0))
      if(name==='greet'){
        await page.keyboard.press('e')
        assert.match(await page.locator('#message').textContent(),/Henri Reed/)
      }
      console.log(name,visible.join(', '))
      if(name==='night')assert(!visible.length)
      await page.screenshot({path:out+'/'+name+'.jpg',quality:93})
    }
  }finally{await close()}
}
