import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { useDeferredViewMode } from '../useDeferredViewMode'

describe('useDeferredViewMode', () => {
  let frames
  beforeEach(() => {
    frames = []
    vi.stubGlobal('requestAnimationFrame', (cb) => frames.push(cb))
  })
  afterEach(() => vi.unstubAllGlobals())

  const flushFrame = () => frames.splice(0).forEach((cb) => cb())

  it('starts on the current mode without switching', () => {
    const { renderedMode, switchingView } = useDeferredViewMode(ref('card'))
    expect(renderedMode.value).toBe('card')
    expect(switchingView.value).toBe(false)
  })

  it('shows the switching state first and renders the new mode two frames later', async () => {
    const viewMode = ref('card')
    const { renderedMode, switchingView } = useDeferredViewMode(viewMode)
    viewMode.value = 'list'
    await nextTick()
    expect(switchingView.value).toBe(true)
    expect(renderedMode.value).toBe('card')
    flushFrame()
    expect(renderedMode.value).toBe('card')
    flushFrame()
    expect(renderedMode.value).toBe('list')
    expect(switchingView.value).toBe(false)
  })

  it('settles on the latest mode when toggled back before the swap lands', async () => {
    const viewMode = ref('card')
    const { renderedMode, switchingView } = useDeferredViewMode(viewMode)
    viewMode.value = 'list'
    await nextTick()
    viewMode.value = 'card'
    await nextTick()
    flushFrame()
    flushFrame()
    expect(renderedMode.value).toBe('card')
    expect(switchingView.value).toBe(false)
  })
})
