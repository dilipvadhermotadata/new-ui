import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfPort from '../WfPort.vue'

describe('WfPort.vue', () => {
  it('applies the size modifier class', () => {
    const md = shallowMountWithPlugins(WfPort, { props: { size: 'md' } })
    expect(md.find('.wf-port').classes()).toContain('wf-port--md')

    const sm = shallowMountWithPlugins(WfPort, { props: { size: 'sm' } })
    expect(sm.find('.wf-port').classes()).toContain('wf-port--sm')
  })

  it('marks connected ports and leaves empty ones hollow', () => {
    const connected = shallowMountWithPlugins(WfPort, { props: { label: 'true', connected: true } })
    expect(connected.find('.wf-port').classes()).toContain('wf-port--connected')

    const hollow = shallowMountWithPlugins(WfPort, { props: { label: 'true', connected: false } })
    expect(hollow.find('.wf-port').classes()).not.toContain('wf-port--connected')
  })

  it('renders an inline style for colouring', () => {
    const w = shallowMountWithPlugins(WfPort, { props: { label: 'false', connected: true } })
    expect(w.find('.wf-port').attributes('style')).toBeTruthy()
  })
})
