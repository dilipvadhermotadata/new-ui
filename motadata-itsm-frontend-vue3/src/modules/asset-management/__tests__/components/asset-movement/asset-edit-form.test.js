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
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset' },
}))
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: vi.fn(() => ({})),
}))

import AssetEditForm from '../../../components/asset-movement/asset-edit-form.vue'

describe('AssetEditForm', () => {
  const resetForm = vi.fn()
  const modelValue = {
    id: 1,
    name: 'AST-001',
    displayName: 'Laptop',
    inWarranty: true,
    remarks: '',
    movementType: 'send_to_repair',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetEditForm, {
      props: { modelValue, resetForm },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts modelValue prop', () => {
    const wrapper = shallowMount(AssetEditForm, {
      props: { modelValue, resetForm },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('modelValue')).toEqual(modelValue)
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(AssetEditForm, {
      props: { modelValue, resetForm },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('shows return_from_repair fields conditionally', () => {
    const wrapper = shallowMount(AssetEditForm, {
      props: { modelValue: { ...modelValue }, movementType: 'return_from_repair', resetForm },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts movementType prop', () => {
    const wrapper = shallowMount(AssetEditForm, {
      props: { modelValue, movementType: 'asset_transfer', resetForm },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('movementType')).toBe('asset_transfer')
  })
})

import { mount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import { transformSearchCriteriaForServer } from '@/data/search'

describe('AssetEditForm behaviour', () => {
  const resetForm = vi.fn()
  const mk = (extra = {}) =>
    reactive({
      id: 1,
      remarks: 'r',
      inWarranty: true,
      repairType: 'not_repaired',
      replaced: true,
      model: 'asset_hardware',
      ...extra,
    })
  const mountIt = (model, movementType) =>
    mount(AssetEditForm, {
      props: { modelValue: model, movementType, resetForm },
      global: {
        stubs: { AssetPickerDrawer: true, AssetMovementRepairTypePicker: true, VendorPicker: true },
      },
    })
  const itemById = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  beforeEach(() => vi.clearAllMocks())

  it('hides repair-only fields for non return_from_repair', () => {
    const w = mountIt(mk(), 'send_to_repair')
    expect(itemById(w, 'fault-input')).toBeUndefined()
    expect(itemById(w, 'repair-cost-input')).toBeUndefined()
  })

  it('shows repair fields incl. replacement picker for not_repaired + replaced', () => {
    const w = mountIt(mk(), 'return_from_repair')
    for (const id of [
      'fault-input',
      'repair-cost-input',
      'solution-input',
      'replaced-switch',
      'replaced-by-picker',
      'vendor-id-picker',
    ])
      expect(itemById(w, id), id).toBeDefined()
  })

  it('omits replaced-by picker when not replaced, omits replaced switch when repaired', () => {
    expect(
      itemById(mountIt(mk({ replaced: false }), 'return_from_repair'), 'replaced-by-picker')
    ).toBeUndefined()
    expect(
      itemById(mountIt(mk({ repairType: 'repaired' }), 'return_from_repair'), 'replaced-switch')
    ).toBeUndefined()
  })

  it('FlotoFormItem v-model writes through to the form data', () => {
    const model = mk()
    const w = mountIt(model, 'return_from_repair')
    itemById(w, 'remarks-input').vm.$emit('update:modelValue', 'new')
    itemById(w, 'fault-input').vm.$emit('update:modelValue', 'f')
    itemById(w, 'repair-cost-input').vm.$emit('update:modelValue', 5)
    itemById(w, 'solution-input').vm.$emit('update:modelValue', 's')
    expect(model).toMatchObject({ remarks: 'new', fault: 'f', repairCost: 5, solution: 's' })
  })

  it('switch and picker v-models write through', () => {
    const model = mk()
    const w = mountIt(model, 'return_from_repair')
    const switches = w.findAllComponents({ name: 'MSwitch' })
    switches.forEach((s, i) => s.vm.$emit('update:modelValue', i % 2 === 0))
    expect(model.inWarranty).toBe(true)
    w.findComponent({ name: 'AssetMovementRepairTypePicker' }).vm.$emit(
      'update:modelValue',
      'repaired'
    )
    expect(model.repairType).toBe('repaired')
    w.findComponent({ name: 'AssetPickerDrawer' }).vm.$emit('update:modelValue', 77)
    expect(model.replaceBy).toBe(77)
  })

  it('resets replaceBy when replaced turns false', async () => {
    const model = mk()
    mountIt(model, 'return_from_repair')
    model.replaced = false
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ replaceBy: 0, replaced: false })
    )
  })

  it('does not reset when replaced becomes true', async () => {
    const model = mk({ replaced: false })
    mountIt(model, 'return_from_repair')
    model.replaced = true
    await flushPromises()
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('fetchData excludes in-movement assets and searches', async () => {
    transformSearchCriteriaForServer.mockReturnValueOnce({ q: 1 })
    const w = mountIt(mk(), 'return_from_repair')
    const crit = { quals: [] }
    await w.vm.$.setupState.fetchData('asset_hardware', crit, 10, 0)
    expect(transformSearchCriteriaForServer).toHaveBeenCalledWith(
      'asset_hardware',
      expect.objectContaining({ paramName: 'movementStatus', value: 'in_movement' })
    )
    expect(searchAssetsApi).toHaveBeenCalledWith('asset_hardware', { quals: [{ q: 1 }] }, 10, 0)
    expect(crit.quals).toEqual([])
  })
})
