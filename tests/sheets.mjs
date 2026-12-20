// Render the animation lab through the same WebGL canvas as the player.
// Run with --help for examples. Start the preview server in another terminal.
import { chromium } from 'playwright-core'
import { parseArgs } from 'node:util'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const flags = ['help', 'all', 'list', 'contacts', 'frames']
const values = ['clips', 'family', 'angles', 'pitch', 'zoom', 'phases', 'times',
  'cols', 'rows', 'width', 'height', 'out', 'url', 'chrome', 'prefix']
const {values: args, positionals} = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries([...flags, ...values].map(k =>
    [k, {type: flags.includes(k) ? 'boolean' : 'string'}]))
})
if (args.help) {
  console.log(`node tests/sheets.mjs --list
node tests/sheets.mjs walk run --angles front,side --contacts --frames
node tests/sheets.mjs --all --cols 5 --rows 4 --out /workspace/scratch/sheets

Select clip IDs as arguments or via --clips id,id. Use --family name or --all
to group by category. Default selection is the first clip. A row shows one
clip from one angle. --angles accepts front, quarter, side, back, left and
degrees. --pitch defaults to 14 degrees and --zoom to 4.7. Use --zoom 1 for
gameplay scale. --width and --height set the exact frame size (220 by 230).

Default sampling uses six evenly spaced phases. Only one-shot clips include
the final frame, avoiding a duplicate pose at the loop seam.
--contacts prioritizes exact event phases. --phases 0,.3,.6,.95 and --times
0,.1,.2 give explicit fractions or seconds. Extra samples wrap to another row.
--frames also writes individual uncaptioned PNGs. --prefix names a run.
Set --url and --chrome to override the preview URL and Chromium executable.
Options also accept uppercase environment names, including W and H aliases.`)
  process.exit(0)
}
const option = key => args[key] ?? process.env[key.toUpperCase()]
const enabled = key => ['true', '1'].includes(String(option(key)))
const split = value => String(value ?? '').split(',').map(s => s.trim()).filter(Boolean)
const check = (ok, reason) => { if (!ok) throw new Error(reason) }
function dimension(key, fallback) {
  const value = Number(option(key) ?? fallback)
  check(Number.isInteger(value) && value > 0, 'Invalid --' + key)
  return value
}
const width = dimension('width', process.env.W ?? 220)
const height = dimension('height', process.env.H ?? 230)
const cols = dimension('cols', 6), rows = dimension('rows', 4)
const pitch = Number(option('pitch') ?? 14), zoom = Number(option('zoom') ?? 4.7)
check(Number.isFinite(pitch) && Number.isFinite(zoom) && zoom > 0, 'Invalid pitch or zoom')
const directions = {front:0, quarter:45, side:90, right:90, back:180, rear:180, left:270}
const angles = split(option('angles') ?? 'side').map(label => {
  const angle = directions[label.toLowerCase()] ?? Number(label)
  check(Number.isFinite(angle), 'Unknown camera angle ' + label)
  return {angle, label: Number.isFinite(+label) ? label + '°' : label}
})
check(angles.length, 'Supply at least one angle')
const ids = [...new Set([...split(option('clips')), ...positionals.flatMap(split)])]
const families = split(option('family')).map(s => s.toLowerCase())
const phases = split(option('phases')).map(Number)
const times = split(option('times')).map(Number)
const out = resolve(option('out') ?? '/workspace/scratch/sheets')
const slug = s => String(s).replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase()
const png = (file, data) => writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'))

function samples(clip) {
  const {duration, events} = clip
  const exact = [...phases, ...times.map(t => t / duration)]
  if (enabled('contacts')) exact.push(...events.map(e => e.at))
  check(exact.every(p => p >= 0 && p <= 1), 'Sample outside ' + clip.id + ' duration')
  const points = [...new Set(exact)].sort((a, b) => a - b)
  if (phases.length || times.length || points.length >= cols) return points
  if (points[0] !== 0) points.unshift(0)
  if (clip.mode === 'once' && points.at(-1) !== 1 && points.length < cols) points.push(1)
  // Allocate spare cells across the gaps between contacts. Equal gaps get
  // equal sampling, so both halves of a stride receive the same attention.
  const gaps = points.map((at, i) => ({at, span: (points[i + 1] ?? 1) - at, steps: 1}))
  for (let n = points.length; n < cols; n++) {
    const widest = gaps.reduce((a, b) => a.span / a.steps >= b.span / b.steps ? a : b)
    widest.steps++
  }
  return gaps.flatMap(({at, span, steps}) =>
    Array.from({length: steps}, (_, i) => at + i * span / steps))
}

