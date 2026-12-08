import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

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
vi.mock('@constants', () => ({
  default: { ASSET_CONFIGURATION: 'asset_configuration' },
}))
vi.mock(
  '../../../api/asset-configuration-api.js',
  () => ({
    getAssetConfigurationComputersApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  }),
  { virtual: true }
)
vi.mock(
  '../../../api/discovery-agents-api.js',
  () => ({
    getDiscoveryAgentsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  }),
  { virtual: true }
)
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn(() => ({})),
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))
vi.mock('@/utils/table', () => ({
  calculateTableHeight: vi.fn(() => 300),
}))

import { getAssetConfigurationComputersApi } from '../../../api/asset-configuration-api.js'
import { getDiscoveryAgentsApi } from '../../../api/discovery-agents-api.js'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import AssetConfigurationForm from '../../../components/asset-configuration/asset-configuration-form.vue'

describe('AssetConfigurationForm', () => {
  const defaultValue = {
    displayName: '',
    installAfterTime: 0,
    expireTime: 0,
    usbConfigItems: [],
    endPointIds: [],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetConfigurationForm, {
      props: { moduleName: 'asset_configuration', modelValue: defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetConfigurationForm, {
      props: { moduleName: 'asset_configuration', modelValue: defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset_configuration')
  })

  it('accepts disable prop', () => {
    const wrapper = shallowMount(AssetConfigurationForm, {
      props: { moduleName: 'asset_configuration', modelValue: defaultValue, disable: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disable')).toBe(true)
  })

  it('defaults withSubmit to true', () => {
    const wrapper = shallowMount(AssetConfigurationForm, {
      props: { moduleName: 'asset_configuration', modelValue: defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('withSubmit')).toBe(true)
  })

  it('exposes submit method', () => {
    const wrapper = shallowMount(AssetConfigurationForm, {
      props: { moduleName: 'asset_configuration', modelValue: defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  // Computer→Endpoint rename: without item-label the selection component falls
  // back to its 'computer' default and renders "Add Computers". The block only
  // renders once a USB config item is selected, hence the usbConfigItems seed.
  it('passes item-label="endpoint" to ComputerSelectionComponent', () => {
    const wrapper = shallowMount(AssetConfigurationForm, {
      props: {
        moduleName: 'asset_configuration',
        modelValue: { ...defaultValue, usbConfigItems: [{ id: 1 }] },
      },
      global: { plugins: [createPinia()] },
    })
    const selection = wrapper.findComponent({ name: 'ComputerSelectionComponent' })
    expect(selection.exists()).toBe(true)
    expect(selection.props('itemLabel')).toBe('endpoint')
  })

  describe('behaviour', () => {
    const mountForm = (props = {}) =>
      shallowMount(AssetConfigurationForm, {
        props: {
          moduleName: 'asset_configuration',
          modelValue: { ...defaultValue, usbConfigItems: [{ id: 7 }, { id: 8 }], endPointIds: [3] },
          ...props,
        },
        global: { plugins: [createPinia()] },
      })

    it('emits submit with the working copy when the form is submitted', () => {
      const wrapper = mountForm()
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({
        usbConfigItems: [{ id: 7 }, { id: 8 }],
      })
    })

    it('delegates exposed submit() to the FlotoForm ref', () => {
      const wrapper = mountForm()
      const form = wrapper.findComponent({ name: 'FlotoForm' })
      form.vm.submit = vi.fn()
      wrapper.vm.submit()
      expect(form.vm.submit).toHaveBeenCalled()
    })

    it('updates local state when withSubmit is true', async () => {
      const wrapper = mountForm()
      wrapper.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'Name A')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('uses props.modelValue directly when withSubmit is false', () => {
      const wrapper = mountForm({ withSubmit: false })
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.emitted('submit')[0][0].endPointIds).toEqual([3])
    })

    it('shows retry count only when enableRetryForFail is true', () => {
      const off = mountForm()
      expect(off.find('#retry-count-input').exists()).toBe(false)
      const on = mountForm({
        modelValue: { ...defaultValue, enableRetryForFail: true, usbConfigItems: [] },
      })
      expect(on.find('#retry-count-input').exists()).toBe(true)
    })

    it('fetchComputerFn excludes selected endpoints and passes usb ids', async () => {
      const wrapper = mountForm()
      const selection = wrapper.findComponent({ name: 'ComputerSelectionComponent' })
      const criterias = { quals: [] }
      await selection.props('fetchFn')({}, criterias, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'not_in',
        [3],
        'long',
        'db'
      )
      expect(getAssetConfigurationComputersApi).toHaveBeenCalledWith({ quals: [{}] }, {}, 10, 0, {
        objectIds: [7, 8],
      })
      expect(criterias.quals).toHaveLength(0)
    })

    it('fetchSelectedComputerFn queries discovery agents by ids', async () => {
      const wrapper = mountForm()
      const selection = wrapper.findComponent({ name: 'ComputerSelectionComponent' })
      await selection.props('fetchSelectedItemFn')({ ids: [3] }, { quals: [] }, 5, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [3],
        'long',
        'db'
      )
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
      expect(getDiscoveryAgentsApi).toHaveBeenCalledWith({ quals: [{}] }, {}, 5, 0)
    })

    it('fetchComputerFn works when endPointIds is missing', async () => {
      const wrapper = mountForm({
        modelValue: { ...defaultValue, usbConfigItems: [{ id: 1 }], endPointIds: undefined },
      })
      const selection = wrapper.findComponent({ name: 'ComputerSelectionComponent' })
      await selection.props('fetchFn')({}, { quals: [] }, 1, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'not_in',
        [],
        'long',
        'db'
      )
    })
  })
})
