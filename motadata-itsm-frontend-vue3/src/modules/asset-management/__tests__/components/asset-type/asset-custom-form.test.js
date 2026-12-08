import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@src/workers', () => ({ hierarchyWorker: { someMethod: vi.fn() } }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({ assetTypes: { value: [] } })),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({ ciTypes: { value: [] } })),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))
vi.mock('@/modules/form/state', () => ({
  methods: {
    setCurrentModule: vi.fn(),
    init: vi.fn(() => Promise.resolve([])),
    setParentResourceId: vi.fn(),
    setFormElements: vi.fn(),
    setLoading: vi.fn(),
    setInitialized: vi.fn(),
    setUsedSystemControls: vi.fn(),
  },
}))
vi.mock('@/modules/form/form-api', () => ({
  getFormApi: vi.fn(() => Promise.resolve({ id: 1, fields: [], systemFields: [] })),
}))
vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn((fields) => fields),
  customFieldForAssetType: vi.fn((_, fields) => fields),
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
}))
vi.mock('@/modules/asset/helpers/asset', () => ({
  propertyComponentFieldMap: vi.fn(() => ({})),
  assetPropertyMap: vi.fn(() => ({})),
  assetComponentMap: vi.fn(() => ({})),
}))
vi.mock('@/data/recursive', () => ({
  findValuePath: vi.fn(() => []),
}))

import AssetCustomForm from '../../../components/asset-type/asset-custom-form.vue'

describe('AssetCustomForm', () => {
  const filedAttributes = { assetTypeId: 'all' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetCustomForm, {
      props: { filedAttributes, moduleName: 'asset', type: 'custom' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts filedAttributes prop', () => {
    const wrapper = shallowMount(AssetCustomForm, {
      props: { filedAttributes, moduleName: 'asset', type: 'custom' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('filedAttributes')).toEqual(filedAttributes)
  })

  it('accepts type prop', () => {
    const wrapper = shallowMount(AssetCustomForm, {
      props: { filedAttributes, moduleName: 'asset', type: 'cpu' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('type')).toBe('cpu')
  })

  it('defaults accordianView to false', () => {
    const wrapper = shallowMount(AssetCustomForm, {
      props: { filedAttributes, moduleName: 'asset', type: 'custom' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('accordianView')).toBe(false)
  })
})

import { mount, flushPromises } from '@vue/test-utils'
import { methods } from '@/modules/form/state'
import { getFormApi } from '@/modules/form/form-api'
import {
  customFieldsForAllAssetType,
  customFieldForAssetType,
} from '@/modules/asset/helpers/asset-custom-fields'
import { propertyComponentFieldMap } from '@/modules/asset/helpers/asset'

describe('AssetCustomForm behaviour', () => {
  const slotStub = { template: '<div><slot name="header" /><slot /><slot name="submit" /></div>' }
  const global = {
    stubs: {
      MCollapse: slotStub,
      MCollapsePanel: slotStub,
      FlotoForm: slotStub,
      Controls: true,
      Preview: true,
      PropertyComponentForm: true,
    },
  }
  const fields = [{ attributes: { model: 'asset' }, id: 1 }, { id: 2 }]

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getFormApi.mockResolvedValue({ id: 9, fields, systemFields: ['s'] })
    methods.init.mockResolvedValue([])
  })

  it('renders accordion view with system and custom fields headers', () => {
    const wrapper = mount(AssetCustomForm, {
      props: {
        filedAttributes: { assetTypeId: 'all' },
        moduleName: 'asset',
        type: 'custom',
        accordianView: true,
      },
      global,
    })
    expect(wrapper.text()).toContain('system_fields')
    expect(wrapper.text()).toContain('custom_fields')
  })

  it('uses property component field map when type is not custom', () => {
    propertyComponentFieldMap.mockReturnValueOnce({ cpu: { a: 1 } })
    const wrapper = mount(AssetCustomForm, {
      props: {
        filedAttributes: { assetTypeId: 'all' },
        moduleName: 'asset',
        type: 'cpu',
        accordianView: true,
      },
      global,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('for all types uses customFieldsForAllAssetType and finishes init', async () => {
    mount(AssetCustomForm, {
      props: { filedAttributes: { assetTypeId: 'all' }, moduleName: 'asset', type: 'custom' },
      global,
    })
    await flushPromises()
    expect(methods.setCurrentModule).toHaveBeenCalledWith('asset')
    expect(methods.setParentResourceId).toHaveBeenCalledWith(9)
    expect(customFieldsForAllAssetType).toHaveBeenCalledWith([fields[0]], 'asset')
    expect(methods.setFormElements).toHaveBeenCalledWith([fields[0]])
    expect(methods.setLoading).toHaveBeenCalledWith(false)
    expect(methods.setInitialized).toHaveBeenCalledWith(true)
    expect(methods.setUsedSystemControls).toHaveBeenCalledWith(['s'])
  })

  it('filters by asset type when no property/component type', async () => {
    mount(AssetCustomForm, {
      props: { filedAttributes: { assetTypeId: '5' }, moduleName: 'asset', type: 'custom' },
      global,
    })
    await flushPromises()
    expect(customFieldForAssetType).toHaveBeenCalledTimes(1)
    expect(customFieldForAssetType.mock.calls[0].length).toBe(3)
  })

  it('passes property type', async () => {
    mount(AssetCustomForm, {
      props: {
        filedAttributes: { assetTypeId: '5', assetPropertyType: 'cpu' },
        moduleName: 'asset',
        type: 'custom',
      },
      global,
    })
    await flushPromises()
    expect(customFieldForAssetType.mock.calls[0][3]).toBe('cpu')
  })

  it('passes component type', async () => {
    mount(AssetCustomForm, {
      props: {
        filedAttributes: { assetTypeId: '5', assetComponentType: 'usb' },
        moduleName: 'asset',
        type: 'custom',
      },
      global,
    })
    await flushPromises()
    expect(customFieldForAssetType.mock.calls[0][4]).toBe('usb')
  })
})
