import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('highcharts', () => ({ default: { chart: vi.fn(), charts: [] } }))
vi.mock('highcharts/highcharts-more', () => ({}))

import PatchTestResultsOverTime from '../patch-test-results-over-time.vue'

describe('PatchTestResultsOverTime', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchTestResultsOverTime).exists()).toBe(true)
  })

  it('hasData false for empty', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime, { props: { data: [] } })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData false when every execution status is 0', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime, {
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

  it('hasData true when only successful > 0', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime, {
      props: {
        data: [
          {
            name: 'Office 1',
            points: [
              { key: 'successful', y: 5 },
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

  it('hasData true when only failed > 0', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime, {
      props: {
        data: [
          {
            name: 'Office 1',
            points: [
              { key: 'successful', y: 0 },
              { key: 'failed', y: 3 },
              { key: 'installing', y: 0 },
              { key: 'other', y: 0 },
            ],
          },
        ],
      },
    })
    expect(wrapper.vm.hasData).toBe(true)
  })

  it('hasData true when only installing > 0', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime, {
      props: {
        data: [
          {
            name: 'Office 1',
            points: [
              { key: 'successful', y: 0 },
              { key: 'failed', y: 0 },
              { key: 'installing', y: 2 },
              { key: 'other', y: 0 },
            ],
          },
        ],
      },
    })
    expect(wrapper.vm.hasData).toBe(true)
  })

  it('hasData true when only other > 0', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime, {
      props: {
        data: [
          {
            name: 'Office 1',
            points: [
              { key: 'successful', y: 0 },
              { key: 'failed', y: 0 },
              { key: 'installing', y: 0 },
              { key: 'other', y: 1 },
            ],
          },
        ],
      },
    })
    expect(wrapper.vm.hasData).toBe(true)
  })

  it('hasData false when data is null/undefined', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime, {
      props: { data: null },
    })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('formatNumber handles null', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime)
    expect(wrapper.vm.formatNumber(null)).toBe('0')
  })

  it('formatNumber handles undefined', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime)
    expect(wrapper.vm.formatNumber(undefined)).toBe('0')
  })

  it('formatNumber formats positive number', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime)
    expect(wrapper.vm.formatNumber(5000)).toBe('5,000')
  })

  it('formatNumber formats zero', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime)
    expect(wrapper.vm.formatNumber(0)).toBe('0')
  })

  it('createStackedBarChart is called when data has values', async () => {
    const Highcharts = (await import('highcharts')).default
    Highcharts.chart.mockClear()
    const wrapper = shallowMount(PatchTestResultsOverTime, {
      props: {
        data: [
          {
            name: 'Office1',
            points: [
              { key: 'successful', y: 5 },
              { key: 'failed', y: 1 },
              { key: 'installing', y: 2 },
              { key: 'other', y: 0 },
            ],
          },
        ],
      },
    })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(Highcharts.chart).toHaveBeenCalled()
  })

  it('createStackedBarChart is not called when data is empty', async () => {
    const Highcharts = (await import('highcharts')).default
    Highcharts.chart.mockClear()
    shallowMount(PatchTestResultsOverTime, {
      props: { data: [] },
    })
    expect(Highcharts.chart).not.toHaveBeenCalled()
  })

  it('hasData handles multiple items where first has all zeros but second does not', () => {
    const wrapper = shallowMount(PatchTestResultsOverTime, {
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
          {
            name: 'Office 2',
            points: [
              { key: 'successful', y: 1 },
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
})
