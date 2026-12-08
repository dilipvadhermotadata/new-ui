import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import ProductPicker from '../product-picker.vue'

const loadProductPage = vi.fn()
const resolveProducts = vi.fn()
const searchProducts = vi.fn()

vi.mock('@/state/product/helpers', () => ({
  useProductMethods: () => ({ loadProductPage, resolveProducts, searchProducts }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))

describe('ProductPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    loadProductPage.mockResolvedValue([{ id: 9, text: 'P9' }])
    resolveProducts.mockImplementation((ids) =>
      Promise.resolve(ids.map((id) => ({ id, text: `P${id}` })))
    )
    searchProducts.mockResolvedValue({ items: [] })
  })

  const wrap = (props = {}) => mount(ProductPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('transformProduct maps items correctly', () => {
    const wrapper = wrap()
    const transform = wrapper.vm.$.setupState.transformProduct
    const result = transform({
      items: [{ id: 5, text: 'Laptop', extra: true }],
    })
    expect(result[0]).toMatchObject({ key: 5, text: 'Laptop' })
  })

  it('searchProduct fetches by ids when modelValue set and not dirty', async () => {
    const wrapper = wrap({ modelValue: 3 })
    const fn = wrapper.vm.$.setupState.searchProduct
    await fn('', [{ text: 'X' }])
    expect(resolveProducts).toHaveBeenCalledWith([3])
  })

  it('searchProduct fetches by name when dirty', async () => {
    const wrapper = wrap({ modelValue: 3 })
    const state = wrapper.vm.$.setupState
    state.isDirty = true
    await state.searchProduct('Laptop', [{ text: 'Desktop' }])
    expect(searchProducts).toHaveBeenCalledWith(
      { displayName: 'Laptop', selectedName: ['Desktop'] },
      100
    )
  })

  it('handleChange emits change with 0 when event is falsy', () => {
    const wrapper = wrap()
    wrapper.vm.$.setupState.handleChange(null)
    expect(wrapper.emitted('change')[0]).toEqual([0])
  })

  it('handleUpdateModelValue emits update:modelValue with 0 when falsy', () => {
    const wrapper = wrap()
    wrapper.vm.$.setupState.handleUpdateModelValue(null)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
  })
})
