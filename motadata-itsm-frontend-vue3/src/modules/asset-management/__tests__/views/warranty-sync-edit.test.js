import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const routerMock = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(() => Promise.resolve()),
  back: vi.fn(),
}))
vi.mock('vue-router', () => ({
  useRouter: () => routerMock,
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'warranty-sync' })),
  })),
}))
vi.mock('@/modules/asset-management/components/warranty-sync-form.vue', () => ({
  default: { template: '<div />', name: 'WarrantySyncForm', methods: { submit() {} } },
}))
vi.mock('../../api/warranty-sync-api', () => ({
  updateWarrantySyncApi: vi.fn(() => Promise.resolve()),
  getWarrantySyncApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test', syncFor: 'asset' })),
  getSupportDataApi: vi.fn(() => Promise.resolve({})),
}))

import WarrantySyncEdit from '../../views/warranty-sync-edit.vue'
import {
  updateWarrantySyncApi,
  getWarrantySyncApi,
  getSupportDataApi,
} from '../../api/warranty-sync-api'

describe('WarrantySyncEdit view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(WarrantySyncEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(WarrantySyncEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(WarrantySyncEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('backRoute returns route object', () => {
    const wrapper = shallowMount(WarrantySyncEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.backRoute).toEqual({ name: 'warranty-sync' })
  })
})

describe('WarrantySyncEdit loading and saving', () => {
  const build = () =>
    mount(WarrantySyncEdit, {
      global: {
        plugins: [createPinia()],
        stubs: { FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' } },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('loads the sync, blanks the secret and fetches support data for its module', async () => {
    getWarrantySyncApi.mockResolvedValueOnce({
      id: 1,
      name: 'T',
      syncFor: 'cmdb',
      clientSecret: 'enc',
    })
    getSupportDataApi.mockResolvedValueOnce({ qualifications: [1] })
    const wrapper = build()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(getWarrantySyncApi).toHaveBeenCalledWith('1')
    expect(state.defaultWarrantySync.clientSecret).toBe('')
    expect(getSupportDataApi).toHaveBeenCalledWith('cmdb')
    expect(state.supportData).toEqual({ qualifications: [1] })
    expect(state.loading).toBe(false)
    expect(wrapper.findComponent({ name: 'WarrantySyncForm' }).exists()).toBe(true)
  })

  it('redirects to 404 when the sync cannot be loaded', async () => {
    getWarrantySyncApi.mockRejectedValueOnce(new Error('nf'))
    const wrapper = build()
    await flushPromises()
    expect(routerMock.replace).toHaveBeenCalledWith({ name: '404' })
    expect(wrapper.findComponent({ name: 'WarrantySyncForm' }).exists()).toBe(false)
    expect(getSupportDataApi).not.toHaveBeenCalled()
  })

  it('refetches support data when the applicable module changes', async () => {
    const wrapper = build()
    await flushPromises()
    getSupportDataApi.mockClear()
    wrapper
      .findComponent({ name: 'WarrantySyncForm' })
      .vm.$emit('applicable-module-change', 'asset_hardware')
    expect(getSupportDataApi).toHaveBeenCalledWith('asset_hardware')
  })

  it('update button submits the form', async () => {
    const wrapper = build()
    await flushPromises()
    const submit = vi.spyOn(wrapper.findComponent({ name: 'WarrantySyncForm' }).vm, 'submit')
    await wrapper.find('#update-btn').trigger('click')
    expect(submit).toHaveBeenCalled()
  })

  it('update click before the form exists does nothing', async () => {
    getWarrantySyncApi.mockRejectedValueOnce(new Error('nf'))
    const wrapper = build()
    await flushPromises()
    expect(() => wrapper.vm.$.setupState.updateForm()).not.toThrow()
  })

  it('saving updates and navigates back', async () => {
    const wrapper = build()
    await flushPromises()
    wrapper.findComponent({ name: 'WarrantySyncForm' }).vm.$emit('submit', { id: 1 })
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(updateWarrantySyncApi).toHaveBeenCalledWith({ id: 1 })
    expect(routerMock.push).toHaveBeenCalledWith({ name: 'warranty-sync' })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('failed save resets processing without navigating', async () => {
    updateWarrantySyncApi.mockRejectedValueOnce(new Error('x'))
    const wrapper = build()
    await flushPromises()
    await expect(wrapper.vm.$.setupState.handleSave({ id: 1 })).rejects.toThrow('x')
    expect(routerMock.push).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
