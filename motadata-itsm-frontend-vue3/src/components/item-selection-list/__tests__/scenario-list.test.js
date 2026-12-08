import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetScenariosForResourceApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/scenario/scenario-api', () => ({
  getScenariosForResourceApi: (...args) => mockGetScenariosForResourceApi(...args),
}))

import ScenarioList from '../scenario-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'fetchFn', 'columns'],
  template: '<div><slot name="actions" :item="{}" /><slot :items="[]" /></div>',
}

const mountComp = (props = {}) =>
  mount(ScenarioList, {
    props: { moduleName: 'request', resourceId: 1, ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('ScenarioList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct props defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hoverableActions')).toBe(false)
  })

  it('requires moduleName prop', () => {
    const wrapper = mountComp({ moduleName: 'incident' })
    expect(wrapper.props('moduleName')).toBe('incident')
  })

  it('requires resourceId prop', () => {
    const wrapper = mountComp({ resourceId: 42 })
    expect(wrapper.props('resourceId')).toBe(42)
  })

  it('tableColumns includes name, description, actions', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('description')
    expect(keys).toContain('actions')
  })

  it('getScenarios calls getScenariosForResourceApi with correct args', async () => {
    const wrapper = mountComp({ moduleName: 'request', resourceId: 5 })
    const state = wrapper.vm.$.setupState
    await state.getScenarios(10, 0)
    expect(mockGetScenariosForResourceApi).toHaveBeenCalledWith('request', 5, 10, 0)
  })
})
