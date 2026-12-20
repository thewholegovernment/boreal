// Call on a fresh ?test page after startup. Only the clock is driven directly.
// Movement, collisions and gathering all go through the game's keyboard input.
export async function walk(page) {
  return page.evaluate(() => {
    const game = window.boreal
    const route = game.trails[0].slice(2)
    const yaw = 24 * Math.PI / 180
    const held = new Set()
    const tick = () => game.step(1 / 30)

    function check(condition, message) {
      if (!condition) throw new Error(message + ' at ' + JSON.stringify(game.state()))
    }
    function key(code, down) {
      if (held.has(code) === down) return
      if (down) held.add(code)
      else held.delete(code)
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {
        code, key: code === 'ShiftLeft' ? 'Shift' : code.slice(3).toLowerCase(),
        shiftKey: held.has('ShiftLeft'), bubbles: true, cancelable: true
      }))
    }
    function steer(x, z) {
      for (let i = 0; i < 90; i++) {
        const p = game.state()
        const dx = x - p.x, dz = z - p.z
        if (Math.hypot(dx, dz) < .25) return
        // Invert the camera yaw and quantize to the eight WASD directions.
        const heading = Math.atan2(dz, dx) + yaw
        const octant = Math.round(heading / (Math.PI / 4)) * (Math.PI / 4)
        const right = Math.round(Math.cos(octant)), down = Math.round(Math.sin(octant))
        key('KeyW', down < 0)
        key('KeyS', down > 0)
        key('KeyD', right > 0)
        key('KeyA', right < 0)
        tick()
      }
      check(false, `Blocked on the trail to (${x}, ${z})`)
    }
    function follow([x, z], [endX, endZ]) {
      // Short targets keep the player on the bridge deck between the rails.
      const steps = Math.ceil(Math.hypot(endX - x, endZ - z))
      for (let i = 1; i <= steps; i++) {
        steer(x + (endX - x) * i / steps, z + (endZ - z) * i / steps)
      }
    }
    const start = game.state()
    check(Math.hypot(start.x, start.z - 1) < .3 && !start.count && !start.reached && !start.returned,
      'Expected a fresh start outside the cabin')
    try {
      key('ShiftLeft', true)
      for (let i = 1; i < route.length; i++) {
        follow(route[i - 1], route[i])
        // Bundles beside the fork, the near bank and the far trail.
        if (i === 2 || i === 4 || i === 6) {
          key('KeyE', true)
          tick()
          key('KeyE', false)
          check(game.state().count === i / 2, 'Expected to collect bundle ' + i / 2)
        }
        if (i === 6) check(!game.state().reached, 'Viewpoint triggered early')
      }
      const summit = game.state()
      check(summit.reached && !summit.returned && Math.hypot(summit.x - 14, summit.z - 27) < .5,
        'Expected the viewpoint and a pending return')
      for (let i = route.length - 1; i > 0; i--) follow(route[i], route[i - 1])
    } finally {
      for (const code of held) key(code, false)
    }
    for (let i = 0; i < 15; i++) tick()
    const end = game.state()
    check(end.count === 3 && end.reached && end.returned && Math.hypot(end.x, end.z - 1) < 4,
      'Expected both objectives to be complete at the cabin')
    return end
  })
}
