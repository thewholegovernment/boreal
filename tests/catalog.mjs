// Run node tests/catalog.mjs to rebuild the reference, or add --stdout to preview it.
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = new URL('../', import.meta.url)
const args = process.argv.slice(2)
assert(!args.length || (args.length === 1 && args[0] === '--stdout'), 'Run node tests/catalog.mjs [--stdout]')
const { outputFiles } = await build({
  stdin: { resolveDir: fileURLToPath(root), contents: `
    export { clips, models } from './src/animation/catalog'
    export { sample } from './src/animation/director'
  ` },
  platform: 'node', format: 'esm', bundle: true, write: false,
  plugins: [{name: 'three', setup(b) {
    b.onResolve({filter: /^three([/]|$)/}, ({path}) => ({path: import.meta.resolve(path), external: true}))
  }}]
})
const moduleUrl = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
const {clips, models, sample} = await import(moduleUrl)

// Escape pipes even in code spans because GitHub parses table rows first.
const plain = value => value.trim().replace(/\s+/g, ' ').replace(/[\\`*_[\]<>|~&]/g, '\\$&')
function code(value) {
  const fence = '`'.repeat(1 + Math.max(0, ...Array.from(value.matchAll(/`+/g), m => m[0].length)))
  const content = value.replace(/[\r\n]+/g, ' ').replaceAll('|', '\\|')
  const pad = content.startsWith('`') || content.endsWith('`') ? ' ' : ''
  return fence + pad + content + pad + fence
}
const label = s => typeof s === 'string' && s.trim().length > 0
const groups = new Map(), ids = new Set(), props = new Set()
let cues = 0
assert(clips.length, 'Empty animation catalog')
for (const clip of clips) {
  const {id, name, category, stance, duration, mode = 'loop', events = []} = clip
  assert([id, name, category, stance].every(label), 'Missing clip metadata for ' + id)
  assert(!ids.has(id), 'Duplicate clip ID ' + id)
  ids.add(id)
  assert(Number.isFinite(duration) && duration > 0, 'Invalid duration for ' + id)
  const phases = new Set(Array.from({length: 26}, (_, i) => i / 25))
  let last = 0
  for (const {name, at} of events) {
    assert(label(name) && Number.isFinite(at) && at >= 0 && at <= 1, 'Invalid event in ' + id + ' at ' + at)
    assert(at >= last, 'Events out of order in ' + id + ' at ' + at)
    phases.add(at)
    last = at
    cues++
  }
  const related = new Set()
  for (const t of [...phases].sort((a, b) => a - b)) {
    for (const prop of sample(clip, t).props) {
      assert(label(prop.id) && Object.hasOwn(models, prop.id) && typeof models[prop.id] === 'function',
        'Missing model ' + prop.id + ' in ' + id + ' at ' + t)
      related.add(prop.id)
      props.add(prop.id)
    }
  }
  const modelsUsed = [...related].sort().map(code).join(', ')
  const markers = events.map(e => code(e.name) + ' ' + Number(e.at.toFixed(6))).join(', ')
  if (!groups.has(category)) groups.set(category, [])
  groups.get(category).push([code(id), plain(name), code(stance), Number(duration.toFixed(4)), plain(mode), modelsUsed || '—', markers || '—'])
}

const totals = `${clips.length} clips in ${groups.size} categories, ${props.size} distinct props and ${cues} event cues`
const lines = [
  '# Animation catalog', '', totals + '.', '',
  'Durations use seconds at normal speed. Event times run from 0 at the start to 1 at the end.',
  'Prop IDs come from sampling the default equipment at every cue and at 25 equal intervals.',
  'Run `node tests/catalog.mjs` after changing clips to refresh this file.', ''
]
let index = 0
const tables = []
for (const [category, rows] of groups) {
  const anchor = 'category-' + ++index
  lines.push(`- [${plain(category)}](#${anchor}) (${rows.length})`)
  tables.push('', `<a name="${anchor}"></a>`, '', '## ' + plain(category), '',
    '| ID | Name | Base | Seconds | Mode | Prop IDs | Events and phase |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map(cells => '| ' + cells.join(' | ') + ' |'))
}
const markdown = [...lines, ...tables, ''].join('\n')
if (args.includes('--stdout')) {
  process.stdout.write(markdown)
} else {
  const dir = new URL('docs/animation/', root)
  mkdirSync(dir, {recursive:true})
  writeFileSync(new URL('catalog.md', dir), markdown)
  console.log(totals)
}
