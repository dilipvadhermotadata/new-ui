import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

import StatusBreakdownList from '../status-breakdown-list.vue'

const statusData = { successful: 7, failed: 2, installing: 1, other: 3, total: 13 }

function mount(props = {}) {
  return shallowMountWithPlugins(StatusBreakdownList, {
    props: { totalLabel: 'Total Endpoints', ...props },
  })
}

describe('analytics-tab/status-breakdown-list.vue', () => {
  it('lists the four statuses in a fixed order with their counts and colours', () => {
    expect(mount({ statusData }).vm.$.setupState.rows).toEqual([
      {
        key: 'successful',
        label: 'successful',
        color: 'var(--exec-successful)',
        count: 7,
        interactive: false,
      },
      {
        key: 'failed',
        label: 'failed',
        color: 'var(--exec-failed)',
        count: 2,
        interactive: false,
      },
      {
        key: 'installing',
        label: 'installing',
        color: 'var(--exec-installing)',
        count: 1,
        interactive: false,
      },
      {
        key: 'other',
        label: 'other',
        color: 'var(--neutral-regular)',
        count: 3,
        interactive: true,
      },
    ])
  })

  it('shows every status at zero when the API omits them', () => {
    const rows = mount().vm.$.setupState.rows
    expect(rows.map((r) => r.count)).toEqual([0, 0, 0, 0])
    expect(mount().vm.$.setupState.total).toBe(0)
  })

  it('survives a null statusData', () => {
    const w = mount({ statusData: null })
    expect(w.vm.$.setupState.total).toBe(0)
    expect(w.vm.$.setupState.rows).toHaveLength(4)
  })

  it('reads total from the payload rather than summing the rows', () => {
    // The API's total counts endpoints, which need not equal success+failed+…
    expect(mount({ statusData: { successful: 1, total: 50 } }).vm.$.setupState.total).toBe(50)
  })

  it('hides the proportion bar when there is nothing to proportion', () => {
    expect(mount().find('.rounded-full').exists()).toBe(false)
    expect(mount({ statusData }).find('.rounded-full').exists()).toBe(true)
  })

  it('sizes each proportion segment by its count', () => {
    const segments = mount({ statusData }).findAll('.rounded-full > span')
    expect(segments.map((s) => s.element.style.flexGrow)).toEqual(['7', '2', '1', '3'])
  })

  it('emits open-other only from the "other" row', async () => {
    const w = mount({ statusData })
    const rows = w.findAll('.bg-subtle')
    await rows[0].trigger('click')
    expect(w.emitted('open-other')).toBeUndefined()
    await rows[3].trigger('click')
    expect(w.emitted('open-other')).toHaveLength(1)
  })

  // The row is a div, so it only reaches keyboard users through role/tabindex
  // and its own key handlers.
  it('exposes the "other" row to keyboard users and activates on enter/space', async () => {
    const w = mount({ statusData })
    const rows = w.findAll('.bg-subtle')
    expect(rows.map((r) => r.attributes('role'))).toEqual([
      undefined,
      undefined,
      undefined,
      'button',
    ])
    expect(rows.map((r) => r.attributes('tabindex'))).toEqual([
      undefined,
      undefined,
      undefined,
      '0',
    ])

    await rows[0].trigger('keydown.enter')
    expect(w.emitted('open-other')).toBeUndefined()

    await rows[3].trigger('keydown.enter')
    await rows[3].trigger('keydown.space')
    expect(w.emitted('open-other')).toHaveLength(2)
  })

  it('marks only the "other" row as clickable', () => {
    const rows = mount({ statusData }).findAll('.bg-subtle')
    expect(rows.map((r) => r.classes().includes('cursor-pointer'))).toEqual([
      false,
      false,
      false,
      true,
    ])
  })

  it('renders the caller-supplied total label', () => {
    expect(mount({ statusData }).text()).toContain('Total Endpoints')
  })
})
