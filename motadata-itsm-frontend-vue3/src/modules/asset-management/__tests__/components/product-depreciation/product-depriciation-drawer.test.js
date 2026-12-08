import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import {
  createDepreciationApi,
  getProductDepreciationApi,
  updateDepreciationApi,
} from '@/modules/asset-management/api/depreciation-api'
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
vi.mock('@/constants', () => ({ default: { PRODUCT: 'product' } }))
vi.mock(
  '@/modules/asset-management/components/product-depreciation/../../api/depreciation-api',
  () => ({
    createDepreciationApi: vi.fn(() => Promise.resolve({})),
    getProductDepreciationApi: vi.fn(() => Promise.resolve({})),
    updateDepreciationApi: vi.fn(() => Promise.resolve({})),
  })
)
vi.mock(
  '@/modules/asset-management/components/product-depreciation/../../helpers/depreciation',
  () => ({
    depreciationMethodOptions: vi.fn(() => []),
    depreciationTypeOptions: vi.fn(() => []),
    salvageValueTypeOptions: vi.fn(() => []),
  })
)

import ProductDepriciationDrawer from '@/modules/asset-management/components/product-depreciation/product-depriciation-drawer.vue'

describe('ProductDepriciationDrawer', () => {
  const product = { id: 1, name: 'Product 1' }
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ProductDepriciationDrawer, {
      props: { product },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('accepts product prop', () => {
    expect(wrapper.props('product')).toEqual(product)
  })

  it('cancelAction sets isDrawerOpen false', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('resetForm updates formData', () => {
    const data = { depreciationMethod: 'straight_line' }
    wrapper.vm.resetForm(data)
    expect(wrapper.vm.formData.depreciationMethod).toBe('straight_line')
  })
})

describe('ProductDepriciationDrawer flow', () => {
  const product = { id: 4 }
  const mountIt = () =>
    mount(ProductDepriciationDrawer, {
      props: { product },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoAnchorLink: {
            emits: ['click'],
            render() {
              return h(
                'div',
                { class: 'anchor', onClick: () => this.$emit('click') },
                this.$slots.default?.()
              )
            },
          },
          FlotoDrawerForm: {
            name: 'FlotoDrawerForm',
            props: ['open'],
            emits: ['cancel', 'submit'],
            render() {
              return h('div', [
                this.$slots.header?.(),
                this.$slots.default?.(),
                this.$slots.actions?.({
                  submit: () => this.$emit('submit'),
                  hide: () => this.$emit('cancel'),
                  processing: false,
                }),
              ])
            },
          },
          DepreciationForm: {
            name: 'DepreciationForm',
            props: ['modelValue', 'resetForm'],
            template: '<div />',
          },
          MButton: {
            props: ['id'],
            emits: ['click'],
            render() {
              return h(
                'button',
                { id: this.id, onClick: () => this.$emit('click') },
                this.$slots.default?.()
              )
            },
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('trigger seeds defaults, then opens drawer and loads product depreciation', async () => {
    getProductDepreciationApi.mockResolvedValueOnce({ id: 9, depreciationMethod: 'sl' })
    const w = mountIt()
    await w.find('.anchor').trigger('click')
    expect(w.vm.formData).toEqual({
      depreciationDerivation: 'product_level',
      depreciationMethod: '',
      depreciationType: 'useful_life',
    })
    expect(w.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    await flushPromises()
    expect(w.vm.isDrawerOpen).toBe(true)
    expect(getProductDepreciationApi).toHaveBeenCalledWith(4)
    expect(w.vm.formData).toMatchObject({
      id: 9,
      depreciationMethod: 'sl',
      depreciationType: 'useful_life',
    })
  })

  it('submit without id creates depreciation, closes and emits refresh', async () => {
    const w = mountIt()
    w.vm.formData = { depreciationType: 'useful_life' }
    w.vm.isDrawerOpen = true
    await w.find('#update-btn').trigger('click')
    await flushPromises()
    expect(createDepreciationApi).toHaveBeenCalledWith('product', 4, {
      depreciationType: 'useful_life',
    })
    expect(updateDepreciationApi).not.toHaveBeenCalled()
    expect(w.vm.isDrawerOpen).toBe(false)
    expect(w.emitted('refresh')).toHaveLength(1)
  })

  it('submit with id updates depreciation', async () => {
    const w = mountIt()
    w.vm.formData = { id: 3, depreciationType: 'x' }
    await w.find('#update-btn').trigger('click')
    await flushPromises()
    expect(updateDepreciationApi).toHaveBeenCalledWith({ id: 3, depreciationType: 'x' })
    expect(createDepreciationApi).not.toHaveBeenCalled()
    expect(w.emitted('refresh')).toHaveLength(1)
  })

  it('cancel button closes the drawer', async () => {
    const w = mountIt()
    w.vm.isDrawerOpen = true
    await w.find('#cancel-btn').trigger('click')
    expect(w.vm.isDrawerOpen).toBe(false)
  })

  it('form v-model updates formData and resetForm prop replaces it', async () => {
    const w = mountIt()
    const form = w.findComponent({ name: 'DepreciationForm' })
    form.vm.$emit('update:modelValue', { a: 1 })
    await w.vm.$nextTick()
    expect(w.vm.formData).toEqual({ a: 1 })
    form.vm.$.props.resetForm({ b: 2 })
    expect(w.vm.formData).toEqual({ b: 2 })
  })

  it('does not emit refresh when create fails', async () => {
    createDepreciationApi.mockRejectedValueOnce(new Error('x'))
    const w = mountIt()
    w.vm.isDrawerOpen = true
    await expect(w.vm.handleSubmit()).rejects.toThrow('x')
    expect(w.emitted('refresh')).toBeUndefined()
    expect(w.vm.isDrawerOpen).toBe(true)
  })
})
