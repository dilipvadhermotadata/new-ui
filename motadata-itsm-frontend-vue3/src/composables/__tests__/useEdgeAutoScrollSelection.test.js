import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useEdgeAutoScrollSelection } from '../useEdgeAutoScrollSelection'

// ──────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────
// jsdom has no layout, so every box the composable measures is stubbed:
// rects via getBoundingClientRect, scroll geometry via defineProperty, and
// scrollBy with a clamping implementation so limits behave like a browser.

const VIEWPORT = 768
const EDGE_Y = VIEWPORT - 8 // inside the 48px bottom edge band
const MAX_STEP = 28

let rafQueue
let wrapper
let outer
let inner

function installQueuedRaf() {
  rafQueue = []
  vi.stubGlobal('requestAnimationFrame', (cb) => rafQueue.push(cb))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
}

const flushFrame = () => rafQueue.shift()?.()

function makeScrollable(el, { clientHeight, scrollHeight, scrollTop = 0, overflowY }) {
  let top = scrollTop
  Object.defineProperty(el, 'clientHeight', { value: clientHeight, configurable: true })
  Object.defineProperty(el, 'scrollHeight', { value: scrollHeight, configurable: true })
  Object.defineProperty(el, 'scrollTop', {
    get: () => top,
    set: (v) => {
      top = v
    },
    configurable: true,
  })
  el.scrollBy = ({ top: delta }) => {
    top = Math.max(0, Math.min(scrollHeight - clientHeight, top + delta))
  }
  if (overflowY) el.style.overflowY = overflowY
}

// The list hangs below the fold, which is the whole reason the composable exists.
function stubRect(el, { top = 0, bottom = 1000 } = {}) {
  el.getBoundingClientRect = () => ({ top, bottom, left: 0, right: 800 })
}

function buildDom() {
  outer = document.createElement('div')
  inner = document.createElement('div')
  inner.className = 'inner'
  outer.appendChild(inner)
  document.body.appendChild(outer)
  stubRect(inner)
  // Without a width, jsdom's offsetX (0) reads as a scrollbar click on every drag.
  Object.defineProperty(inner, 'clientWidth', { value: 300, configurable: true })
}

function mountHost() {
  const Host = defineComponent({
    setup() {
      useEdgeAutoScrollSelection('.inner')
      return () => h('div')
    },
  })
  wrapper = mount(Host)
}

function dragTo(y) {
  inner.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
  document.dispatchEvent(
    new MouseEvent('mousemove', { bubbles: true, clientX: 10, clientY: y, buttons: 1 })
  )
}

beforeEach(() => {
  window.innerHeight = VIEWPORT
  installQueuedRaf()
  buildDom()
  mountHost()
})

afterEach(() => {
  wrapper?.unmount()
  outer.remove()
  vi.unstubAllGlobals()
})

describe('useEdgeAutoScrollSelection', () => {
  it('ignores a drag that starts on the native scrollbar', () => {
    makeScrollable(inner, { clientHeight: 100, scrollHeight: 1000, overflowY: 'auto' })
    const down = new MouseEvent('mousedown', { bubbles: true, button: 0 })
    Object.defineProperty(down, 'offsetX', { value: 300 })
    inner.dispatchEvent(down)
    document.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 10, clientY: EDGE_Y, buttons: 1 })
    )

    expect(rafQueue).toHaveLength(0)
    expect(inner.scrollTop).toBe(0)
  })

  it('scrolls the conversation list while it still has room', () => {
    makeScrollable(inner, { clientHeight: 100, scrollHeight: 1000, overflowY: 'auto' })
    makeScrollable(outer, { clientHeight: 400, scrollHeight: 2000, overflowY: 'auto' })

    dragTo(EDGE_Y)
    flushFrame()

    expect(inner.scrollTop).toBe(MAX_STEP)
    expect(outer.scrollTop).toBe(0)
  })

  it('hands off to a perfect-scrollbar pane once the list is fully scrolled', () => {
    // FlotoScrollView panes scroll natively but compute to overflow:hidden.
    outer.classList.add('ps')
    makeScrollable(inner, {
      clientHeight: 100,
      scrollHeight: 200,
      scrollTop: 100,
      overflowY: 'auto',
    })
    makeScrollable(outer, { clientHeight: 400, scrollHeight: 2000, overflowY: 'hidden' })

    dragTo(EDGE_Y)
    flushFrame()

    expect(inner.scrollTop).toBe(100)
    expect(outer.scrollTop).toBe(MAX_STEP)
  })

  it('treats a fractional end-of-scroll as finished and moves outwards', () => {
    outer.classList.add('ps')
    makeScrollable(inner, {
      clientHeight: 100,
      scrollHeight: 200.5,
      scrollTop: 100,
      overflowY: 'auto',
    })
    makeScrollable(outer, { clientHeight: 400, scrollHeight: 2000, overflowY: 'hidden' })

    dragTo(EDGE_Y)
    flushFrame()

    expect(outer.scrollTop).toBe(MAX_STEP)
  })

  it('leaves a plain overflow:hidden ancestor alone', () => {
    makeScrollable(inner, {
      clientHeight: 100,
      scrollHeight: 200,
      scrollTop: 100,
      overflowY: 'auto',
    })
    makeScrollable(outer, { clientHeight: 400, scrollHeight: 2000, overflowY: 'hidden' })

    dragTo(EDGE_Y)
    flushFrame()

    expect(outer.scrollTop).toBe(0)
  })

  it('stops scheduling frames when nothing in the chain can scroll', () => {
    makeScrollable(inner, {
      clientHeight: 100,
      scrollHeight: 200,
      scrollTop: 100,
      overflowY: 'auto',
    })
    makeScrollable(outer, { clientHeight: 400, scrollHeight: 400, overflowY: 'auto' })

    dragTo(EDGE_Y)
    flushFrame()

    expect(inner.scrollTop).toBe(100)
    expect(rafQueue).toHaveLength(0)
  })

  it('scrolls upward near the top edge', () => {
    makeScrollable(inner, {
      clientHeight: 100,
      scrollHeight: 1000,
      scrollTop: 500,
      overflowY: 'auto',
    })

    dragTo(4)
    flushFrame()

    expect(inner.scrollTop).toBe(500 - MAX_STEP)
  })

  it('ignores drags that did not start with the left button', () => {
    makeScrollable(inner, { clientHeight: 100, scrollHeight: 1000, overflowY: 'auto' })

    inner.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 2 }))
    document.dispatchEvent(
      new MouseEvent('mousemove', { bubbles: true, clientX: 10, clientY: EDGE_Y, buttons: 1 })
    )
    flushFrame()

    expect(inner.scrollTop).toBe(0)
    expect(rafQueue).toHaveLength(0)
  })

  it('stops on mouseup', () => {
    makeScrollable(inner, { clientHeight: 100, scrollHeight: 1000, overflowY: 'auto' })

    dragTo(EDGE_Y)
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    flushFrame()

    expect(inner.scrollTop).toBe(0)
  })
})
