import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('highcharts', () => ({ default: { chart: vi.fn(), charts: [] } }))
vi.mock('highcharts/highcharts-more', () => ({}))

import PatchStatusByRemoteOffice from '../patch-status-by-remote-office.vue'

describe('PatchStatusByRemoteOffice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchStatusByRemoteOffice).exists()).toBe(true)
  })

  it('hasData false for empty', () => {
    const wrapper = shallowMount(PatchStatusByRemoteOffice, { props: { data: [] } })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData false when every execution status is zero', () => {
    const wrapper = shallowMount(PatchStatusByRemoteOffice, {
      props: {
        data: [
          {
            name: 'Office 1',
            points: [
              { key: 'successful', y: 0 },
              { key: 'failed', y: 0 },
              { key: 'installing', y: 0 },
              { key: 'other', y: 0 },
            ],
          },
        ],
      },
    })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData true when any execution status > 0', () => {
    const wrapper = shallowMount(PatchStatusByRemoteOffice, {
      props: {
        data: [
          {
            name: 'Office 1',
            points: [
              { key: 'successful', y: 3 },
              { key: 'failed', y: 0 },
              { key: 'installing', y: 0 },
              { key: 'other', y: 0 },
            ],
          },
        ],
      },
    })
    expect(wrapper.vm.hasData).toBe(true)
  })

  it('builds one stacked series per execution status, aligned by key across offices', () => {
    const wrapper = shallowMount(PatchStatusByRemoteOffice, {
      props: {
        data: [
          {
            name: 'Office 1',
            points: [
              { key: 'successful', y: 3 },
              { key: 'failed', y: 2 },
              { key: 'installing', y: 1 },
              { key: 'other', y: 5 },
            ],
          },
          // Deliberately reordered to prove the series align by key, not by position.
          {
            name: 'Office 2',
            points: [
              { key: 'other', y: 7 },
              { key: 'successful', y: 4 },
            ],
          },
        ],
      },
    })
    const series = wrapper.vm.chartSeries
    expect(series.map((s) => s.data)).toEqual([
      [3, 4],
      [2, 0],
      [1, 0],
      [5, 7],
    ])
  })
})
