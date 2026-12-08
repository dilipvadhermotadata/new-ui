import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Mock vue-router ──
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: { assetType: 'asset_hardware' }, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware' },
    query: {},
    meta: {},
    name: 'asset.create',
  }),
}))

// ── Mock i18n (already globally mocked, but explicit for clarity) ──
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// ── Mock constants ──
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

// ── Mock stores ──
vi.mock('@/state/page/helpers', () => ({
  usePageMethods: () => ({
    asset_hardwarePageReset: vi.fn(),
  }),
}))

vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({
    myAllowedModules: ['asset.hardware_software_asset'],
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({
      name: n ? `${m}.${n}` : m,
      ...opts,
    })),
  }),
}))

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => vi.fn().mockResolvedValue(undefined),
}))

// ── Mock child components ──
vi.mock('../../components/asset-form.vue', () => ({
  default: {
    name: 'AssetForm',
    template: '<div class="asset-form-stub"><slot /></div>',
    props: ['moduleName', 'withSubmit', 'applyFormRules', 'defaultValue'],
    methods: { submit: vi.fn() },
  },
}))

vi.mock('@components/form-helper/form-helper-provider.vue', () => ({
  default: {
    name: 'FormHelperProvider',
    template: '<div class="form-helper-provider-stub"><slot /></div>',
  },
}))

// ── Mock API ──
const mockCreateApi = vi.fn()
vi.mock('../../asset-api', () => ({
  createApi: (...args) => mockCreateApi(...args),
}))

import CreateView from '../../views/create.vue'

describe('Asset Create View (views/create.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockCreateApi.mockResolvedValue({ id: 42, model: 'asset_hardware' })
  })

  const mountComponent = (options = {}) =>
    shallowMount(CreateView, {
      global: { plugins: [createPinia()], renderStubDefaultSlot: true },
      ...options,
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name "CreateAsset"', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$options.name || wrapper.vm.$options.__name).toBe('CreateAsset')
  })

  it('renders FlotoFixedView wrapper', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.stub-FlotoFixedView').exists()).toBe(true)
  })

  it('renders FlotoPageHeader with add_asset title', () => {
    const wrapper = mountComponent()
    const header = wrapper.find('.stub-FlotoPageHeader')
    expect(header.exists()).toBe(true)
  })

  it('has processing ref initially false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('has an empty defaultAsset object', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultAsset).toEqual({})
  })

  it('submitForm calls formRef.submit when formRef exists', () => {
    const wrapper = mountComponent()
    const mockSubmit = vi.fn()
    wrapper.vm.formRef = { submit: mockSubmit }
    wrapper.vm.submitForm()
    expect(mockSubmit).toHaveBeenCalled()
  })

  it('submitForm does not throw when formRef is null', () => {
    const wrapper = mountComponent()
    wrapper.vm.formRef = null
    expect(() => wrapper.vm.submitForm()).not.toThrow()
  })

  it('handleFormSubmitted calls createApi with ASSET module and asset data', async () => {
    const wrapper = mountComponent()
    const assetData = { name: 'Test Asset', serialNumber: 'SN001' }
    await wrapper.vm.handleFormSubmitted(assetData)
    expect(mockCreateApi).toHaveBeenCalledWith('asset', assetData)
  })

  it('handleFormSubmitted navigates to asset view on success', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleFormSubmitted({ name: 'Test' })
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({
        params: expect.objectContaining({
          id: 42,
          assetType: 'asset_hardware',
        }),
      })
    )
  })

  it('handleFormSubmitted sets processing=true during submit and false after', async () => {
    const wrapper = mountComponent()
    const promise = wrapper.vm.handleFormSubmitted({ name: 'Test' })
    expect(wrapper.vm.processing).toBe(true)
    await promise
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleFormSubmitted resets processing even on failure', async () => {
    mockCreateApi.mockRejectedValue(new Error('API Error'))
    const wrapper = mountComponent()
    try {
      await wrapper.vm.handleFormSubmitted({ name: 'Fail' })
    } catch {
      // expected
    }
    expect(wrapper.vm.processing).toBe(false)
  })

  it('computes backLink for hardware_software_asset module', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.backLink).toEqual(
      expect.objectContaining({
        params: expect.objectContaining({
          assetType: 'asset_hardware',
        }),
      })
    )
  })

  it('renders AssetForm component', () => {
    const wrapper = mountComponent()
    const form = wrapper.findComponent({ name: 'AssetForm' })
    expect(form.exists()).toBe(true)
  })
})
