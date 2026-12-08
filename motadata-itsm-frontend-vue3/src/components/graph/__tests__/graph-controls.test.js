import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import GraphControls from '../graph-controls.vue'
import { PAN_STEP } from '../use-graph-viewport.js'

// The global MTooltip stub renders its default slot only, so the buttons it
// wraps never reach the DOM — these render #trigger instead.
const stubs = {
  MTooltip: { template: '<div><slot name="trigger" /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { props: ['name'], template: '<i :data-icon="name" />' },
  GraphHelpButton: { props: ['scope'], template: '<button class="help" :data-scope="scope" />' },
}

const mountControls = (props = {}) => mount(GraphControls, { props, global: { stubs } })

const clickIcon = (w, name) => w.find(`[data-icon="${name}"]`).element.closest('button').click()

describe('GraphControls', () => {
  it('emits fit, zoom-in and zoom-out from their own keys', () => {
    const w = mountControls()
    clickIcon(w, 'maximize')
    clickIcon(w, 'plus')
    clickIcon(w, 'minus')
    expect(w.emitted('fit')).toHaveLength(1)
    expect(w.emitted('zoom-in')).toHaveLength(1)
    expect(w.emitted('zoom-out')).toHaveLength(1)
  })

  // The chevron points where the content should go, so the viewport delta is
  // the opposite sign — getting this backwards is the classic pan bug.
  it('pans by the shared step, with the sign the chevron implies', () => {
    const w = mountControls()
    clickIcon(w, 'arrow-up')
    clickIcon(w, 'arrow-down')
    clickIcon(w, 'arrow-left')
    clickIcon(w, 'arrow-right')
    expect(w.emitted('pan')).toEqual([
      [0, PAN_STEP],
      [0, -PAN_STEP],
      [PAN_STEP, 0],
      [-PAN_STEP, 0],
    ])
  })

  it('drops each cluster the host turns off', () => {
    const w = mountControls({ showPan: false, showZoom: false })
    expect(w.find('[data-icon="arrow-up"]').exists()).toBe(false)
    expect(w.find('[data-icon="plus"]').exists()).toBe(false)
    expect(w.find('[data-icon="maximize"]').exists()).toBe(true)
  })

  // The prototype groups the keyboard key with fit, above the zoom pair.
  it('puts the help key in the fit group only when a scope is given', () => {
    expect(mountControls().find('.help').exists()).toBe(false)
    const w = mountControls({ helpScope: 'relationship-graph', showFit: false })
    const group = w.find('.graph-controls__group')
    expect(group.find('.help').attributes('data-scope')).toBe('relationship-graph')
    expect(w.find('[data-icon="maximize"]').exists()).toBe(false)
  })

  // Full-bleed overlay: it must not swallow drags aimed at the canvas beneath.
  it('lets pointer events through everywhere but the clusters', () => {
    const w = mountControls()
    expect(w.classes()).toContain('pointer-events-none')
    expect(w.findAll('.pointer-events-auto')).toHaveLength(2)
  })

  it('shows the fullscreen key only when asked, above the help key', () => {
    expect(mountControls().find('[data-icon="maximize-2"]').exists()).toBe(false)

    const w = mountControls({ showFullscreen: true, helpScope: 'superseded-graph' })
    const group = w.find('.graph-controls__group')
    expect(group.html().indexOf('maximize-2')).toBeLessThan(group.html().indexOf('class="help"'))
    clickIcon(w, 'maximize-2')
    expect(w.emitted('fullscreen')).toHaveLength(1)
  })

  it('swaps to the restore icon while fullscreen', () => {
    const w = mountControls({ showFullscreen: true, isFullscreen: true })
    expect(w.find('[data-icon="minimize-2"]').exists()).toBe(true)
  })
})
