import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const routerSpies = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(() => Promise.resolve()) }))
const getModuleRoute = vi.hoisted(() => vi.fn(() => ({ name: 'movement-view' })))
vi.mock('vue-router', () => ({
  useRouter: () => ({ ...routerSpies, back: vi.fn() }),
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute })),
}))
const formSubmit = vi.hoisted(() => vi.fn())
vi.mock('@/modules/asset-management/components/asset-movement/asset-movement-form.vue', () => ({
  default: {
    template: '<div class="movement-form" />',
    name: 'AssetMovementForm',
    props: ['defaultValue', 'hiddenColumns'],
    emits: ['submit'],
    methods: { submit: formSubmit },
  },
}))
vi.mock('@/modules/asset-management/api/asset-movement-api', () => ({
  getMovementApi: vi.fn(() =>
    Promise.resolve({ id: 1, name: 'MV-1', movementType: 'return_from_repair' })
  ),
  updateMovementApi: vi.fn(() => Promise.resolve({ id: 1 })),
}))
import {
  getMovementApi,
  updateMovementApi,
} from '@/modules/asset-management/api/asset-movement-api'

import AssetFromRepairEdit from '../../../views/asset-movement/asset-from-repair-edit.vue'

describe('AssetFromRepairEdit view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetFromRepairEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(AssetFromRepairEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultAssetMovement starts as empty object', () => {
    const wrapper = shallowMount(AssetFromRepairEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultAssetMovement).toEqual({})
  })
})

describe('AssetFromRepairEdit loading and saving', () => {
  const mountIt = () =>
    mount(AssetFromRepairEdit, {
      global: {
        plugins: [createPinia()],
        stubs: {
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          FlotoPageHeader: {
            props: ['title', 'backLink'],
            template:
              '<div class="header"><span class="title">{{ title }}</span><slot name="after-title" /></div>',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('loads the movement by route id and shows it in the header and form', async () => {
    const w = mountIt()
    await flushPromises()
    expect(getMovementApi).toHaveBeenCalledWith('1')
    expect(w.find('.title').text()).toBe('edit MV-1 : return_from_repair')
    const form = w.findComponent({ name: 'AssetMovementForm' })
    expect(form.props('defaultValue')).toMatchObject({ id: 1, name: 'MV-1' })
    expect(form.props('hiddenColumns')).toContain('assetTypeId')
    expect(getModuleRoute).toHaveBeenCalledWith('asset-management', 'movement-view', {
      params: { id: 1 },
    })
  })

  it('leaves the header title empty until the movement has a name and type', () => {
    const w = mountIt()
    expect(w.find('.title').text()).toBe('')
    expect(w.findComponent({ name: 'AssetMovementForm' }).exists()).toBe(false)
  })

  it('redirects to 404 when the movement cannot be loaded', async () => {
    getMovementApi.mockRejectedValueOnce(new Error('missing'))
    mountIt()
    await flushPromises()
    expect(routerSpies.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('Update triggers the form submit', async () => {
    const w = mountIt()
    await flushPromises()
    await w.find('#update-btn').trigger('click')
    expect(formSubmit).toHaveBeenCalled()
  })

  it('saves the submitted movement and navigates to its detail view', async () => {
    const w = mountIt()
    await flushPromises()
    updateMovementApi.mockResolvedValueOnce({ id: 77 })
    w.findComponent({ name: 'AssetMovementForm' }).vm.$emit('submit', { id: 1, remark: 'x' })
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, remark: 'x' })
    expect(getModuleRoute).toHaveBeenCalledWith('asset-management', 'movement-view', {
      params: { id: 77 },
    })
    expect(routerSpies.push).toHaveBeenCalledWith({ name: 'movement-view' })
    expect(w.vm.$.setupState.processing).toBe(false)
  })
})
