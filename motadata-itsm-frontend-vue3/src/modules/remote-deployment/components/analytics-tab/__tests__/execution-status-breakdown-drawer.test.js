import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ExecutionStatusBreakdownDrawer from '../execution-status-breakdown-drawer.vue'

const drawerStub = {
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide'],
  template: '<div class="stub-FlotoDrawer"><slot name="title" /><slot /></div>',
}

const mountDrawer = (props = {}) =>
  shallowMountWithPlugins(ExecutionStatusBreakdownDrawer, {
    props: { open: true, ...props },
    global: { stubs: { FlotoDrawer: drawerStub } },
  })

describe('analytics-tab/execution-status-breakdown-drawer.vue', () => {
  it('lists every status it is given with its count', () => {
    const w = mountDrawer({
      points: [
        {
          key: 'awaiting_download',
          name: 'Awaiting Download',
          y: 2,
          color: 'var(--exec-awaiting-download)',
        },
        { key: 'cancelled', name: 'Cancelled', y: 0, color: 'var(--exec-cancelled)' },
      ],
    })
    expect(w.text()).toContain('Awaiting Download')
    expect(w.text()).toContain('Cancelled')
    expect(w.findAll('.space-y-3 > div')).toHaveLength(2)
  })

  it('shows the heading the caller supplies', () => {
    const w = mountDrawer({ title: 'Execution Status Breakdown' })
    expect(w.text()).toContain('Execution Status Breakdown')
  })

  it('closes by emitting update:open false when the drawer hides', async () => {
    const w = mountDrawer()
    await w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(w.emitted('update:open')).toEqual([[false]])
  })
})
