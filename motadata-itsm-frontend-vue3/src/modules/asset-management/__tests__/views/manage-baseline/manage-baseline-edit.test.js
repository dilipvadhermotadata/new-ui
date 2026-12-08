import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const routerSpies = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(() => Promise.resolve()) }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ ...routerSpies, back: vi.fn() }),
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'manage-baseline' })) })),
}))
const formSubmit = vi.hoisted(() => vi.fn())
vi.mock('@/modules/asset-management/components/manage-baseline/baseline-form.vue', () => ({
  default: {
    template: '<div class="baseline-form" />',
    name: 'BaselineForm',
    props: ['defaultValue', 'processing'],
    emits: ['submit'],
    methods: { submit: formSubmit },
  },
}))
vi.mock('@/modules/asset-management/api/manage-baseline-api', () => ({
  getBaselineApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test Baseline' })),
  updateManageBaselineApi: vi.fn(() => Promise.resolve()),
}))
import {
  getBaselineApi,
  updateManageBaselineApi,
} from '@/modules/asset-management/api/manage-baseline-api'

import ManageBaselineEdit from '../../../views/manage-baseline/manage-baseline-edit.vue'

describe('ManageBaselineEdit view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ManageBaselineEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(ManageBaselineEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(ManageBaselineEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultBaseline starts as empty object', () => {
    const wrapper = shallowMount(ManageBaselineEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultBaseline).toEqual({})
  })
})

describe('ManageBaselineEdit loading and saving', () => {
  const mountIt = () =>
    mount(ManageBaselineEdit, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoContentLoader: { props: ['loading'], template: '<div><slot /></div>' },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
        },
        directives: { FlotoPopupScroll: {} },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('loads the baseline by route id and renders the form with it', async () => {
    const w = mountIt()
    expect(w.findComponent({ name: 'BaselineForm' }).exists()).toBe(false)
    await flushPromises()
    expect(getBaselineApi).toHaveBeenCalledWith('1')
    expect(w.vm.$.setupState.loading).toBe(false)
    expect(w.findComponent({ name: 'BaselineForm' }).props('defaultValue')).toEqual({
      id: 1,
      name: 'Test Baseline',
    })
  })

  it('redirects to 404 when the baseline cannot be loaded', async () => {
    getBaselineApi.mockRejectedValueOnce(new Error('missing'))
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

  it('submitted baseline is saved then the user returns to the list', async () => {
    const w = mountIt()
    await flushPromises()
    w.findComponent({ name: 'BaselineForm' }).vm.$emit('submit', { id: 1, name: 'New' })
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(updateManageBaselineApi).toHaveBeenCalledWith({ id: 1, name: 'New' })
    expect(routerSpies.push).toHaveBeenCalledWith({ name: 'manage-baseline' })
    expect(w.vm.$.setupState.processing).toBe(false)
  })
})
