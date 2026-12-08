import { describe, it, expect } from 'vitest'

import { clampWorkflowScroll, scrollToWorkflowItem } from '../scroll-to-item'

// jsdom has no layout, so the scroller's geometry has to be stubbed for findScroller()
// (scrollHeight > clientHeight + overflowY !== 'visible') and for the offset maths.
function build({ itemTop = 600, scrollerTop = 100, overflowY = 'hidden', scrollable = true } = {}) {
  const scroller = document.createElement('div')
  scroller.style.overflowY = overflowY
  Object.defineProperty(scroller, 'clientHeight', { value: 500, configurable: true })
  Object.defineProperty(scroller, 'scrollHeight', {
    value: scrollable ? 2000 : 500,
    configurable: true,
  })
  scroller.getBoundingClientRect = () => ({ top: scrollerTop })

  const container = document.createElement('div')
  const item = document.createElement('div')
  item.setAttribute('data-wf-item', 'copy')
  item.getBoundingClientRect = () => ({ top: itemTop })

  container.appendChild(item)
  scroller.appendChild(container)
  document.body.appendChild(scroller)
  return { scroller, container, item }
}

// Must outlast SCROLL_DURATION in the helper, or assertions catch the animation mid-flight.
const settle = () => new Promise((r) => setTimeout(r, 800))

describe('scroll-to-item', () => {
  it('animates the scroll container to bring the new item to the top', async () => {
    const { scroller, container } = build({ itemTop: 600, scrollerTop: 100 })
    scroller.scrollTop = 0

    await scrollToWorkflowItem(container, 'copy')
    await settle()

    // offset 600-100 = 500, minus the 8px gap
    expect(Math.round(scroller.scrollTop)).toBe(492)
  })

  it('accounts for the container already being scrolled', async () => {
    const { scroller, container } = build({ itemTop: 600, scrollerTop: 100 })
    scroller.scrollTop = 200

    await scrollToWorkflowItem(container, 'copy')
    await settle()

    expect(Math.round(scroller.scrollTop)).toBe(692)
  })

  it('never scrolls to a negative offset', async () => {
    const { scroller, container } = build({ itemTop: 100, scrollerTop: 600 })
    scroller.scrollTop = 0

    await scrollToWorkflowItem(container, 'copy')
    await settle()

    expect(scroller.scrollTop).toBe(0)
  })

  it('does not use native smooth scrolling — PerfectScrollbar ignores it', async () => {
    const { scroller, container } = build()
    let usedNativeSmooth = false
    scroller.scrollTo = (opts) => {
      if (opts?.behavior === 'smooth') usedNativeSmooth = true
    }
    const item = container.querySelector('[data-wf-item="copy"]')
    item.scrollIntoView = (opts) => {
      if (opts?.behavior === 'smooth') usedNativeSmooth = true
    }

    await scrollToWorkflowItem(container, 'copy')
    await settle()

    expect(usedNativeSmooth).toBe(false)
  })

  it('no-ops when the container or id is missing', async () => {
    await expect(scrollToWorkflowItem(null, 'copy')).resolves.toBeUndefined()
    const { container } = build()
    await expect(scrollToWorkflowItem(container, '')).resolves.toBeUndefined()
  })

  it('no-ops when no item matches the id', async () => {
    const { scroller, container } = build()
    scroller.scrollTop = 0

    await scrollToWorkflowItem(container, 'missing')
    await settle()

    expect(scroller.scrollTop).toBe(0)
  })

  it('no-ops when no ancestor actually scrolls', async () => {
    const { scroller, container } = build({ scrollable: false })
    scroller.scrollTop = 0

    await scrollToWorkflowItem(container, 'copy')
    await settle()

    expect(scroller.scrollTop).toBe(0)
  })
})

// Removing an item shrinks the content, but a scrolled container keeps reporting a
// scrollHeight of at least scrollTop + clientHeight, so it can't be trusted. These
// mirror the real drawer: the scroller lies, its child measures honestly.
function buildAfterRemoval({ realContentHeight, scrollTop, withAbsoluteRail = true } = {}) {
  const scroller = document.createElement('div')
  scroller.style.overflowY = 'hidden'
  Object.defineProperty(scroller, 'clientHeight', { value: 500, configurable: true })
  // The lie: never smaller than scrollTop + clientHeight.
  Object.defineProperty(scroller, 'scrollHeight', {
    value: Math.max(realContentHeight, scrollTop + 500),
    configurable: true,
  })

  const content = document.createElement('div')
  Object.defineProperty(content, 'offsetTop', { value: 0, configurable: true })
  Object.defineProperty(content, 'scrollHeight', { value: realContentHeight, configurable: true })
  scroller.appendChild(content)

  if (withAbsoluteRail) {
    // PerfectScrollbar's rail sits far down the box but must not count as content.
    const rail = document.createElement('div')
    rail.style.position = 'absolute'
    Object.defineProperty(rail, 'offsetTop', { value: 9999, configurable: true })
    Object.defineProperty(rail, 'scrollHeight', { value: 344, configurable: true })
    scroller.appendChild(rail)
  }

  const container = document.createElement('div')
  content.appendChild(container)
  document.body.appendChild(scroller)
  scroller.scrollTop = scrollTop
  return { scroller, container }
}

describe('clampWorkflowScroll', () => {
  it('pulls the scroll back when removal strands it past the content', async () => {
    // The measured real case: content shrank to 1088, scroll stuck at 1796.
    const { scroller, container } = buildAfterRemoval({
      realContentHeight: 1088,
      scrollTop: 1796,
      withAbsoluteRail: false,
    })

    await clampWorkflowScroll(container)

    expect(scroller.scrollTop).toBe(588) // 1088 - 500, no blank space left
  })

  it('ignores absolutely positioned scrollbar rails when measuring content', async () => {
    // The rail sits at offsetTop 9999; counting it would make the content look tall
    // enough that the stranded scroll position seems legitimate, and nothing would clamp.
    const { scroller, container } = buildAfterRemoval({ realContentHeight: 1088, scrollTop: 1796 })

    await clampWorkflowScroll(container)

    expect(scroller.scrollTop).toBe(588)
  })

  it('leaves a scroll position that is still within the content alone', async () => {
    const { scroller, container } = buildAfterRemoval({ realContentHeight: 2000, scrollTop: 300 })

    await clampWorkflowScroll(container)

    expect(scroller.scrollTop).toBe(300)
  })

  it('clamps to the top when the content no longer overflows', async () => {
    const { scroller, container } = buildAfterRemoval({ realContentHeight: 200, scrollTop: 900 })

    await clampWorkflowScroll(container)

    expect(scroller.scrollTop).toBe(0)
  })

  it('cancels an in-flight scroll animation rather than being overwritten by it', async () => {
    // Duplicate, then remove inside the 300ms window: the animation is still aiming at an
    // offset the shrunken content no longer has, and would undo the clamp frame by frame.
    const { scroller, container } = build({ itemTop: 600, scrollerTop: 100 })
    scroller.scrollTop = 0

    await scrollToWorkflowItem(container, 'copy')
    await new Promise((r) => setTimeout(r, 50))
    expect(scroller.scrollTop).toBeGreaterThan(0) // the animation is under way

    await clampWorkflowScroll(container)
    await settle()

    expect(scroller.scrollTop).toBe(0) // stayed clamped; not dragged on toward 492
  })

  it('no-ops without a container', async () => {
    await expect(clampWorkflowScroll(null)).resolves.toBeUndefined()
  })
})
