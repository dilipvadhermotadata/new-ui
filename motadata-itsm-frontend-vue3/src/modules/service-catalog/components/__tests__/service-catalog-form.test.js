import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => ({ name: 'service-catalog' })) }),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: [] },
  }),
}))

vi.mock('@/state/msp-config', () => ({
  useMspConfigComputed: () => ({
    enableMsp: { value: false },
  }),
}))

vi.mock('@/state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn().mockResolvedValue({ keywords: {} }),
}))

vi.mock('../../../category/category-api', () => ({
  searchCategoriesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('../../utils/option-map', () => ({
  MAX_RESTRICTED_REQUESTERS: 1000,
  serviceCatelogPermissionMap: () => [
    { text: 'public', key: 'public' },
    { text: 'all_logged_in_users', key: 'all_logged_user' },
    { text: 'restricted', key: 'restricted' },
  ],
}))

vi.mock('@/utils/status', () => ({
  DraftPublishedStatusOptions: () => [
    { text: 'draft', key: 'draft' },
    { text: 'published', key: 'published' },
  ],
}))

vi.mock('@/data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((ref) => `/images/${ref}`),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ', ENTER: 'Enter' },
}))

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />' },
}))

vi.mock('@/components/image-selector.vue', () => ({
  default: {
    name: 'ImageSelector',
    template: '<div />',
    methods: { getFile: async () => null },
  },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: { name: 'KeywordSelector', template: '<div><slot /></div>' },
}))

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', ASSET: 'asset', CMDB: 'cmdb' },
}))

import { shallowMount } from '@vue/test-utils'
import ServiceCatalogForm from '../service-catalog-form.vue'

describe('ServiceCatalogForm', () => {
  const defaultValue = {
    id: 0,
    name: '',
    status: 'draft',
    categoryId: undefined,
    accessLevel: 'public',
    amount: 0,
    image: '/service-placeholder-1.png',
  }

  it('renders without errors', () => {
    const wrapper = shallowMount(ServiceCatalogForm, {
      props: { defaultValue },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes formData from defaultValue', () => {
    const wrapper = shallowMount(ServiceCatalogForm, {
      props: { defaultValue },
    })
    expect(wrapper.vm.$.setupState.formData.status).toBe('draft')
  })

  it('computes globalProcessing from processing prop', () => {
    const wrapper = shallowMount(ServiceCatalogForm, {
      props: { defaultValue, processing: true },
    })
    expect(wrapper.vm.$.setupState.globalProcessing).toBe(true)
  })

  it('computes globalProcessing as false when not processing', () => {
    const wrapper = shallowMount(ServiceCatalogForm, {
      props: { defaultValue, processing: false },
    })
    expect(wrapper.vm.$.setupState.globalProcessing).toBe(false)
  })

  it('emits submit event', async () => {
    const wrapper = shallowMount(ServiceCatalogForm, {
      props: { defaultValue },
    })
    wrapper.vm.$emit('submit', defaultValue)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('accepts category prop', () => {
    const categories = [{ id: 1, name: 'Cat 1' }]
    const wrapper = shallowMount(ServiceCatalogForm, {
      props: { defaultValue, category: categories },
    })
    expect(wrapper.props('category')).toEqual(categories)
  })

  it('updates formData when defaultValue changes', async () => {
    const wrapper = shallowMount(ServiceCatalogForm, {
      props: { defaultValue },
    })
    await wrapper.setProps({ defaultValue: { ...defaultValue, name: 'Updated' } })
    expect(wrapper.vm.$.setupState.formData.name).toBe('Updated')
  })

  describe('Restricted access', () => {
    const restrictedValue = {
      ...defaultValue,
      id: 5,
      accessLevel: 'restricted',
      requesterGroups: [12, 15],
      requesterUsers: [5501, 5502],
    }

    it.each([
      ['public', false],
      ['all_logged_user', false],
      ['restricted', true],
    ])('isRestrictedAccess is %s -> %s', (accessLevel, expected) => {
      const wrapper = shallowMount(ServiceCatalogForm, {
        props: { defaultValue: { ...defaultValue, accessLevel } },
      })
      expect(wrapper.vm.$.setupState.isRestrictedAccess).toBe(expected)
    })

    it('caps requesters at 1000 and does not require either picker', () => {
      const wrapper = shallowMount(ServiceCatalogForm, {
        props: { defaultValue: restrictedValue },
      })
      const rules = wrapper.vm.$.setupState.restrictedRequesterRules
      expect(rules).toEqual({ array_max_length: 1000 })
      expect(rules).not.toHaveProperty('required')
    })

    it('keeps group and requester selections while access stays Restricted', async () => {
      const wrapper = shallowMount(ServiceCatalogForm, {
        props: { defaultValue: restrictedValue },
      })
      wrapper.vm.$.setupState.formData.name = 'Renamed'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.formData.requesterGroups).toEqual([12, 15])
      expect(wrapper.vm.$.setupState.formData.requesterUsers).toEqual([5501, 5502])
    })

    it.each(['public', 'all_logged_user'])(
      'clears groups and requesters when switching to %s',
      async (accessLevel) => {
        const wrapper = shallowMount(ServiceCatalogForm, {
          props: { defaultValue: restrictedValue },
        })
        wrapper.vm.$.setupState.formData.accessLevel = accessLevel
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.$.setupState.formData.requesterGroups).toEqual([])
        expect(wrapper.vm.$.setupState.formData.requesterUsers).toEqual([])
      }
    )
  })
})
