import {setup} from './high-browser.mjs'
import {mkdirSync} from 'node:fs'
const scenes=[
 ['sisters',653,-323],['old-burn',-410,-267],['slate-falls',-116,-811],['meadow',-397,205],['flats',124,516],
 ['long-lake',-197,-402],['birch',417,129,11,275],['forest',-292,667],['ponds',-608,-624],
 ['alderwick',350,980],['mill',379,965],['inn',354,971],['store',368.5,977],
 ['ford',158,516,14,164,'partly',.16],['flood',155,516,13,116,'rain',.98],
 ['portage',-25,3],['winter-post',76,-31,16,354,'snowfall'],['switchback',534,-282],
 ['north-bridge',-61,-880],['sawyers',284,754],['wharf',387,990,17,270],
 ['inn-yard',354,979,19,260],['field',320,918],['farm',314,938],['smith',337,986],
 ['graves',317,1021],['street',333,952],['lower-road',349,1025],
 ['ridge',676,-330],['west-trail',-199,80],['gravel',-189,-408,10,191,'partly'],
 ['deep',-280,616,9,214],['freight',-320,378,16,279,'mist'],['scree',347,-163],
 ['snow',-306,520,12,24,'snowfall'],['marsh',99,456,8,185,'mist'],
 ['downpour',-363,315,12,220,'storm'],['moon',-279,616,22,26],
 ['escarpment',556,-287],['lower-shelf',556,-254],['summit',656,-362],['gorge',-116,-838],['high-bridge',-57,-880,13,18,'flurries'],
 ['fog',-13,-110,8,265,'fog'],['cedars',-461,689],['quiet',-586,279,16,128],['south',204,783,9,242],['bog',55,621],
 ['old-road',166,516,14,219,'clear',.17],['turn',-113,48],['isle',-191,-419],['spur',67,147],['green',350,980,16,270],
 ['skidway',-412,-268],['pond-shelter',-608.2,-625.6],['net-camp',-197,-401,6.2,224],
 ['saddle',578,-270,15,255],['tooth',664,-328,15,251],['chasm',-108,-814,14,220],
 ['dawn',-188.37,-408,5.95,234],['burn-country',-461,-291,16,196],
 ['porch',356,975,18,276],['lanterns',370,983,20,238],['spokes',378,963,16,226],
 ['notch',-54,-827,11,267],['upper-wall',21,-829,15,267],['bluff',-32,-721,14,241],
 ['high-pass',550,-397,15,271],['west-bend',-83,-918,10,256],['still',-616,-623,14,266],
 ['slates',-75.78,-680,10,211],['shingle',82.27,-389,13,217],['flags',-4.35,189,13,193],
 ['north-map',-25,3],['south-map',-25,3,15,261,'rain',.91],
 ['atlas',-25,3],['village-chart',350,980],['outlook',-116,-811,17,273],
]
const folder=process.env.OUT||'docs/high-water/gallery'
mkdirSync(folder,{recursive:true})
const w=Number(process.env.W||1024),h=Number(process.env.H||576)
const {page,at,close}=await setup(w,h,!!process.env.MOBILE)
try{
for(const [name,x,z,...rest] of scenes){
  if(process.argv.length>2&&!process.argv.includes(name))continue
  await at(x,z,...rest)
  const stats=await page.evaluate(name=>{
    const {day,play,player:p,draw,step,renderer,ui}=window.boreal
    const clear=(x,z)=>play.crossing().passable(x,z)
    if(!clear(p.x,p.z)){
      const {x,z}=p
      search:for(let r=.25;r<=5;r+=.25)for(let a=0;a<6.28;a+=.36){
        const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
        if(clear(u,v)){play.relocate(false,{x:u,z:v},.37,'crossing');break search}
      }
    }
    step(0)
    for(let i=0;i<9;i++)step(.08)
    draw()
    const {calls,triangles}=renderer.info.render
    if(name==='atlas'||name==='village-chart'||name.endsWith('-map')){day.env.speed=.45;ui.open('chart')}
    return {clear:play.crossing().passable(p.x,p.z),y:p.y.toFixed(2),calls,triangles,
      daylight:day.air.daylight.toFixed(2),snow:day.air.snow.toFixed(1),shelter:day.sheltered}
  },name)
  const turns={'village-chart':3,'north-map':1,'south-map':2}[name]||0
  for(let i=0;i<turns;i++)await page.locator('[data-next]').first().click()
  if(turns||name==='atlas')await page.locator('.atlas').evaluate(el=>Promise.all(el.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
  console.log(name,JSON.stringify(stats))
  await page.screenshot({path:folder+'/'+(process.env.PREFIX||'')+name+'.jpg',quality:90,animations:'disabled'})
}
}finally{await close()}
