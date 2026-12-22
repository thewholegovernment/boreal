import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'

const folder=process.env.OUT||'/tmp/survey'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--disable-gpu-compositing','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const portrait=Boolean(process.env.RELIEF)
const page=await browser.newPage({viewport:{width:+process.env.W||(portrait?378:844),height:+process.env.H||(portrait?628:390)},
  deviceScaleFactor:portrait?2:1,
  isMobile:!process.env.DESKTOP,hasTouch:!process.env.DESKTOP})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(-650))})
page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error(msg.text().slice(-900))}})
async function ready(){
  await page.waitForFunction(()=>window.survey?.stream.full)
  await page.evaluate(()=>{
    const g=window.survey
    g.ready();g.step(0)
  })
}
async function visit(name,preset){
  await page.evaluate(({name,preset})=>{
    const g=window.survey
    if(preset){
      const f=document.getElementById('preset')
      f.value=preset;f.dispatchEvent(new Event('change'))
    }
    g.jump(g.stops[name]||name)
  },{name,preset})
  await ready()
}
async function shoot(name){
  const s=await page.evaluate(()=>{
    const g=window.survey
    g.step(.08);g.draw()
    return g.stats()
  })
  await page.waitForTimeout(160)
  await page.screenshot({path:folder+'/'+name+'.jpg',quality:93})
  console.log(name,JSON.stringify(s))
}
try{
  const url=(process.env.URL||'http://localhost:4188/')+'?survey&test'
  await page.goto(url)
  await ready()
  await shoot('start')
  assert.deepEqual(errors,[])
  async function click(sel){
    const el=page.locator(sel)
    if(process.env.DESKTOP)await el.click()
    else await el.tap()
  }
  async function advance(seconds){
    return page.evaluate(seconds=>{
      const g=window.survey
      for(let i=0;i<seconds*30;i++)g.step(1/30)
      g.step(0)
      return g.stats()
    },seconds)
  }
  await page.evaluate(()=>{
    for(const key of ['boreal.survival','boreal.survival.test'])localStorage.setItem(key,'control')
  })
  await click('#menu')
  await advance(0)
  await shoot('guide')
  await click('#mark')
  assert.equal(await page.evaluate(()=>window.survey.marks.marks.length),1)
  await click('#walk')
  const started=await advance(3)
  assert.equal(started.follow,1)
  assert(started.y>13.5&&started.grade>.15)
  await shoot('climb')
  if(!process.env.DESKTOP){
    const touch=await page.context().newCDPSession(page)
    const r=await page.locator('#stick').boundingBox()
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+9,y:r.y+r.height/2}]})
    const steer=await advance(.84)
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    assert.equal(steer.follow,0)
    assert(steer.x<started.x)
  }else{
    await page.keyboard.down('a')
    const steer=await advance(.8)
    await page.keyboard.up('a')
    assert.equal(steer.follow,0)
    assert(steer.x<started.x)
  }
  await visit('Otter Lake')
  await visit('The Stair')
  await shoot('cairn')
  await page.reload()
  await ready()
  assert.deepEqual(await page.evaluate(()=>[window.survey.marks.marks.length,localStorage['boreal.survival'],localStorage['boreal.survival.test']]),[1,'control','control'])
  await page.keyboard.press('e')
  assert.equal(await page.evaluate(()=>window.survey.marks.marks.length),0)
  console.log('Controls, elevation, cairn and save isolation passed')
  if(portrait){
    // Revisit the bank and exposed rim from the public landmark links.
    for(const [name,metres,hour,file] of [
      ['Granite Woods',36,14.92,'bank'],['Upper ledge',30,14.35,'ledge']
    ]){
      await page.goto(url+'&station='+encodeURIComponent(name))
      await ready()
      await page.evaluate(hour=>window.survey.env.setHour(hour),hour)
      await shoot(file)
      const start=await advance(0)
      assert.equal(Math.round(start.y),metres)
      await click('#walk')
      const east=await advance(2)
      assert(east.x>start.x+2&&east.follow===1)
      await click('#menu')
      await advance(0)
      await click('#west')
      const west=await advance(4)
      assert(west.x<start.x-2&&west.follow===-1)
      await visit(name,'dusk')
      await shoot(file+'-snow')
    }
  }
  if(process.env.STREAM){
    // No barriers at tile boundaries. Step at 30 Hz in small accelerated
    // batches, periodically rendering and steering back over the same pass.
    await visit('Gravel Ford','summer')
    for(const id of ['east','west']){
      await click('#menu')
      await advance(0)
      await click('#'+id)
      const trend=await page.evaluate(async dir=>{
        const g=window.survey,start=performance.now(),samples=[]
        const target=dir==='east'?110:-4
        const initial=g.stats()
        for(let n=1;n<=400;n++){
          await new Promise(r=>setTimeout(r,46))
          for(let j=0;j<9;j++)g.step(1/30)
          if(n%40===0){
            g.draw()
            const s=g.stats()
            samples.push([Math.round(s.x),s.active,s.geometries,s.textures])
          }
          const x=g.stats().x
          if(dir==='east'?x>=target:x<=target)break
        }
        const s=g.stats()
        return {samples,seconds:(performance.now()-start)/1000,x:s.x,distance:s.distance-initial.distance,
          evicted:s.evicted-initial.evicted,stalls:s.stalls-initial.stalls,maxAttach:s.maxUpload}
      },id)
      console.log('Stream',id,JSON.stringify(trend))
      assert(trend.distance>110&&trend.evicted>=24)
      assert.equal(trend.stalls,0)
    }
  }
  if(process.env.CROSS){
    // A preceding preset may have paused the clock.
    if(portrait||process.env.STREAM){
      await page.goto(url)
      await ready()
    }
    await visit('Western Spruce')
    await page.keyboard.press('t')
    const result=await page.evaluate(async()=>{
      const g=window.survey,stream=g.stream
      const initial=g.env.date
      let samples=0,maxTiles=0,peak=0,steps=0,wait=0,last=0
      for(;steps<25000;steps++){
        g.step(.05)
        if(!stream.full){
          const time=performance.now()
          while(!stream.full&&!stream.error)await new Promise(r=>setTimeout(r,8))
          wait=Math.max(wait,performance.now()-time)
          if(stream.error)throw Error('Worker stopped')
        }
        const s=g.stats()
        peak=Math.max(peak,s.y)
        if(s.distance>last+180){
          g.draw()
          last=s.distance
          samples++
        }
        maxTiles=Math.max(maxTiles,s.active)
        if(!s.follow)break
      }
      const {x,distance,built,evicted,stalls,maxUpload,geometries}=g.stats()
      return {x,distance,built,evicted,stalls,maxUpload,geometries,peak,samples,maxTiles,wait,steps,seconds:(steps+1)*.05,gameHours:(g.env.date-initial)*24}
    })
    console.log('End of trail',JSON.stringify(result))
    assert(result.x>999)
    assert.equal(result.maxTiles,36)
    assert(result.evicted>600&&result.distance>2100&&result.peak>90)
    await click('#walk')
    const back=await advance(1.5)
    assert(back.follow===-1&&back.x<result.x-2)
  }
  if(process.env.GALLERY){
    for(const [file,name,preset] of [
      ['shelf','Upper ledge','summer'],['lake','Otter Lake','summer'],['ford','Gravel Ford','summer'],
      ['hill','Poplar Hills','summer'],['wind','Windward Heights','summer'],['burn','Cinder Wood','sunset'],
      ['spruce','Western Spruce','mist'],['marsh','Sedge Flats','summer'],['divide','North Divide','thaw'],
      ['snow','The Stair','dusk'],['storm','Upper ledge','blizzard']
    ]){
      await visit(name,preset)
      await shoot(file)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
