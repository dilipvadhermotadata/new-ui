import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import GraphShell from '../graph-shell.vue'

const mountShell = (props = {}, attrs = {}) =>
  mount(GraphShell, {
    props,
    attrs,
    slots: { default: '<span class="canvas-content">graph</span>' },
    attachTo: document.body,
  })

// attachTo leaves the node behind, so read the element off the wrapper rather
// than querying a document that still holds earlier mounts.
const shellEl = (w) => w.vm.rootEl

describe('GraphShell', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('renders whatever the host puts on the canvas', () => {
    const w = mountShell()
    expect(shellEl(w).querySelector('.canvas-content')).not.toBeNull()
  })

  it('carries the windowed layout only while it sits in the page', async () => {
    const w = mountShell({ windowedClass: '-mx-6 -my-3' })
    expect(shellEl(w).className).toContain('-mx-6')
    expect(shellEl(w).className).not.toContain('graph-shell--fullscreen')

    await w.setProps({ isFullscreen: true })
    expect(shellEl(w).className).toContain('graph-shell--fullscreen')
    // Bleed margins would push a fullscreen canvas off its own edges.
    expect(shellEl(w).className).not.toContain('-mx-6')
  })

  // The app header outranks any z-index applied inside the page, so fullscreen
  // has to leave the subtree rather than try to paint over it.
  it('only leaves its subtree for body once fullscreen', async () => {
    const w = mountShell()
    expect(shellEl(w).parentElement).not.toBe(document.body)

    await w.setProps({ isFullscreen: true })
    expect(shellEl(w).parentElement).toBe(document.body)
  })

  // Teleport roots drop fallthrough attrs; the shell re-binds them by hand.
  it('passes the host class and listeners down to the canvas', async () => {
    const onPointerenter = vi.fn()
    const w = mountShell({}, { class: 'relationship-canvas', onPointerenter })
    expect(shellEl(w).className).toContain('relationship-canvas')
    // The shell's own classes must survive the merge.
    expect(shellEl(w).className).toContain('graph-shell')

    shellEl(w).dispatchEvent(new Event('pointerenter'))
    expect(onPointerenter).toHaveBeenCalled()
  })

  it('exposes the real element, which is what the host observes and focuses', () => {
    const w = mountShell()
    expect(w.vm.rootEl).toBe(document.querySelector('.graph-shell'))
  })

  it('is focusable, so the canvas can own keyboard shortcuts', () => {
    const w = mountShell()
    expect(shellEl(w).getAttribute('tabindex')).toBe('0')
  })
})
