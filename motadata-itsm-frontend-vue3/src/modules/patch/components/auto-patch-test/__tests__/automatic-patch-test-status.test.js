import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('highcharts', () => ({ default: { chart: vi.fn(), charts: [] } }))
vi.mock('highcharts/highcharts-more', () => ({}))

import AutomaticPatchTestStatus from '../automatic-patch-test-status.vue'

describe('AutomaticPatchTestStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AutomaticPatchTestStatus)
    expect(wrapper.exists()).toBe(true)
  })

  it('hasData returns false when data is empty', () => {
    const wrapper = shallowMount(AutomaticPatchTestStatus, { props: { data: [] } })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData returns false when all y values are 0', () => {
    const wrapper = shallowMount(AutomaticPatchTestStatus, { props: { data: [{ y: 0 }, { y: 0 }] } })
    expect(wrapper.vm.hasData).toBe(false)
  })

  it('hasData returns true when some y > 0', () => {
    const wrapper = shallowMount(AutomaticPatchTestStatus, { props: { data: [{ y: 5 }, { y: 0 }] } })
    expect(wrapper.vm.hasData).toBe(true)
  })
})
