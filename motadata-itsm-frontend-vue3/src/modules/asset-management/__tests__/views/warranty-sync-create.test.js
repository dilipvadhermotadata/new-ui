import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'warranty-sync' })),
  })),
}))
vi.mock('@/modules/asset-management/components/warranty-sync-form.vue', () => ({
  default: { template: '<div />', name: 'WarrantySyncForm' },
}))
vi.mock('../../api/warranty-sync-api', () => ({
  createWarrantySyncApi: vi.fn(() => Promise.resolve()),
  getWarrantySyncApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test' })),
  getSupportDataApi: vi.fn(() => Promise.resolve({})),
}))

import WarrantySyncCreate from '../../views/warranty-sync-create.vue'

describe('WarrantySyncCreate view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    // Reset history state
    Object.defineProperty(window, 'history', {
      value: { state: {} },
      writable: true,
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(WarrantySyncCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(WarrantySyncCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('backRoute computed returns route object', () => {
    const wrapper = shallowMount(WarrantySyncCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.backRoute).toEqual({ name: 'warranty-sync' })
  })

  it('defaultWarrantySync has qualifications structure', () => {
    const wrapper = shallowMount(WarrantySyncCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultWarrantySync.qualifications).toBeDefined()
    expect(wrapper.vm.defaultWarrantySync.qualifications.groups).toEqual([])
  })
})

import { mount, flushPromises } from '@vue/test-utils'
import {
  createWarrantySyncApi,
  getWarrantySyncApi,
  getSupportDataApi,
} from '../../api/warranty-sync-api'

describe('WarrantySyncCreate behaviour', () => {
  const Form = {
    name: 'WarrantySyncForm',
    props: ['defaultValue', 'supportData'],
    emits: ['submit', 'applicable-module-change'],
    template: '<i />',
    methods: { submit: vi.fn() },
  }
  const mountIt = () =>
    mount(WarrantySyncCreate, {
      global: {
        stubs: {
          WarrantySyncForm: Form,
          FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
          FlotoLink: { template: '<a><slot /></a>' },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(window, 'history', { value: { state: {} }, writable: true })
  })

  it('does not fetch a clone source without cloningId', () => {
    mountIt()
    expect(getWarrantySyncApi).not.toHaveBeenCalled()
  })

  it('loads clone source and prefixes name, clearing id and secret', async () => {
    window.history.state.cloningId = 12
    getWarrantySyncApi.mockResolvedValueOnce({ id: 12, name: 'Orig', clientSecret: 's', other: 1 })
    const w = mountIt()
    await flushPromises()
    expect(getWarrantySyncApi).toHaveBeenCalledWith(12)
    expect(w.findComponent(Form).props('defaultValue')).toMatchObject({
      id: undefined,
      name: 'copy_of Orig',
      clientSecret: '',
      other: 1,
    })
  })

  it('create button calls form submit', async () => {
    const w = mountIt()
    const spy = vi.fn()
    w.vm.$.setupState.formRef = { submit: spy }
    await w.find('button').trigger('click')
    expect(spy).toHaveBeenCalled()
  })

  it('applicable module change loads frozen support data', async () => {
    getSupportDataApi.mockResolvedValueOnce({ a: 1 })
    const w = mountIt()
    w.findComponent(Form).vm.$emit('applicable-module-change', 'asset')
    await flushPromises()
    expect(getSupportDataApi).toHaveBeenCalledWith('asset')
    expect(Object.isFrozen(w.findComponent(Form).props('supportData'))).toBe(true)
  })

  it('handleSave creates and resets processing', async () => {
    const w = mountIt()
    const p = w.vm.handleSave({ name: 'n' })
    expect(w.vm.processing).toBe(true)
    await p
    expect(createWarrantySyncApi).toHaveBeenCalledWith({ name: 'n' })
    expect(w.vm.processing).toBe(false)
  })

  it('handleSave resets processing on failure', async () => {
    createWarrantySyncApi.mockRejectedValueOnce(new Error('x'))
    const w = mountIt()
    await expect(w.vm.handleSave({})).rejects.toThrow('x')
    expect(w.vm.processing).toBe(false)
  })
})
