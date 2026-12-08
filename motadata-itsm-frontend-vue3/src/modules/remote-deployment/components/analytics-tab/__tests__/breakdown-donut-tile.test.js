import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import BreakdownDonutTile from '../breakdown-donut-tile.vue'

const STATUS = { successful: 4, failed: 1, installing: 2, other: 3, total: 10 }

const mount = (props = {}) =>
  shallowMountWithPlugins(BreakdownDonutTile, {
    props: { title: 'Windows', statusData: STATUS, successRate: '40.00', ...props },
  })

describe('analytics-tab/breakdown-donut-tile.vue', () => {
  it('builds Success / Failed / In Progress / Other rows from the status map', () => {
    const w = mount()
    const rows = w.vm.$.setupState.rows
    expect(rows.map((r) => r.key)).toEqual(['successful', 'failed', 'installing', 'other'])
    expect(rows.map((r) => r.y)).toEqual([4, 1, 2, 3])
  })

  it('feeds the same counts and colours to the donut', () => {
    const w = mount()
    const slices = w.vm.$.setupState.slices
    expect(slices.map((s) => s.value)).toEqual([4, 1, 2, 3])
    expect(slices.every((s) => s.color)).toBe(true)
  })

  it('reads the total from the server bucket', () => {
    expect(mount().vm.$.setupState.total).toBe(10)
    expect(mount({ statusData: {} }).vm.$.setupState.total).toBe(0)
  })
  // The gradient belongs to the outer breakdown card; a nested tile stays flat.
  it('turns the header gradient off on its card', () => {
    expect(mount().findComponent({ name: 'AnalyticsCard' }).props('banded')).toBe(false)
  })
})
