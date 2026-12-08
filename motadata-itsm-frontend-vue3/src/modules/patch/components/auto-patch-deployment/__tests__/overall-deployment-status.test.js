import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('highcharts', () => ({ default: { chart: vi.fn(), charts: [] } }))
vi.mock('highcharts/highcharts-more', () => ({}))

import OverallDeploymentStatus from '../overall-deployment-status.vue'

describe('OverallDeploymentStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(shallowMount(OverallDeploymentStatus).exists()).toBe(true)
  })

  it('hasData false for empty', () => {
    const wrapper = shallowMount(OverallDeploymentStatus, { props: { data: [] } })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData false when all zero', () => {
    const wrapper = shallowMount(OverallDeploymentStatus, { props: { data: [{ y: 0 }] } })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData true when data present', () => {
    const wrapper = shallowMount(OverallDeploymentStatus, { props: { data: [{ y: 10 }] } })
    expect(wrapper.vm.hasData).toBe(true)
  })
})
