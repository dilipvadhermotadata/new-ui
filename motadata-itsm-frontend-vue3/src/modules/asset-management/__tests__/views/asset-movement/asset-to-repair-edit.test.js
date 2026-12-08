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
  '../../../components/asset-movement/asset-movement-form.vue',
  () => ({ default: { template: '<div />', name: 'AssetMovementForm' } }),
  { virtual: true }
)
vi.mock(
  '../../../api/asset-movement-api',
  () => ({
    getMovementApi: vi.fn(() => Promise.resolve({ id: 1, movementType: 'send_to_repair' })),
    updateMovementApi: vi.fn(() => Promise.resolve({ id: 1 })),
  }),
  { virtual: true }
)

import AssetToRepairEdit from '../../../views/asset-movement/asset-to-repair-edit.vue'

describe('AssetToRepairEdit view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetToRepairEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(AssetToRepairEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultAssetMovement starts as empty object', () => {
    const wrapper = shallowMount(AssetToRepairEdit, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultAssetMovement).toEqual({})
  })
})

describe('AssetToRepairEdit view - behaviour', () => {
  const getModuleRoute = vi.fn((...a) => ({ name: 'movement-view', args: a }))
  const FormStub = {
    name: 'AssetMovementForm',
    props: ['defaultValue', 'hiddenColumns'],
    emits: ['submit'],
    methods: { submit: vi.fn() },
    template: '<div />',
  }
  const HeaderStub = {
    name: 'FlotoPageHeader',
    props: ['backLink', 'title'],
    setup:
      (_, { slots }) =>
      () =>
        slots['after-title']?.(),
  }

  const build = async () => {
    const { useModulesStore } = await import('@/state/modulesStore')
    useModulesStore.mockReturnValue({ getModuleRoute })
    const wrapper = mount(AssetToRepairEdit, {
      global: {
        plugins: [createPinia()],
        stubs: { AssetMovementForm: FormStub, FlotoPageHeader: HeaderStub },
      },
    })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads the movement by route id and renders the form with hidden columns', async () => {
    const { getMovementApi } = await import('../../../api/asset-movement-api')
    getMovementApi.mockResolvedValueOnce({ id: 1, name: 'Laptop', movementType: 'send_to_repair' })
    const wrapper = await build()
    expect(getMovementApi).toHaveBeenCalledWith('1')
    const form = wrapper.findComponent(FormStub)
    expect(form.props('defaultValue')).toEqual({
      id: 1,
      name: 'Laptop',
      movementType: 'send_to_repair',
    })
    expect(form.props('hiddenColumns')).toContain('assetTypeId')
  })

  it('builds the header title and back link from the movement', async () => {
    const { getMovementApi } = await import('../../../api/asset-movement-api')
    getMovementApi.mockResolvedValueOnce({ id: 4, name: 'Laptop', movementType: 'send_to_repair' })
    const wrapper = await build()
    const header = wrapper.findComponent(HeaderStub)
    expect(header.props('title')).toBe('edit Laptop : send_to_repair')
    expect(header.props('backLink').args).toEqual([
      'asset-management',
      'movement-view',
      { params: { id: 4 } },
    ])
  })

  it('redirects to 404 when the movement cannot be loaded', async () => {
    const { getMovementApi } = await import('../../../api/asset-movement-api')
    getMovementApi.mockRejectedValueOnce(new Error('missing'))
    const wrapper = await build()
    expect(routerMock.replace).toHaveBeenCalledWith({ name: '404' })
    expect(wrapper.findComponent(FormStub).exists()).toBe(false)
  })

  it('the update button submits the form', async () => {
    const wrapper = await build()
    await wrapper.find('#update-btn').trigger('click')
    expect(FormStub.methods.submit).toHaveBeenCalledTimes(1)
  })

  it('submitting updates the movement and navigates to its view page', async () => {
    const { updateMovementApi } = await import('../../../api/asset-movement-api')
    updateMovementApi.mockResolvedValueOnce({ id: 9 })
    const wrapper = await build()
    wrapper.findComponent(FormStub).vm.$emit('submit', { id: 9 })
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 9 })
    expect(routerMock.push).toHaveBeenCalledWith(
      expect.objectContaining({
        args: ['asset-management', 'movement-view', { params: { id: 9 } }],
      })
    )
    expect(wrapper.vm.processing).toBe(false)
  })

  it('a failed update does not navigate and resets processing', async () => {
    const { updateMovementApi } = await import('../../../api/asset-movement-api')
    updateMovementApi.mockRejectedValueOnce(new Error('bad'))
    const wrapper = await build()
    await expect(wrapper.vm.handleFormSubmitted({ id: 1 })).rejects.toThrow('bad')
    expect(routerMock.push).not.toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(false)
  })
})
