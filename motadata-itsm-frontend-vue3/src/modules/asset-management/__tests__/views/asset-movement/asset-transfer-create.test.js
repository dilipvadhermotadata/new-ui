import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const routerMock = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
vi.mock('vue-router', () => ({
  useRouter: () => routerMock,
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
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
    createAssetMovementApi: vi.fn(() => Promise.resolve({ id: 42 })),
  }),
  { virtual: true }
)

vi.mock('@/modules/asset-management/components/asset-movement/asset-movement-form.vue', () => ({
  default: { name: 'AssetMovementForm', template: '<div />', methods: { submit() {} } },
}))
vi.mock('@/modules/asset-management/api/asset-movement-api', () => ({
  createAssetMovementApi: vi.fn(() => Promise.resolve({ id: 42 })),
}))

import { createAssetMovementApi } from '@/modules/asset-management/api/asset-movement-api'
import AssetTransferCreate from '../../../views/asset-movement/asset-transfer-create.vue'

describe('AssetTransferCreate view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetTransferCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaultAssetMovement has movementType asset_transfer', () => {
    const wrapper = shallowMount(AssetTransferCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultAssetMovement.movementType).toBe('asset_transfer')
  })

  it('publish starts as false', () => {
    const wrapper = shallowMount(AssetTransferCreate, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.publish).toBe(false)
  })

  it('submitForm sets publish to true', () => {
    const formRef = { submit: vi.fn() }
    const wrapper = shallowMount(AssetTransferCreate, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.formRef = formRef
    wrapper.vm.submitForm()
    expect(wrapper.vm.publish).toBe(true)
  })
})

describe('AssetTransferCreate actions', () => {
  const build = () =>
    mount(AssetTransferCreate, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('create button publishes through the form', async () => {
    const wrapper = build()
    const submit = vi.spyOn(wrapper.findComponent({ name: 'AssetMovementForm' }).vm, 'submit')
    await wrapper.find('#create-btn').trigger('click')
    expect(wrapper.vm.$.setupState.publish).toBe(true)
    expect(submit).toHaveBeenCalled()
  })

  it('save as draft clears the publish flag and submits the form', async () => {
    const wrapper = build()
    wrapper.vm.$.setupState.publish = true
    const submit = vi.spyOn(wrapper.findComponent({ name: 'AssetMovementForm' }).vm, 'submit')
    await wrapper.find('#saveas-draft-btn').trigger('click')
    expect(wrapper.vm.$.setupState.publish).toBe(false)
    expect(submit).toHaveBeenCalled()
  })

  it('submitted form creates a published movement and navigates to its view', async () => {
    const wrapper = build()
    await wrapper.find('#create-btn').trigger('click')
    wrapper.findComponent({ name: 'AssetMovementForm' }).vm.$emit('submit', { name: 'm' })
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(createAssetMovementApi).toHaveBeenCalledWith({ name: 'm', draft: false })
    expect(routerMock.push).toHaveBeenCalledWith({ name: 'movement-view' })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('draft submission sends draft true', async () => {
    const wrapper = build()
    await wrapper.find('#saveas-draft-btn').trigger('click')
    wrapper.findComponent({ name: 'AssetMovementForm' }).vm.$emit('submit', { name: 'm' })
    await flushPromises()
    expect(createAssetMovementApi).toHaveBeenCalledWith({ name: 'm', draft: true })
  })

  it('failed creation resets processing and does not navigate', async () => {
    createAssetMovementApi.mockRejectedValueOnce(new Error('x'))
    const wrapper = build()
    const result = wrapper.vm.$.setupState.handleFormSubmitted({ name: 'm' })
    await expect(result).rejects.toThrow('x')
    expect(routerMock.push).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
