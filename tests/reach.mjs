// Approximate the connected walkable area at half-metre resolution. The outer
// ring detects leaks, so a flood cannot silently stop at the test boundary.
export function reach(page) {
  return page.evaluate(() => {
    const {nav, landmarks} = window.boreal
    const step = .5, limit = 109
    const mid = limit / step + 1, width = 2 * mid + 1
    const cells = new Uint8Array(width * width) // unknown, blocked, reachable
    const queue = new Uint32Array(cells.length)
    const index = (x, z) => x + mid + (z + mid) * width
    let count = 0, maxAxisM = 0
    function visit(i) {
      if (cells[i]) return
      const x = (i % width - mid) * step
      const z = (Math.floor(i / width) - mid) * step
      cells[i] = 1
      if (!nav.open(x, z)) return
      maxAxisM = Math.max(maxAxisM, Math.abs(x), Math.abs(z))
      if (maxAxisM > limit) throw new Error(`World boundary leak at (${x}, ${z})`)
      cells[i] = 2
      queue[count++] = i
    }
    const [x, z] = landmarks.Cabin
    visit(index(Math.round(x / step), Math.round(z / step)))
    for (let head = 0; head < count; head++) {
      const i = queue[head]
      visit(i - 1)
      visit(i + 1)
      visit(i - width)
      visit(i + width)
    }
    const entries = Object.entries(landmarks)
    const unreachable = entries.filter(([, [x, z]]) => {
      if (Math.abs(x) > limit || Math.abs(z) > limit || !nav.open(x, z)) return true
      // An off-grid target can touch any of its four surrounding samples.
      for (const u of [Math.floor(x / step), Math.ceil(x / step)]) {
        for (const v of [Math.floor(z / step), Math.ceil(z / step)]) {
          if (cells[index(u, v)] === 2) return false
        }
      }
      return true
    })
    if (unreachable.length) throw new Error('Unreachable from Cabin: ' + unreachable.map(([name]) => name).join(', '))
    return {landmarks: entries.length, cells: count, areaM2: count * step * step, maxAxisM}
  })
}
