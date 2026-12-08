import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

import ExecutionLogViewInputOutputData from '../components/execution-log/view-input-output-data.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(ExecutionLogViewInputOutputData, {
    props: {
      item: {
        inputData: { key: 'value' },
        outputData: { result: 'ok' },
        nodeType: 'action',
      },
      ...propsOverrides,
    },
    global: {
      stubs: {
        MTab: { template: '<div><slot /></div>', props: ['modelValue'] },
        MTabPane: { template: '<div><slot /></div>', props: ['tab'] },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('ExecutionLogViewInputOutputData', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = ExecutionLogViewInputOutputData.name || ExecutionLogViewInputOutputData.__name
    expect(name).toBe('ExecutionLogViewInputOutputData')
  })

  it('renders node_details heading', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('node_details')
  })

  it('displays formatted input data', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('"key"')
    expect(wrapper.text()).toContain('"value"')
  })

  it('displays no_data when inputData is null', () => {
    const wrapper = createWrapper({
      item: { inputData: null, outputData: null, nodeType: 'action' },
    })
    expect(wrapper.text()).toContain('no_data')
  })

  it('shows output data for non-loop nodes', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('"result"')
  })

  it('hides output tab for loop nodes', () => {
    const wrapper = createWrapper({
      item: { inputData: {}, outputData: {}, nodeType: 'loop' },
    })
    const tabPanes = wrapper.findAllComponents({ name: 'MTabPane' })
    // Should have input tab but not output tab
    const outputTab = tabPanes.filter((tp) => tp.props('tab') === 'output')
    expect(outputTab.length).toBe(0)
  })

  it('shows error tab when errorMessage is present', () => {
    const wrapper = createWrapper({
      item: { inputData: {}, outputData: {}, nodeType: 'action', errorMessage: 'Something failed' },
    })
    expect(wrapper.text()).toContain('Something failed')
  })

  it('does not show error tab when errorMessage is absent', () => {
    const wrapper = createWrapper()
    const tabPanes = wrapper.findAllComponents({ name: 'MTabPane' })
    const errorTab = tabPanes.filter((tp) => tp.props('tab') === 'error')
    expect(errorTab.length).toBe(0)
  })
})
