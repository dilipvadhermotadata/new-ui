import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetNetworkScanApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/asset-management/api/network-scan-api', () => ({
  getNetworkScanApi: (...args) => mockGetNetworkScanApi(...args),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v),
}))

import NetworkList from '../network-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'fetchFn', 'columns', 'selectable', 'maxAllowedSelection'],
  template: '<div><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(NetworkList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('NetworkList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct props defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('maxAllowedSelection')).toBe(1)
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
  })

  it('tableColumns includes name and createdBy by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('createdBy')
  })

  it('tableColumns excludes actions when hasActions is false', () => {
    const wrapper = mountComp({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('getNetworks calls getNetworkScanApi', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getNetworks(10, 0)
    expect(mockGetNetworkScanApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })
})
