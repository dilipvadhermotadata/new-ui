import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flotoPopupScroll } from '../floto-popup-scroll.js'

// jsdom doesn't compute layout, so getBoundingClientRect/offsetParent are
// stubbed per-element to simulate visible, positioned overlays. `setVisible`
// emulates antd's destroyTooltipOnHide=false overlays, which keep their node
// in the DOM and only toggle visibility.
function makeOverlay({ top = 0, visible = true, parent = document.body } = {}) {
  const el = document.createElement('div')
  el.className = 'm-overlay'
  el.style.top = `${top}px`
  let shown = visible
  Object.defineProperty(el, 'offsetParent', { get: () => (shown ? document.body : null) })
  el.getBoundingClientRect = () => ({
    top,
    bottom: top + 40,
    left: 0,
    right: 100,
    width: shown ? 100 : 0,
  })
  el.setVisible = (v) => {
    shown = v
  }
  parent.appendChild(el)
  return el
}

describe('v-floto-popup-scroll', () => {
  let sidebar

  const pointerdownOn = (el) => el.dispatchEvent(new Event('pointerdown', { bubbles: true }))

  const scrollSidebarBy = async (delta) => {
    const current = sidebar.scrollTop || 0
    Object.defineProperty(sidebar, 'scrollTop', { value: current + delta, configurable: true })
    sidebar.dispatchEvent(new Event('scroll'))
    await vi.runAllTimersAsync()
  }

  beforeEach(() => {
    vi.useFakeTimers()
    sidebar = document.createElement('div')
    document.body.appendChild(sidebar)
    flotoPopupScroll.mounted(sidebar)
  })

  afterEach(() => {
    flotoPopupScroll.beforeUnmount(sidebar)
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('shifts an overlay open while the sidebar was last interacted with', async () => {
    pointerdownOn(sidebar)
    const overlay = makeOverlay({ top: 100 })

    await scrollSidebarBy(30)

    expect(overlay.style.top).toBe('70px')
  })

  it('leaves an overlay untouched when there was no sidebar interaction', async () => {
    // Mimics the header "⋮" kebab menu: same screen region as the sidebar but
    // never triggered from within it.
    const overlay = makeOverlay({ top: 100 })

    await scrollSidebarBy(30)

    expect(overlay.style.top).toBe('100px')
  })

  it('owns a popup no matter how late it mounts after the interaction', async () => {
    // Opening a popup here can take hundreds of ms (closing a tree picker +
    // focus restore + heavy re-render) — ownership must not depend on timing.
    pointerdownOn(sidebar)
    await vi.advanceTimersByTimeAsync(1000)
    const overlay = makeOverlay({ top: 100 })

    await scrollSidebarBy(30)

    expect(overlay.style.top).toBe('70px')
  })

  it('owns a reused overlay node that toggles hidden → visible on reopen', async () => {
    // destroyTooltipOnHide=false components (MPopover, tree pickers, selects)
    // keep the overlay node in the DOM when closed — reopening produces no
    // "new" node, only a visibility flip.
    const overlay = makeOverlay({ top: 100, visible: false })
    pointerdownOn(sidebar)
    overlay.setVisible(true)

    await scrollSidebarBy(30)

    expect(overlay.style.top).toBe('70px')
  })

  it('does not shift an overlay mounted inside the scroll container', async () => {
    // Tree pickers anchor their overlay to the nearest .ps, so it scrolls
    // natively with the content — shifting it too would double-compensate.
    pointerdownOn(sidebar)
    const overlay = makeOverlay({ top: 100, parent: sidebar })

    await scrollSidebarBy(30)

    expect(overlay.style.top).toBe('100px')
  })

  it('disarms when the user interacts outside the sidebar', async () => {
    pointerdownOn(sidebar)
    pointerdownOn(document.body)
    const overlay = makeOverlay({ top: 100 })

    await scrollSidebarBy(30)

    expect(overlay.style.top).toBe('100px')
  })

  it('keeps ownership when the user interacts inside the popup itself', async () => {
    // A popup's own content (search box, tree nodes) is body-mounted —
    // clicking it must not read as an "outside" interaction.
    pointerdownOn(sidebar)
    const overlay = makeOverlay({ top: 100 })
    await scrollSidebarBy(30)
    expect(overlay.style.top).toBe('70px')

    pointerdownOn(overlay)
    await scrollSidebarBy(10)

    expect(overlay.style.top).toBe('60px')
  })
})
