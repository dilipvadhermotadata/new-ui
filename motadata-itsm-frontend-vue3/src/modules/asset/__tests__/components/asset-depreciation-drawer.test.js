import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((obj) => JSON.parse(JSON.stringify(obj))),
}))

const mockCreate = vi.fn().mockResolvedValue({})
const mockUpdate = vi.fn().mockResolvedValue({})
const mockGetByDerivation = vi.fn().mockResolvedValue({ depreciationDerivation: 'product_level' })

vi.mock('@/modules/asset-management/api/depreciation-api', () => ({
  createDepreciationApi: (...args) => mockCreate(...args),
  updateDepreciationApi: (...args) => mockUpdate(...args),
  getDepreciationByDerivationApi: (...args) => mockGetByDerivation(...args),
}))

vi.mock('@/modules/asset-management/helpers/depreciation', () => ({
  depreciationDerivationOptions: vi.fn(() => [
    { text: 'Product Level', key: 'product_level' },
    { text: 'Asset Level', key: 'asset_level' },
    { text: 'Do Not Deprecate', key: 'do_not_deprecate' },
  ]),
}))

vi.mock('@/modules/asset-management/components/product-depreciation/depreciation-form.vue', () => ({
  default: {
    name: 'DepreciationForm',
    props: ['modelValue', 'disabled', 'resetForm', 'moduleName'],
    template: '<div />',
  },
}))

import AssetDepreciationDrawer from '../../components/financial/asset-depreciation-drawer.vue'

const extraStubs = {
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    template:
      '<div><slot /><slot name="header" /><slot name="actions" :submit="() => {}" :hide="() => {}" :processing="false" /></div>',
    props: ['open'],
  },
  MRadioGroup: { name: 'MRadioGroup', template: '<div />', props: ['modelValue', 'options'] },
}

