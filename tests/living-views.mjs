// Staged viewpoint and weather only. Feeding, cover, movement and visibility
// are from normal play. Start at the east bank so it is first visited at dawn.
import {mkdirSync} from 'node:fs'
import {setup} from './high-browser.mjs'
import assert from 'node:assert/strict'
const out=process.env.OUT||'/tmp/living-views'
mkdirSync(out,{recursive:true})
const {page,at,close}=await setup(960,540,true)
try{
  const cases=[
    ['water',88.5,-390,5.2,187],['shore',87,-384,5.4,187],
    ['rest',-413,212,12.5,194],['redtail',-418,227,12,208],
    ['family',-408,210,9.3,206],['ruin',-393,211,9.3,206],
    ['glade',-418,227,12,208],['vale',436,185,8,278],
    ['gale',-461,689,12,18,'snowfall'],['winter',426,139,15,18],
    ['quiet',-15,-84,23,166],['rain',-26,0,15,172,'rain'],
    ['portage',-24,0,13,244],['landing',12.8,7.3,13,250],
    ['pond',-23.6,-63,7,180],['marsh',-14.78,50,7,180]
  ]
  for(const [name,x,z,hour,date,weather] of cases){
    if((name==='rest'||name==='redtail')&&!process.env.ONLY)continue // test this first arrival separately
    if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name))continue
    if(name==='portage')await page.setViewportSize({width:390,height:844})
    await at(x,z,hour,date,weather)
    if(name==='redtail')await page.evaluate(()=>{
      const {draw,step}=window.boreal
      draw()
      for(let i=0;i<584;i++)step(.05)
      draw()
      for(let i=0;i<79;i++)step(.05)
    })
    const result=await page.evaluate(()=>{
      const {play,step,draw,renderer,player:p,day}=window.boreal
      step(0)
      for(let j=0;j<12;j++)step(.05)
      draw()
      const actors=()=>play.living.root.children.filter(c=>c.visible).map(c=>c.name)
      const deer=Object.entries(day.wildlife).filter(([,v])=>Math.hypot(v.x-p.x,v.z-p.z)<16).map(([k])=>k)
      return {actors:actors(),deer,open:play.crossing().passable(p.x,p.z),calls:renderer.info.render.calls}
    })
    console.log(name,result)
    assert(result.open,name+' is not walkable')
    if(name==='redtail')assert(result.actors.includes('Redtail shadow'))
    if(name==='water')assert(result.deer.includes('shingle'))
    if(name==='family')assert(result.deer.includes('albion')&&result.deer.includes('thistle'))
    await page.screenshot({path:out+'/'+name+'.png'})
    if(name==='redtail')for(let i=0;i<3;i++){
      await page.evaluate(()=>{
        const {step,draw}=window.boreal
        for(let k=0;k<11;k++)step(.05)
        draw()
      })
      await page.screenshot({path:out+'/pass-'+i+'.png'})
    }
  }
}finally{await close()}
