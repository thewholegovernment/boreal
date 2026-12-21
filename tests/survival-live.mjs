// Release smoke test. Use the same public URL and animation loop as a player.
// A disposable browser context keeps this separate from anyone's local save.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'

const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(120000)
const choose=label=>page.locator('.menu-choice').filter({hasText:label}).tap()
const snapshot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('boreal.survival')))
try{
  await page.goto(process.env.URL||'http://localhost:4173/')
  await choose('New game')
  await choose('Begin')
  await page.locator('#satchelBtn').waitFor({state:'visible'})
  const first=await snapshot()
  assert.equal(first.version,3)
  assert.equal(first.stores.chest.bedroll,1)
  assert.equal(first.stores.chest.canvas,1)
  await page.locator('#satchelBtn').tap()
  await page.locator('[data-do=camp]').tap()
  assert.equal(await page.locator('[data-style=fire]').getAttribute('aria-pressed'),'true')
  await page.locator('[data-style=canvas]').tap()
  await page.getByText(/Collect your bedroll from the cabin chest/).waitFor()
  await page.locator('[data-cancel]').tap()
  await page.locator('#satchelBtn').tap()
  await page.locator('[data-item=axe]').tap()
  await page.locator('[data-do=equip]').tap()
  assert.equal((await snapshot()).stores.equipped.axe,true)
  await page.locator('.bk-close').tap()
  await page.locator('#menu').tap()
  await choose('Save game')
  const saved=await snapshot()
  assert(saved.body.minutes>first.body.minutes)
  await page.reload()
  await choose('New game')
  await page.getByText('Replace save and begin').waitFor()
  await choose('Back')
  await choose('Continue')
  await page.locator('#conditionDials').tap()
  await page.locator('.bk-portrait').waitFor()
  assert.equal((await snapshot()).stores.equipped.axe,true)
  assert.deepEqual(errors,[])
  console.log('Live title, clock, satchel, save, refresh, overwrite warning, continue and status passed',page.url())
}finally{await browser.close()}
