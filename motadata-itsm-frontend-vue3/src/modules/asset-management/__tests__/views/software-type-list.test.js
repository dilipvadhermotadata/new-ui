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
vi.mock('lodash/sortBy', () => ({ default: (arr) => arr }))
vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: { template: '<div><slot /></div>', name: 'SortableListItem' },
}))
vi.mock('@/modules/organization/components/single-item.vue', () => ({
  default: { template: '<div class="item-stub" />', name: 'Item', emits: ['update', 'remove'] },
}))
vi.mock('@/modules/change-management/components/single-entry-form.vue', () => ({
  default: {
    template: '<div class="add-form"><slot name="heading" /><slot name="trigger" /></div>',
    name: 'AddForm',
    emits: ['submit'],
  },
}))
vi.mock('@/modules/asset-management/api/software-type-api', () => ({
  getSoftwareTypesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createSoftwareTypeApi: vi.fn(() => Promise.resolve({})),
  updateSoftwareTypeApi: vi.fn(() => Promise.resolve({})),
  removeSoftwareTypeApi: vi.fn(() => Promise.resolve()),
}))

const fetchSoftwareType = vi.fn()
vi.mock('@/state/software-type/helpers', () => ({
  useSoftwareTypeMethods: () => ({ fetchSoftwareType }),
}))

import SoftwareTypeList from '../../views/software-type-list.vue'

describe('SoftwareTypeList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SoftwareTypeList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('getSoftwareTypes calls API', async () => {
    const { getSoftwareTypesApi } = await import('@/modules/asset-management/api/software-type-api')
    const wrapper = shallowMount(SoftwareTypeList, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.getSoftwareTypes(10, 0)
    expect(getSoftwareTypesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('addSoftwareType calls createSoftwareTypeApi', async () => {
    const { createSoftwareTypeApi } =
      await import('@/modules/asset-management/api/software-type-api')
    const wrapper = shallowMount(SoftwareTypeList, {
      global: { plugins: [createPinia()] },
    })
    const data = { name: 'Test' }
    wrapper.vm.addSoftwareType(data)
    expect(createSoftwareTypeApi).toHaveBeenCalledWith(data)
  })
})

describe('SoftwareTypeList slots and handlers', () => {
  const CrudStub = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn'],
    template: `<div>
      <slot name="form" :submit="submit" />
      <slot name="item" :item="item" :edit="() => {}" :update="update" :remove="remove" />
    </div>`,
    data: () => ({ item: { id: 1, name: 'Win' } }),
    methods: {
      submit: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      refresh: vi.fn(),
    },
  }
  const TooltipStub = {
    name: 'MTooltip',
    template: '<div><slot name="trigger" /><slot /></div>',
  }
  const mountView = () =>
    mount(SoftwareTypeList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: CrudStub,
          AdminPage: { template: '<div><slot /></div>' },
          MTooltip: TooltipStub,
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    CrudStub.methods.submit.mockClear()
    CrudStub.methods.update.mockClear()
    CrudStub.methods.remove.mockClear()
    CrudStub.methods.refresh.mockClear()
  })

  it('renders heading and trigger slots of the add form', () => {
    const wrapper = mountView()
    expect(wrapper.find('.add-form').text()).toContain('add_software_type')
    expect(wrapper.find('a').exists()).toBe(true)
  })

  it('forwards add-form submit to the crud container submit', async () => {
    const wrapper = mountView()
    wrapper.findComponent({ name: 'AddForm' }).vm.$emit('submit')
    expect(CrudStub.methods.submit).toHaveBeenCalled()
  })

  it('forwards item update and remove events', async () => {
    const wrapper = mountView()
    const item = wrapper.findComponent({ name: 'Item' })
    item.vm.$emit('update', { id: 1 })
    item.vm.$emit('remove')
    expect(CrudStub.methods.update).toHaveBeenCalledWith({ id: 1 })
    expect(CrudStub.methods.remove).toHaveBeenCalledWith({ id: 1, name: 'Win' })
  })

  it('refetches software types after create, update and delete', async () => {
    const api = await import('@/modules/asset-management/api/software-type-api')
    api.createSoftwareTypeApi.mockResolvedValueOnce({ id: 9 })
    const wrapper = mountView()
    expect(await wrapper.vm.addSoftwareType({ name: 'a' })).toEqual({ id: 9 })
    await wrapper.vm.updateSoftwareType({ id: 1 })
    await wrapper.vm.deleteSoftwareType({ id: 1 })
    expect(api.updateSoftwareTypeApi).toHaveBeenCalledWith({ id: 1 })
    expect(api.removeSoftwareTypeApi).toHaveBeenCalledWith({ id: 1 })
    expect(fetchSoftwareType).toHaveBeenCalledTimes(3)
    expect(fetchSoftwareType).toHaveBeenCalledWith({ force: true })
  })

  it('does not refetch when create fails', async () => {
    const api = await import('@/modules/asset-management/api/software-type-api')
    api.createSoftwareTypeApi.mockRejectedValueOnce(new Error('x'))
    const wrapper = mountView()
    await expect(wrapper.vm.addSoftwareType({})).rejects.toThrow('x')
    expect(fetchSoftwareType).not.toHaveBeenCalled()
  })

  it('refresh delegates to the crud container', () => {
    const wrapper = mountView()
    wrapper.vm.refresh()
    expect(CrudStub.methods.refresh).toHaveBeenCalled()
  })
})
