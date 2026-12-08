import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/modules/scenario/scenario-api', () => ({
  executeScenarioApi: vi.fn().mockResolvedValue({}),
}))

import ScenarioAction from '../../../components/action-menu-items/scenario.vue'

describe('scenario.vue', () => {
  const mount = (props = {}) =>
    shallowMount(ScenarioAction, {
      props: { title: 'Scenarios', moduleName: 'request', resourceId: 1, show: true, ...props },
      global: {
        stubs: {
          ScenarioList: { template: '<div><slot name="action" :item="{ id: 10 }" /></div>' },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = mount()
    expect(wrapper.props('moduleName')).toBe('request')
    expect(wrapper.props('resourceId')).toBe(1)
  })

  it('calls executeScenarioApi on execute', async () => {
    const { executeScenarioApi } = await import('@/modules/scenario/scenario-api')
    const wrapper = mount()
    // The ScenarioList stub renders the action slot with item.id = 10
    await wrapper.find('#execute-btn').trigger('click')
    expect(executeScenarioApi).toHaveBeenCalledWith(10, 1)
  })
})
