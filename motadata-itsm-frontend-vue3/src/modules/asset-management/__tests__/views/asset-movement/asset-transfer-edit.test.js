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
    getModuleRoute: vi.fn(() => ({ name: 'movement-view' })),
  })),
}))
vi.mock(
  '../../components/asset-movement/asset-movement-form.vue',
  () => ({ default: { template: '<div />', name: 'AssetMovementForm' } }),
  { virtual: true }
)
vi.mock(
  '../../api/asset-movement-api',
  () => ({
    getMovementApi: vi.fn(() => Promise.resolve({ id: 1, movementType: 'asset_transfer' })),
    updateMovementApi: vi.fn(() => Promise.resolve({ id: 1 })),
  }),
  { virtual: true }
)

vi.mock('@/modules/asset-management/components/asset-movement/asset-movement-form.vue', () => ({
  default: { name: 'AssetMovementForm', template: '<div />', methods: { submit() {} } },
}))
vi.mock('@/modules/asset-management/api/asset-movement-api', () => ({
  getMovementApi: vi.fn(() => Promise.resolve({ id: 1, movementType: 'asset_transfer' })),
  updateMovementApi: vi.fn(() => Promise.resolve({ id: 1 })),
}))

import {
  getMovementApi,
  updateMovementApi,
} from '@/modules/asset-management/api/asset-movement-api'
import AssetTransferEdit from '../../../views/asset-movement/asset-transfer-edit.vue'

describe('AssetTransferEdit view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetTransferEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(AssetTransferEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultAssetMovement starts as empty object', () => {
    const wrapper = shallowMount(AssetTransferEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultAssetMovement).toEqual({})
  })
})

describe('AssetTransferEdit loading and saving', () => {
  const build = () =>
    mount(AssetTransferEdit, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('loads the movement by route id and renders the form', async () => {
    const wrapper = build()
    await flushPromises()
    expect(getMovementApi).toHaveBeenCalledWith('1')
    expect(wrapper.vm.$.setupState.defaultAssetMovement).toEqual({
      id: 1,
      movementType: 'asset_transfer',
    })
    expect(wrapper.findComponent({ name: 'AssetMovementForm' }).exists()).toBe(true)
  })

  it('redirects to 404 when loading fails', async () => {
    getMovementApi.mockRejectedValueOnce(new Error('nf'))
    const wrapper = build()
    await flushPromises()
    expect(routerMock.replace).toHaveBeenCalledWith({ name: '404' })
    expect(wrapper.findComponent({ name: 'AssetMovementForm' }).exists()).toBe(false)
  })

  it('submitForm delegates to the form', async () => {
    const wrapper = build()
    await flushPromises()
    const submit = vi.spyOn(wrapper.findComponent({ name: 'AssetMovementForm' }).vm, 'submit')
    wrapper.vm.$.setupState.submitForm()
    expect(submit).toHaveBeenCalled()
  })

  it('submitted form updates the movement and navigates to its view', async () => {
    const wrapper = build()
    await flushPromises()
    wrapper.findComponent({ name: 'AssetMovementForm' }).vm.$emit('submit', { id: 1, name: 'x' })
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, name: 'x' })
    expect(routerMock.push).toHaveBeenCalledWith({ name: 'movement-view' })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('failed update resets processing and does not navigate', async () => {
    updateMovementApi.mockRejectedValueOnce(new Error('x'))
    const wrapper = build()
    await flushPromises()
    await expect(wrapper.vm.$.setupState.handleFormSubmitted({ id: 1 })).rejects.toThrow('x')
    expect(routerMock.push).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
