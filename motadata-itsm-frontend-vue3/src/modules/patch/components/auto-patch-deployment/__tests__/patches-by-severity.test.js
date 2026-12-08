import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('highcharts', () => ({ default: { chart: vi.fn(), charts: [] } }))
vi.mock('highcharts/highcharts-more', () => ({}))

import PatchesBySeverity from '../patches-by-severity.vue'

describe('PatchesBySeverity', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchesBySeverity).exists()).toBe(true)
  })

  it('hasData false for empty', () => {
    const wrapper = shallowMount(PatchesBySeverity, { props: { data: [] } })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData true when data present', () => {
    const wrapper = shallowMount(PatchesBySeverity, { props: { data: [{ y: 5 }] } })
    expect(wrapper.vm.hasData).toBe(true)
  })
})
