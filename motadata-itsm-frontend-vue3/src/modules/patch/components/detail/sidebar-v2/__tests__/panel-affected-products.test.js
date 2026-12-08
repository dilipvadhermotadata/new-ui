import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __tc: (k) => k,
  }),
}))

vi.mock('@/modules/patch/patch-api', () => ({
  searchOsApplicationApi: vi.fn(),
}))
vi.mock('@modules/patch-management/patch-management-api', () => ({
  getAllLanguagesApi: vi.fn(),
}))

import { searchOsApplicationApi } from '@/modules/patch/patch-api'
import { getAllLanguagesApi } from '@modules/patch-management/patch-management-api'
import PanelAffectedProducts from '@/modules/patch/components/detail/sidebar-v2/panel-affected-products.vue'

const baseResource = {
  id: 1,
  affectedProducts: ['p1', 'p2'],
  platform: 'windows',
  languageSupported: ['en'],
}

describe('PanelAffectedProducts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchOsApplicationApi.mockResolvedValue({
      items: [
        { id: 'p1', name: 'Windows 10', productType: 'os' },
        { id: 'p2', name: 'App A', productType: 'application' },
      ],
    })
    getAllLanguagesApi.mockResolvedValue({ languageMap: { en: 'English' } })
  })

  function mountPanel(props = {}) {
    return shallowMount(PanelAffectedProducts, {
      props: {
        resource: baseResource,
        ...props,
      },
    })
  }

  it('fetches products and languages on mount', () => {
    mountPanel()
    expect(searchOsApplicationApi).toHaveBeenCalledWith(
      { ids: baseResource.affectedProducts, platform: baseResource.platform },
      null,
      1000,
      0
    )
    expect(getAllLanguagesApi).toHaveBeenCalled()
  })

  it('renders a card for every fetched product once loaded', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    const items = wrapper.findAll('.card-list-item')
    expect(items).toHaveLength(2)
    expect(items[0].text()).toContain('Windows 10')
    expect(items[1].text()).toContain('App A')
  })

  it('renders the empty state when no products are returned', async () => {
    searchOsApplicationApi.mockResolvedValue({ items: [] })
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.find('.overview-empty').exists()).toBe(true)
    expect(wrapper.find('.overview-empty').text()).toBe('no_affected_products_found')
  })

  it('slices the visible items to the limit prop when provided', async () => {
    const wrapper = mountPanel({ limit: 1 })
    await flushPromises()
    expect(wrapper.findAll('.card-list-item')).toHaveLength(1)
  })

  it('exposes extraCount reflecting items beyond the limit', async () => {
    const wrapper = mountPanel({ limit: 1 })
    await flushPromises()
    expect(wrapper.vm.extraCount).toBe(1)
  })

  it('exposes extraCount equal to total items when no limit is set (limit defaults to 0)', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.vm.extraCount).toBe(2)
  })

  it('refetches products when resource.affectedProducts changes', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    searchOsApplicationApi.mockClear()
    await wrapper.setProps({ resource: { ...baseResource, affectedProducts: ['p3'] } })
    expect(searchOsApplicationApi).toHaveBeenCalledWith(
      { ids: ['p3'], platform: baseResource.platform },
      null,
      1000,
      0
    )
  })

  it('exposes loading state via defineExpose', () => {
    const wrapper = mountPanel()
    expect(wrapper.vm.loading).toBe(true)
  })

  it('sets loading to false after products resolve', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
  })

  // The global FlotoCardList stub drops the #header slot, and i18n-t has no
  // plugin here — render both so the bolded count is reachable.
  const headerStubs = {
    FlotoCardList: {
      props: ['items'],
      template: '<div><div class="list-header"><slot name="header" /></div></div>',
    },
    'i18n-t': {
      props: ['keypath', 'plural', 'tag'],
      template:
        '<span class="i18n-t" :data-keypath="keypath" :data-plural="plural"><slot name="count" /></span>',
    },
  }

  it('renders the affected-products count bold through the i18n count slot', async () => {
    const wrapper = shallowMount(PanelAffectedProducts, {
      props: { resource: baseResource },
      global: { stubs: headerStubs },
    })
    await flushPromises()
    const msg = wrapper.find('.i18n-t')
    expect(msg.attributes('data-keypath')).toBe('products_affected_count')
    expect(msg.attributes('data-plural')).toBe('2')
    expect(msg.find('.detail-title').text()).toBe('2')
  })
})