describe('AssetDepreciationDrawer', () => {
  const defaultProps = {
    resource: { id: 10, name: 'TestAsset' },
    moduleName: 'asset_hardware',
    defaultData: { depreciationDerivation: 'product_level', depreciationMethod: null },
    useIcon: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(AssetDepreciationDrawer, {
      props: { ...defaultProps, ...overrides },
      global: { stubs: extraStubs },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(AssetDepreciationDrawer.name).toBe('AssetDepreciationDrawer')
  })

  it('renders FlotoDrawerForm', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).exists()).toBe(true)
  })

  it('initialises isDrawerOpen as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('initialises formData as empty object', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.formData).toEqual({})
  })

  it('initialises errorMessage as null', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.errorMessage).toBeNull()
  })

  it('shouldDisplayUpdateBtn is true when no error message', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.shouldDisplayUpdateBtn).toBe(true)
  })

  it('shouldDisplayUpdateBtn is false when error message exists', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.errorMessage = 'Something went wrong'
    expect(state.shouldDisplayUpdateBtn).toBe(false)
  })

  it('shouldDisplayForm is false for do_not_deprecate', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData = { depreciationDerivation: 'do_not_deprecate' }
    expect(state.shouldDisplayForm).toBe(false)
  })

  it('shouldDisplayForm is true for asset_level without error', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData = { depreciationDerivation: 'asset_level' }
    state.errorMessage = null
    expect(state.shouldDisplayForm).toBe(true)
  })

  it('cancelAction sets isDrawerOpen to false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('trigger opens drawer and clones defaultData', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.formData).toEqual({
      depreciationDerivation: 'product_level',
      depreciationMethod: null,
    })
  })

  it('resetForm updates formData', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.resetForm({ depreciationDerivation: 'asset_level', depreciationMethod: 'straight_line' })
    expect(state.formData).toEqual({
      depreciationDerivation: 'asset_level',
      depreciationMethod: 'straight_line',
    })
  })

  it('handleSubmit calls createDepreciationApi when no id', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData = { depreciationDerivation: 'asset_level' }
    state.isDrawerOpen = true
    await state.handleSubmit()
    expect(mockCreate).toHaveBeenCalled()
    expect(state.isDrawerOpen).toBe(false)
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleSubmit calls updateDepreciationApi when id exists', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData = { id: 5, depreciationDerivation: 'asset_level' }
    state.isDrawerOpen = true
    await state.handleSubmit()
    expect(mockUpdate).toHaveBeenCalledWith({ id: 5, depreciationDerivation: 'asset_level' })
    expect(state.isDrawerOpen).toBe(false)
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('renders MButton when useIcon is false', () => {
    const wrapper = wrap({ useIcon: false })
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(true)
  })

  it('renders MTooltip when useIcon is true', () => {
    const wrapper = wrap({ useIcon: true })
    expect(wrapper.findComponent({ name: 'MTooltip' }).exists()).toBe(true)
  })

  // ── Additional function coverage tests ──

  it('getDepreciationByDerivation calls API and updates formData on success', async () => {
    mockGetByDerivation.mockResolvedValue({
      depreciationDerivation: 'asset_level',
      depreciationMethod: 'straight_line',
    })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.getDepreciationByDerivation('asset_level', 'product_level')
    expect(mockGetByDerivation).toHaveBeenCalledWith('asset_hardware', 10, 'asset_level')
    expect(state.formData.depreciationDerivation).toBe('asset_level')
    expect(state.errorMessage).toBeNull()
  })

  it('getDepreciationByDerivation sets errorMessage on API error', async () => {
    mockGetByDerivation.mockRejectedValue({
      response: { data: { userMessage: 'Product not found' } },
    })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    // getDepreciationByDerivation fires the API but doesn't return the promise directly
    // We need to call it and then flush all pending promises
    state.getDepreciationByDerivation('product_level', 'asset_level')
    await vi.waitFor(() => {
      expect(state.errorMessage).toBe('Product not found')
    })
    expect(state.formData.depreciationDerivation).toBe('product_level')
  })

  it('getDepreciationByDerivation does nothing when newValue equals oldValue', async () => {
    mockGetByDerivation.mockClear()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.getDepreciationByDerivation('same', 'same')
    // Should not be called again after initial watcher call
    expect(mockGetByDerivation).not.toHaveBeenCalledWith('asset_hardware', 10, 'same')
  })

  it('getDepreciationByDerivation resets formData when API returns no depreciationDerivation', async () => {
    mockGetByDerivation.mockResolvedValue({})
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.getDepreciationByDerivation('asset_level', 'product_level')
    expect(state.formData).toEqual({
      depreciationDerivation: 'asset_level',
      depreciationMethod: null,
    })
  })

  // ── Template event handler (onUpdate:modelValue) coverage tests ──

  it('FlotoFormItem#depreciation-derivation-radio v-model handler updates formData.depreciationDerivation', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData = { depreciationDerivation: 'product_level', depreciationMethod: null }
    await wrapper.vm.$nextTick()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'depreciation-derivation-radio')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 'asset_level')
    await wrapper.vm.$nextTick()
    expect(state.formData.depreciationDerivation).toBe('asset_level')
  })

  it('MRadioGroup v-model handler updates formData.depreciationDerivation', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData = { depreciationDerivation: 'product_level', depreciationMethod: null }
    await wrapper.vm.$nextTick()
    const radio = wrapper.findComponent({ name: 'MRadioGroup' })
    expect(radio.exists()).toBe(true)
    await radio.vm.$emit('update:modelValue', 'do_not_deprecate')
    await wrapper.vm.$nextTick()
    expect(state.formData.depreciationDerivation).toBe('do_not_deprecate')
  })

  it('DepreciationForm v-model handler updates formData', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData = { depreciationDerivation: 'asset_level', depreciationMethod: null }
    await wrapper.vm.$nextTick()
    const depForm = wrapper.findComponent({ name: 'DepreciationForm' })
    expect(depForm.exists()).toBe(true)
    const newData = {
      depreciationDerivation: 'asset_level',
      depreciationMethod: 'straight_line',
      usefulLife: 5,
    }
    await depForm.vm.$emit('update:modelValue', newData)
    await wrapper.vm.$nextTick()
    expect(state.formData).toEqual(newData)
  })
})
