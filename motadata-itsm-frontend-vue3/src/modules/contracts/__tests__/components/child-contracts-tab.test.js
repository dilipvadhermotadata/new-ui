import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))

const mockGetChildContractsApi = vi.hoisted(() => vi.fn())

vi.mock('@/modules/contracts/contracts-api', () => ({
  getChildContractsApi: mockGetChildContractsApi,
}))

vi.mock('@/components/item-selection-list/contract-list.vue', () => ({
  default: {
    name: 'ContractSelectionList',
    template: '<div class="contract-selection-list-stub" />',
    props: ['disabled', 'fetchFn', 'searchable', 'showNoData', 'hasActions'],
  },
}))

vi.mock('@/components/export/detail-tab-download-button.vue', () => ({
  default: {
    name: 'DetailTabDownloadButton',
    props: ['parentModel', 'detailTab', 'resource', 'tabLabel'],
    template: '<div />',
  },
}))

import ChildContractsTab from '../../components/child-contracts-tab.vue'

describe('ChildContractsTab', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'CON-10' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) =>
    shallowMount(ChildContractsTab, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resourceId prop as Number', () => {
    const wrapper = mountComponent({ props: { resourceId: 55 } })
    expect(wrapper.props('resourceId')).toBe(55)
  })

  it('has disabled prop defaulting to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('renders ContractSelectionList stub', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    expect(list.exists()).toBe(true)
  })

  it('passes disabled as always true to ContractSelectionList', () => {
    // In the source, disabled is hardcoded as a boolean attribute (always true)
    const wrapper = mountComponent({ props: { resourceId: 10, disabled: false } })
    // The disabled attribute is always present on ContractSelectionList regardless of prop
    expect(wrapper.html()).toContain('disabled')
  })

  it('passes fetchFn to ContractSelectionList', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    expect(list.props('fetchFn')).toBeTypeOf('function')
  })

  it('fetchContractFn calls getChildContractsApi with resourceId, limit, offset', () => {
    mockGetChildContractsApi.mockReturnValue(Promise.resolve({ items: [] }))
    const wrapper = mountComponent({ props: { resourceId: 20 } })
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    const fetchFn = list.props('fetchFn')

    fetchFn(undefined, undefined, 25, 5)

    expect(mockGetChildContractsApi).toHaveBeenCalledWith(20, 25, 5)
  })

  it('passes searchable as false to ContractSelectionList', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    expect(list.props('searchable')).toBe(false)
  })

  it('passes hasActions as false to ContractSelectionList', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    expect(list.props('hasActions')).toBe(false)
  })

  // The V2 tabs show the illustrated empty state, not the inline "No Data Found".
  it('asks the list for a titled empty state', () => {
    const list = mountComponent().findComponent({ name: 'ContractSelectionList' })
    expect(list.attributes('empty-title')).toBe('no_child_contracts_yet')
    expect(list.attributes('empty-subtitle')).toBe('no_child_contracts_yet_subtitle')
    expect(list.attributes('empty-icon')).toBe('lucide-copy')
  })
  describe('detail-tab download button', () => {
    const downloadBtn = (wrapper) => wrapper.findComponent({ name: 'DetailTabDownloadButton' })

    const resolveFetch = async (wrapper, items) => {
      mockGetChildContractsApi.mockResolvedValue({ items, total: items.length })
      const list = wrapper.findComponent({ name: 'ContractSelectionList' })
      const result = await list.props('fetchFn')(undefined, undefined, 25, 0)
      await wrapper.vm.$nextTick()
      return result
    }

    it('is hidden until the first fetch resolves rows', () => {
      expect(downloadBtn(mountComponent()).exists()).toBe(false)
    })

    it('is shown with the child-contract tab key once rows exist', async () => {
      const wrapper = mountComponent()
      await resolveFetch(wrapper, [{ id: 2 }])
      const btn = downloadBtn(wrapper)
      expect(btn.exists()).toBe(true)
      expect(btn.props('parentModel')).toBe('contract')
      expect(btn.props('detailTab')).toBe('contract_child')
      expect(btn.props('tabLabel')).toBe('child_contract')
      expect(btn.props('resource')).toEqual({ id: 10, name: 'CON-10' })
    })

    it('stays hidden when the tab is empty', async () => {
      const wrapper = mountComponent()
      await resolveFetch(wrapper, [])
      expect(downloadBtn(wrapper).exists()).toBe(false)
    })

    it('returns the list payload unchanged', async () => {
      const wrapper = mountComponent()
      const result = await resolveFetch(wrapper, [{ id: 3 }])
      expect(result).toEqual({ items: [{ id: 3 }], total: 1 })
    })
  })
})
