import { describe, it, expect, beforeEach } from 'vitest'
import { effectScope, nextTick } from 'vue'

import { useSplitPane } from '@/modules/ticket/composables/useSplitPane'

// useSplitPane registers an onUnmounted cleanup, so each consumer runs in its
// own scope — stop() stands in for that component unmounting. A fresh consumer
// after stop() is what "opening the next record" looks like to this composable.
function consumer() {
  const scope = effectScope()
  const api = scope.run(() => useSplitPane())
  return { ...api, stop: () => scope.stop() }
}

describe('useSplitPane view persistence', () => {
  beforeEach(() => {
    sessionStorage.clear()
    window.innerWidth = 1920
  })

  it('opens the first record of a session in the small view, at 75% of the viewport', () => {
    const c = consumer()
    expect(c.panelMaximized.value).toBe(false)
    expect(c.panelWidth.value).toBe(1440)
  })

  it('keeps enough of the list visible on a narrow viewport', () => {
    window.innerWidth = 1000
    expect(consumer().panelWidth.value).toBe(720)
  })

  // The regression this guards: reset() used to force panelMaximized back to
  // true whenever the last tab closed, and the persist watch then wrote that
  // true to storage — so a half-width panel came back full on the next record.
  it('keeps the half-width view after the last tab is closed', async () => {
    const c = consumer()

    c.panelMaximized.value = false
    c.panelWidth.value = 720
    await nextTick()

    c.reset() // what the "no panels left" watch calls
    await nextTick()

    expect(c.panelMaximized.value).toBe(false)
    expect(c.panelWidth.value).toBe(720)
  })

  it('reopens the next record at the last view, not maximized', async () => {
    const first = consumer()
    first.panelMaximized.value = false
    first.panelWidth.value = 640
    await nextTick()
    first.reset()
    await nextTick()
    first.stop()

    const next = consumer()
    expect(next.panelMaximized.value).toBe(false)
    expect(next.panelWidth.value).toBe(640)
  })

  it('still clears the minimized rail state on reset', () => {
    const c = consumer()
    c.panelMinimized.value = true

    c.reset()

    expect(c.panelMinimized.value).toBe(false)
  })

  it('keeps the panel minimized across a refresh', async () => {
    const first = consumer()
    first.panelMinimized.value = true
    await nextTick()
    first.stop()

    expect(consumer().panelMinimized.value).toBe(true)
  })

  it('reopens un-minimized once the last tab was closed', async () => {
    const first = consumer()
    first.panelMinimized.value = true
    await nextTick()
    first.reset()
    await nextTick()
    first.stop()

    expect(consumer().panelMinimized.value).toBe(false)
  })

  it('falls back to the default view when stored state is corrupt', () => {
    sessionStorage.setItem('detail-split-view:view', '{ not json')
    const c = consumer()
    expect(c.panelMaximized.value).toBe(false)
    expect(c.panelWidth.value).toBe(1440)
  })
})
