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

const mockGetRenewalContractsApi = vi.hoisted(() => vi.fn())

vi.mock('@modules/contracts/contracts-api', () => ({
  getRenewalContractsApi: mockGetRenewalContractsApi,
}))

vi.mock('@/components/item-selection-list/contract-list.vue', () => ({
  default: {
    name: 'ContractSelectionList',
    template: '<div class="contract-selection-list-stub" />',
    props: ['disabled', 'fetchFn', 'hiddenColumns', 'searchable', 'showNoData', 'hasActions'],
  },
}))

vi.mock('@/components/export/detail-tab-download-button.vue', () => ({
  default: {
    name: 'DetailTabDownloadButton',
    props: ['parentModel', 'detailTab', 'resource', 'tabLabel'],
    template: '<div />',
  },
}))

import RenewalContractsTab from '../../components/renewal-contracts-tab.vue'

describe('RenewalContractsTab', () => {
  const defaultProps = {
    resourceId: 42,
    resource: { id: 42, name: 'CON-42' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) =>
    shallowMount(RenewalContractsTab, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resourceId prop as Number', () => {
    const wrapper = mountComponent({ props: { resourceId: 99 } })
    expect(wrapper.props('resourceId')).toBe(99)
  })

  it('has disabled prop defaulting to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('passes disabled prop to ContractSelectionList', () => {
    const wrapper = mountComponent({ props: { resourceId: 42, disabled: true } })
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    expect(list.exists()).toBe(true)
    expect(list.props('disabled')).toBe(true)
  })

  it('renders ContractSelectionList stub', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    expect(list.exists()).toBe(true)
  })

  it('passes fetchFn to ContractSelectionList', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    expect(list.props('fetchFn')).toBeTypeOf('function')
  })

  it('fetchContractFn calls getRenewalContractsApi with resourceId, limit, offset', () => {
    mockGetRenewalContractsApi.mockReturnValue(Promise.resolve({ items: [] }))
    const wrapper = mountComponent({ props: { resourceId: 7 } })
    const list = wrapper.findComponent({ name: 'ContractSelectionList' })
    const fetchFn = list.props('fetchFn')

    fetchFn(undefined, undefined, 10, 0)

    expect(mockGetRenewalContractsApi).toHaveBeenCalledWith(7, 10, 0)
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
    expect(list.attributes('empty-title')).toBe('no_renewals_yet')
    expect(list.attributes('empty-subtitle')).toBe('no_renewals_yet_subtitle')
    expect(list.attributes('empty-icon')).toBe('sync')
  })
  describe('detail-tab download button', () => {
    const downloadBtn = (wrapper) => wrapper.findComponent({ name: 'DetailTabDownloadButton' })

    const resolveFetch = async (wrapper, items) => {
      mockGetRenewalContractsApi.mockResolvedValue({ items, total: items.length })
      const list = wrapper.findComponent({ name: 'ContractSelectionList' })
      const result = await list.props('fetchFn')(undefined, undefined, 25, 0)
      await wrapper.vm.$nextTick()
      return result
    }

    it('is hidden until the first fetch resolves rows', () => {
      expect(downloadBtn(mountComponent()).exists()).toBe(false)
    })

    it('is shown with the renewal tab key once rows exist', async () => {
      const wrapper = mountComponent()
      await resolveFetch(wrapper, [{ id: 5 }])
      const btn = downloadBtn(wrapper)
      expect(btn.exists()).toBe(true)
      expect(btn.props('parentModel')).toBe('contract')
      expect(btn.props('detailTab')).toBe('contract_renewal')
      expect(btn.props('tabLabel')).toBe('renewal')
      expect(btn.props('resource')).toEqual({ id: 42, name: 'CON-42' })
    })

    it('stays hidden when the tab is empty', async () => {
      const wrapper = mountComponent()
      await resolveFetch(wrapper, [])
      expect(downloadBtn(wrapper).exists()).toBe(false)
    })

    it('returns the list payload unchanged', async () => {
      const wrapper = mountComponent()
      const result = await resolveFetch(wrapper, [{ id: 6 }])
      expect(result).toEqual({ items: [{ id: 6 }], total: 1 })
    })
  })
})
