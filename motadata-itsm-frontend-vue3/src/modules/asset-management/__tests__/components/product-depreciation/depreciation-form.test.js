import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({ default: { PRODUCT: 'product' } }))
vi.mock('@/modules/asset-management/components/product-depreciation/../../helpers/depreciation', () => ({
  depreciationMethodOptions: vi.fn(() => [{ key: 'none', text: 'None' }, { key: 'straight_line', text: 'Straight Line' }]),
  depreciationTypeOptions: vi.fn(() => [{ key: 'useful_life', text: 'Useful Life' }]),
  salvageValueTypeOptions: vi.fn(() => [{ key: 'fixed_amount', text: 'Fixed Amount' }]),
}))

import DepreciationForm from '@/modules/asset-management/components/product-depreciation/depreciation-form.vue'

describe('DepreciationForm', () => {
  const modelValue = { depreciationMethod: 'none', depreciationType: 'useful_life', salvageValueType: 'fixed_amount' }
  const resetForm = vi.fn()

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DepreciationForm, {
      props: { modelValue, resetForm, moduleName: 'product', disabled: false },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('depreciationMethodOptions computed for product module includes none', () => {
    const opts = wrapper.vm.depreciationMethodOptions.map((o) => o.key)
    expect(opts).toContain('none')
  })

  it('depreciationMethodOptions for non-product excludes none', async () => {
    await wrapper.setProps({ moduleName: 'asset' })
    const opts = wrapper.vm.depreciationMethodOptions.map((o) => o.key)
    expect(opts).not.toContain('none')
  })

  it('depreciationTypeOptions is defined', () => {
    expect(wrapper.vm.depreciationTypeOptions.length).toBeGreaterThan(0)
  })

  it('useFullLifeLabel returns useful_life label for sum_of_years method', async () => {
    await wrapper.setProps({ modelValue: { ...modelValue, depreciationMethod: 'sum_of_the_years_digit' } })
    expect(wrapper.vm.useFullLifeLabel).toBeTruthy()
  })
})
