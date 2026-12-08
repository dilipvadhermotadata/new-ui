import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-read-more.test.js covers the rendered output; the measurement cycle
// (450ms timer, ResizeObserver, onUpdated re-measure) is what it misses.

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const observers = []
class FakeResizeObserver {
  constructor(cb) {
    this.cb = cb
    this.observed = []
    this.disconnected = false
    observers.push(this)
  }
  observe(el) {
    this.observed.push(el)
  }
  disconnect() {
    this.disconnected = true
  }
  trigger() {
    this.cb()
  }
}
vi.stubGlobal('ResizeObserver', FakeResizeObserver)

import ReadMore from '../_base-read-more.vue'

const stubs = {
  FlotoAnchorLink: {
    name: 'FlotoAnchorLink',
    emits: ['click'],
    template: '<a class="more-link" @click="$emit(\'click\')"><slot /></a>',
  },
}

const st = (w) => w.vm.$.setupState

// jsdom always reports scrollHeight 0, so the measured height is forced here.
const setScrollHeight = (w, px) => {
  Object.defineProperty(st(w).content, 'scrollHeight', { value: px, configurable: true })
}

const mountReadMore = (props = {}, slots = { default: '<p>body</p>' }) =>
  mount(ReadMore, { props, slots, global: { stubs } })

// Runs the mount timer and the nextTick inside calculateContentHeight.
const settle = async (w, px) => {
  setScrollHeight(w, px)
  vi.advanceTimersByTime(500)
  await nextTick()
  await nextTick()
}

beforeEach(() => {
  vi.useFakeTimers()
  observers.length = 0
})

afterEach(() => {
  vi.useRealTimers()
})

describe('FlotoReadMore — measuring', () => {
  it('hides itself off-screen while measuring', () => {
    const w = mountReadMore()
    expect(st(w).calculatingHeight).toBe(true)
    expect(st(w).containerStyle).toEqual({ position: 'absolute', visibility: 'hidden' })
  })

  it('becomes visible once measurement settles', async () => {
    const w = mountReadMore()
    await settle(w, 100)
    expect(st(w).calculatingHeight).toBe(false)
    expect(st(w).containerStyle).toEqual({})
  })

  it('measures only after the mount delay, not immediately', () => {
    const w = mountReadMore()
    expect(st(w).contentHeight).toBeUndefined()
  })

  it('records the measured content height', async () => {
    const w = mountReadMore()
    await settle(w, 250)
    expect(st(w).contentHeight).toBe(250)
  })

  it('restores the collapsed state it had before measuring', async () => {
    const w = mountReadMore()
    await settle(w, 250)
    // measurement expands temporarily to read the full height
    expect(st(w).expanded).toBe(false)
  })

  it('keeps an expanded panel expanded across a re-measure', async () => {
    const w = mountReadMore({ height: 100 })
    await settle(w, 250)
    st(w).toggle()
    await nextTick()
    observers[0].trigger()
    await settle(w, 300)
    expect(st(w).expanded).toBe(true)
  })
})

describe('FlotoReadMore — the read-more link', () => {
  it('stays hidden while content fits', async () => {
    const w = mountReadMore({ height: 200 })
    await settle(w, 100)
    expect(w.find('.more-link').exists()).toBe(false)
  })

  it('appears once content overflows', async () => {
    const w = mountReadMore({ height: 100 })
    await settle(w, 250)
    expect(w.find('.more-link').exists()).toBe(true)
  })

  it('stays hidden when content exactly fits', async () => {
    const w = mountReadMore({ height: 100 })
    await settle(w, 100)
    expect(st(w).shouldShowLink).toBe(false)
  })

  it('reads "read more" collapsed and "read less" expanded', async () => {
    const w = mountReadMore({ height: 100 })
    await settle(w, 250)
    expect(w.find('.more-link').text()).toBe('read_more')
    await w.find('.more-link').trigger('click')
    expect(w.find('.more-link').text()).toBe('read_less')
  })

  it('toggles back to collapsed on a second click', async () => {
    const w = mountReadMore({ height: 100 })
    await settle(w, 250)
    await w.find('.more-link').trigger('click')
    await w.find('.more-link').trigger('click')
    expect(st(w).expanded).toBe(false)
  })
})

describe('FlotoReadMore — clamping', () => {
  it('clamps to the given height while collapsed', async () => {
    const w = mountReadMore({ height: 120 })
    await settle(w, 400)
    expect(st(w).contentStyle.maxHeight).toBe('120px')
  })

  it('defaults the clamp to eight lines', async () => {
    const w = mountReadMore()
    await settle(w, 400)
    expect(st(w).contentStyle.maxHeight).toBe('160px')
  })

  // A fixed pixel cap would clip content that grows after measurement, such as
  // late-loading images or async rich-editor nodes.
  it('lifts the cap entirely when expanded, rather than pinning a height', async () => {
    const w = mountReadMore({ height: 120 })
    await settle(w, 400)
    st(w).toggle()
    await nextTick()
    expect(st(w).contentStyle.maxHeight).toBe('none')
  })

  it('applies no cap at all while still measuring', () => {
    expect(mountReadMore().vm.$.setupState.contentStyle.maxHeight).toBeUndefined()
  })
})

describe('FlotoReadMore — late-arriving content', () => {
  it('observes the content element for resizes', async () => {
    const w = mountReadMore()
    await nextTick()
    expect(observers).toHaveLength(1)
    expect(observers[0].observed).toContain(st(w).content)
  })

  // The 450ms timer can fire before a rich editor has rendered, measuring 0.
  it('re-measures when the observer reports a resize', async () => {
    const w = mountReadMore({ height: 100 })
    await settle(w, 0)
    expect(st(w).shouldShowLink).toBe(false)
    observers[0].trigger()
    await settle(w, 400)
    expect(st(w).shouldShowLink).toBe(true)
  })

  it('stops observing when unmounted', async () => {
    const w = mountReadMore()
    await nextTick()
    w.unmount()
    expect(observers[0].disconnected).toBe(true)
  })
})