function capture({lines, pitch, zoom, frames}) {
  const {lab, renderer} = window.boreal
  const source = renderer.domElement
  const w = source.width, h = source.height
  const raw = []
  const sheet = document.createElement('canvas')
  const stride = h + 60
  sheet.width = (w + 4) * Math.max(...lines.map(row => row.points.length)) + 12
  sheet.height = stride * lines.length + 8
  const ctx = sheet.getContext('2d')
  ctx.fillStyle = '#142326'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  for (const [row, {clip, points, angle, label}] of lines.entries()) {
    lab.choose(clip.id)
    lab.blend = false
    lab.playing = false
    lab.pitch = pitch
    lab.angle = angle
    lab.zoom = zoom
    lab.viewport(0, 0, innerWidth, innerHeight)
    const y = row * stride + 31
    ctx.fillStyle = '#efdbb1'
    ctx.font = 'bold 13px sans-serif'
    const title = [clip.name, clip.id, label, pitch + '° pitch', zoom + '×'].join('   ·   ')
    ctx.fillText(title, 8, y - 9, sheet.width - 16)
    for (const [column, p] of points.entries()) {
      const x = 8 + column * (w + 4), seconds = p * clip.duration
      lab.seek(seconds)
      lab.draw()
      // Copy synchronously before the browser can clear the WebGL buffer.
      ctx.drawImage(source, x, y)
      if (frames) raw.push(source.toDataURL())
      const tags = clip.events.filter(e => Math.abs(e.at - p) < .00001).map(e => e.name)
      const caption = [(p * 100).toFixed(1) + '%', seconds.toFixed(3) + ' s', ...tags].join('  ·  ')
      ctx.font = '12px monospace'
      ctx.fillStyle = '#e2ebe5'
      ctx.fillText(caption, x + 4, y + h + 17, w - 8)
    }
  }
  return {sheet: sheet.toDataURL(), raw}
}

const browser = await chromium.launch({
  executablePath: option('chrome') || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage']
})
try {
  const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: 1})
  page.setDefaultTimeout(120000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const url = new URL(option('url') ?? 'http://localhost:4173/')
  url.searchParams.set('test', '')
  if(process.env.STUDIO){
    // Render the real studio module without building the woodland for each
    // iteration. The regular path exercises the published integration.
    const {build}=await import('esbuild')
    const {outputFiles}=await build({
      stdin:{resolveDir:process.cwd(),contents:`
        import * as T from 'three'
        import {Lab} from './src/animation/lab'
        const renderer=new T.WebGLRenderer({antialias:true})
        renderer.shadowMap.enabled=true
        renderer.shadowMap.type=T.PCFSoftShadowMap
        document.body.append(renderer.domElement)
        window.boreal={renderer,openLab(){
          this.lab=new Lab({renderer,player:new T.Group(),world:new T.Scene()})
        }}
      `},loader:{'.css':'empty'},bundle:true,write:false
    })
    await page.addScriptTag({content:outputFiles[0].text})
  }else await page.goto(url.href)
  await page.waitForFunction(() => !!window.boreal)
  const clips = await page.evaluate(async () => {
    const game = window.boreal
    await game.openLab()
    game.renderer.setPixelRatio(1)
    game.renderer.setSize(innerWidth, innerHeight)
    game.lab.blend = false
    game.lab.playing = false
    return game.lab.clips.map(({id, name, category, duration, mode, events = []}) =>
      ({id, name, category, duration, mode, events:events.map(({at, name}) => ({at, name}))}))
  })
  if (enabled('list')) {
    for (const c of clips) console.log(c.id, c.category, c.duration + 's', ...c.events.map(e => e.name + '@' + e.at))
  } else {
    const grouped = enabled('all') || families.length > 0
    const wanted = ids.length ? ids.map(id => {
      const clip = clips.find(c => c.id === id)
      check(clip, 'Unknown clip ' + id + '. Use --list to see available IDs.')
      return clip
    }) : grouped ? clips : clips.slice(0, 1)
    const groups = new Map()
    for (const clip of wanted) {
      if (families.length && !families.includes(clip.category.toLowerCase())) continue
      const family = grouped ? clip.category : wanted.map(c => c.id).join('-').slice(0, 90)
      if (!groups.has(family)) groups.set(family, [])
      const points = samples(clip)
      for (const angle of angles) {
        for (let start = 0; start < points.length; start += cols)
          groups.get(family).push({clip, ...angle, points: points.slice(start, start + cols)})
      }
    }
    check(groups.size, 'No matching clips. Use --list to see categories.')
    mkdirSync(out, {recursive: true})
    for (const [family, lines] of groups) {
      for (let i = 0; i < lines.length; i += rows) {
        const batch = lines.slice(i, i + rows)
        const name = [option('prefix'), family, String(i / rows + 1).padStart(2, '0')].filter(Boolean).map(slug).join('-')
        const images = await page.evaluate(capture, {lines: batch, pitch, zoom, frames: enabled('frames')})
        check(!errors.length, errors.join('\n'))
        const path = join(out, name + '.png')
        png(path, images.sheet)
        let n = 0
        if (enabled('frames')) {
          for (const {clip, angle, points} of batch) for (const phase of points) {
            png(join(out, [name, slug(clip.id), angle, n, phase.toFixed(4)].join('-') + '.png'), images.raw[n++])
          }
        }
        console.log(path, batch.map(row => row.clip.id + '/' + row.label).join(' '))
      }
    }
  }
  check(!errors.length, errors.join('\n'))
} finally {
  await browser.close()
}
