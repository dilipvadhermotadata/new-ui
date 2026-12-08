import { describe, it, expect, vi } from 'vitest'
import { useGraphFullscreen } from '../use-graph-fullscreen.js'

const twoFrames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

describe('useGraphFullscreen', () => {
  it('starts windowed and toggles both ways', () => {
    const { isFullscreen, toggleFullscreen } = useGraphFullscreen()
    expect(isFullscreen.value).toBe(false)
    toggleFullscreen()
    expect(isFullscreen.value).toBe(true)
    toggleFullscreen()
    expect(isFullscreen.value).toBe(false)
  })

  // One frame lands before the teleported node is laid out, and fitView then
  // measures the old box.
  it('runs onSettled only after the second frame', async () => {
    const onSettled = vi.fn()
    const { toggleFullscreen } = useGraphFullscreen(onSettled)
    toggleFullscreen()
    expect(onSettled).not.toHaveBeenCalled()
    await new Promise((r) => requestAnimationFrame(r))
    expect(onSettled).not.toHaveBeenCalled()
    await twoFrames()
    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  it('works without a callback', () => {
    const { toggleFullscreen } = useGraphFullscreen()
    expect(() => toggleFullscreen()).not.toThrow()
  })
})
