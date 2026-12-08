import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/modules/asset-management/components/product-type-form.vue', () => ({
  default: { template: '<div />', name: 'ProductTypeForm' },
}))
vi.mock('../../api/product-type-api', () => ({
  getProductTypesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteProductTypeApi: vi.fn(() => Promise.resolve()),
  updateProductTypeApi: vi.fn(() => Promise.resolve({})),
  createProductTypeApi: vi.fn(() => Promise.resolve({})),
}))

import ProductTypeList from '../../views/product-type-list.vue'

describe('ProductTypeList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ProductTypeList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(ProductTypeList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(ProductTypeList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('type')
    expect(keys).toContain('category')
    expect(keys).toContain('actions')
  })
})

describe('ProductTypeList view - slots and handlers', () => {
  const fetchProductTypes = vi.fn()
  const slotProps = {
    item: { id: 1, name: 'Laptop', type: 'hardware', category: 'cat', canDelete: false },
    edit: vi.fn(),
    remove: vi.fn(),
    create: vi.fn(),
    refreshList: vi.fn(),
    submit: vi.fn(),
    cancel: vi.fn(),
    processing: false,
  }
  const CrudStub = {
    props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns'],
    setup(props, { slots }) {
      return () => Object.keys(slots).map((n) => slots[n]({ ...slotProps }))
    },
  }
  const TooltipStub = {
    setup(_, { slots }) {
      return () => [slots.trigger?.(), slots.default?.()]
    },
  }
  const InputStub = {
    name: 'MInput',
    props: ['modelValue'],
    emits: ['update:modelValue', 'enterKey'],
    setup(_, { slots }) {
      return () => slots.prefix?.()
    },
  }

  const mountIt = async () => {
    const mod = await import('@/state/product-type/helpers')
    vi.spyOn(mod, 'useProductTypeMethods').mockReturnValue({ fetchProductTypes })
    return mount(ProductTypeList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: CrudStub,
          MTooltip: TooltipStub,
          MInput: InputStub,
        },
      },
    })
  }

  beforeEach(() => {
    fetchProductTypes.mockClear()
  })

  it('renders all slot content', async () => {
    const wrapper = await mountIt()
    expect(wrapper.text()).toContain('add_product_type')
    expect(wrapper.text()).toContain('Laptop')
    expect(wrapper.text()).toContain('hardware')
    expect(wrapper.text()).toContain('value_product_type')
  })

  it('wires search input and button handlers', async () => {
    const wrapper = await mountIt()
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'abc')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.searchTerm).toBe('abc')
    input.vm.$emit('enterKey')
    expect(slotProps.refreshList).toHaveBeenCalled()
  })

  it('getProductTypes passes the search term to the API', async () => {
    const api = await import('../../api/product-type-api')
    const wrapper = await mountIt()
    wrapper.vm.searchTerm = 'srv'
    const crud = wrapper.findComponent(CrudStub)
    await crud.props('fetchFn')(10, 5)
    expect(api.getProductTypesApi).toHaveBeenCalledWith({ name: 'srv' }, 10, 5)
  })

  it('delete, update and create refresh the store and return the API result', async () => {
    const api = await import('../../api/product-type-api')
    api.deleteProductTypeApi.mockResolvedValueOnce('del')
    api.updateProductTypeApi.mockResolvedValueOnce('upd')
    api.createProductTypeApi.mockResolvedValueOnce('crt')
    const wrapper = await mountIt()
    const crud = wrapper.findComponent(CrudStub)
    expect(await crud.props('deleteFn')({ id: 7 })).toBe('del')
    expect(api.deleteProductTypeApi).toHaveBeenCalledWith(7)
    expect(await crud.props('updateFn')({ id: 1 })).toBe('upd')
    expect(await crud.props('createFn')({ name: 'x' })).toBe('crt')
    expect(api.createProductTypeApi).toHaveBeenCalledWith({ name: 'x', enabled: true })
    expect(fetchProductTypes).toHaveBeenCalledTimes(3)
    expect(fetchProductTypes).toHaveBeenCalledWith({ force: true })
  })

  it('does not refresh the store when the API rejects', async () => {
    const api = await import('../../api/product-type-api')
    api.createProductTypeApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = await mountIt()
    const crud = wrapper.findComponent(CrudStub)
    await expect(crud.props('createFn')({})).rejects.toThrow('boom')
    expect(fetchProductTypes).not.toHaveBeenCalled()
  })
})
