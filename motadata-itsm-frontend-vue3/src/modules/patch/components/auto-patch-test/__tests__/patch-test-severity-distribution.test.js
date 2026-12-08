import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('highcharts', () => ({ default: { chart: vi.fn(), charts: [] } }))
vi.mock('highcharts/highcharts-more', () => ({}))

import PatchTestSeverityDistribution from '../patch-test-severity-distribution.vue'

describe('PatchTestSeverityDistribution', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchTestSeverityDistribution).exists()).toBe(true)
  })

  it('hasData false for empty', () => {
    const wrapper = shallowMount(PatchTestSeverityDistribution, { props: { data: [] } })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData true when data present', () => {
    const wrapper = shallowMount(PatchTestSeverityDistribution, { props: { data: [{ y: 3 }] } })
    expect(wrapper.vm.hasData).toBe(true)
  })
})
