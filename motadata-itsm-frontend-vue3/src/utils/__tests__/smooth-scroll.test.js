/**
 * Test type: Unit
 * Covers: utils/smooth-scroll.js
 */
import { describe, it, expect, vi } from 'vitest'
import {
  findScroller,
  animateScrollTop,
  cancelScroll,
  smoothScrollIntoView,
} from '../smooth-scroll'

// jsdom has no layout: scroller geometry is stubbed so findScroller() sees an
// overflowing overflow:hidden box (what PerfectScrollbar renders) and the maths resolve.
function build({ overflowY = 'hidden', scrollable = true, scrollerTop = 100, itemTop = 600 } = {}) {
  const scroller = document.createElement('div')
  scroller.style.overflowY = overflowY
  Object.defineProperty(scroller, 'clientHeight', { value: 500, configurable: true })
  Object.defineProperty(scroller, 'scrollHeight', { value: scrollable ? 2000 : 500 })
  scroller.getBoundingClientRect = () => ({ top: scrollerTop })
  const item = document.createElement('div')
  Object.defineProperty(item, 'offsetHeight', { value: 100 })
  item.getBoundingClientRect = () => ({ top: itemTop })
  scroller.appendChild(item)
  document.body.appendChild(scroller)
  return { scroller, item }
}

// Longer than the 600ms default animation, or assertions catch it mid-flight.
const settle = () => new Promise((r) => setTimeout(r, 800))

describe('findScroller', () => {
  it('returns the nearest overflowing ancestor, overflow:hidden included', () => {
    const { scroller, item } = build()
    expect(findScroller(item)).toBe(scroller)
  })

  it('ignores an ancestor whose content does not overflow', () => {
    const { item } = build({ scrollable: false })
    expect(findScroller(item)).toBeNull()
  })

  it('ignores overflow:visible ancestors and tolerates a missing element', () => {
    const { item } = build({ overflowY: 'visible' })
    expect(findScroller(item)).toBeNull()
    expect(findScroller(null)).toBeNull()
  })
})

describe('animateScrollTop', () => {
  it('lands exactly on the target', async () => {
    const { scroller } = build()
    animateScrollTop(scroller, 300)
    await settle()
    expect(scroller.scrollTop).toBe(300)
  })

  it('does nothing when already at the target', () => {
    const { scroller } = build()
    const spy = vi.spyOn(globalThis, 'requestAnimationFrame')
    scroller.scrollTop = 120
    animateScrollTop(scroller, 120)
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('a later target supersedes a running animation', async () => {
    const { scroller } = build()
    animateScrollTop(scroller, 900)
    animateScrollTop(scroller, 200)
    await settle()
    expect(scroller.scrollTop).toBe(200)
  })

  it('cancelScroll stops the animation where it is', async () => {
    const { scroller } = build()
    animateScrollTop(scroller, 900)
    await new Promise((r) => setTimeout(r, 50))
    cancelScroll(scroller)
    const frozen = scroller.scrollTop
    await settle()
    expect(scroller.scrollTop).toBe(frozen)
    expect(frozen).toBeLessThan(900)
  })
})

describe('smoothScrollIntoView', () => {
  it('aligns the element to the top of the scroller by default', async () => {
    const { scroller, item } = build({ scrollerTop: 100, itemTop: 600 })
    smoothScrollIntoView(item)
    await settle()
    expect(scroller.scrollTop).toBe(500)
  })

  it('centres the element with block: center and honours an offset', async () => {
    const { scroller, item } = build({ scrollerTop: 100, itemTop: 600 })
    smoothScrollIntoView(item, { block: 'center' })
    await settle()
    // 500 minus half the free space: (500 - 100) / 2
    expect(scroller.scrollTop).toBe(300)

    const fresh = build({ scrollerTop: 100, itemTop: 600 })
    smoothScrollIntoView(fresh.item, { offset: 40 })
    await settle()
    expect(fresh.scroller.scrollTop).toBe(460)
  })

  it('never scrolls above zero', async () => {
    const { scroller, item } = build({ scrollerTop: 600, itemTop: 100 })
    scroller.scrollTop = 50
    smoothScrollIntoView(item)
    await settle()
    expect(scroller.scrollTop).toBe(0)
  })

  it('falls back to native scrollIntoView outside any scroller, and ignores null', () => {
    const el = document.createElement('div')
    el.scrollIntoView = vi.fn()
    document.body.appendChild(el)
    smoothScrollIntoView(el, { block: 'center' })
    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })
    expect(() => smoothScrollIntoView(null)).not.toThrow()
  })
})
