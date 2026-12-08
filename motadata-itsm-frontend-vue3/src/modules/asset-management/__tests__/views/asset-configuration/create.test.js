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
  useRoute: () => ({
    params: {},
    query: { configType: 'asset_configuration' },
    meta: {},
    name: 'test-route',
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: (...a) => ({ name: 'test-route', args: a }) })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_CONFIGURATION: 'asset_configuration' } }))
vi.mock(
  '@/modules/asset-management/components/asset-configuration/asset-configuration-form.vue',
  () => ({
    default: { template: '<div />', name: 'AssetConfigurationForm' },
  })
)
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  createApi: vi.fn(() => Promise.resolve({ id: 1 })),
  getApi: vi.fn(() => Promise.resolve({ id: 1 })),
}))

import CreateAssetConfiguration from '../../../views/asset-configuration/create.vue'

describe('CreateAssetConfiguration view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    Object.defineProperty(window, 'history', {
      value: { state: {} },
      writable: true,
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CreateAssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(CreateAssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('moduleName is ASSET_CONFIGURATION', () => {
    const wrapper = shallowMount(CreateAssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.moduleName).toBe('asset_configuration')
  })

  it('defaultUsbConfiguration has configType', () => {
    const wrapper = shallowMount(CreateAssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultUsbConfiguration.configType).toBe('asset_configuration')
  })
})

describe('CreateAssetConfiguration view - behaviour', () => {
  const FormStub = {
    name: 'AssetConfigurationForm',
    props: ['moduleName', 'defaultValue'],
    emits: ['submit'],
    methods: { submit: vi.fn() },
    template: '<div />',
  }
  const build = async () => {
    const wrapper = mount(CreateAssetConfiguration, {
      global: {
        plugins: [createPinia()],
        stubs: {
          AssetConfigurationForm: FormStub,
          FlotoPageHeader: {
            name: 'FlotoPageHeader',
            props: ['backLink', 'title'],
            setup:
              (_, { slots }) =>
              () =>
                slots['after-title']?.(),
          },
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    window.history.state = {}
  })

  it('clears loading and renders the form with module name and default value', async () => {
    const wrapper = await build()
    expect(wrapper.vm.loading).toBe(false)
    const form = wrapper.findComponent(FormStub)
    expect(form.props('moduleName')).toBe('asset_configuration')
    expect(form.props('defaultValue')).toEqual({ configType: 'asset_configuration' })
  })

  it('the create button calls the form submit', async () => {
    const wrapper = await build()
    await wrapper.find('#create-btn').trigger('click')
    expect(FormStub.methods.submit).toHaveBeenCalledTimes(1)
  })

  it('defaultUsbConfiguration setter replaces the default data', async () => {
    const wrapper = await build()
    wrapper.vm.defaultUsbConfiguration = { configType: 'other' }
    expect(wrapper.vm.defaultUsbConfiguration).toEqual({ configType: 'other' })
  })

  it('submitting creates the configuration and navigates to the view page', async () => {
    const { createApi } = await import('@/modules/remote-deployment/remote-deployment-api')
    createApi.mockResolvedValueOnce({ id: 77 })
    const wrapper = await build()
    wrapper.findComponent(FormStub).vm.$emit('submit', {
      displayName: 'cfg',
      configType: 'usb',
      usbConfigItems: [{ id: 3 }, { id: 4 }],
    })
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(createApi).toHaveBeenCalledWith(
      expect.objectContaining({
        displayName: 'cfg',
        configType: 'usb',
        configuration: [{ configId: 3 }, { configId: 4 }],
        assetConfiguration: 'usb_configuration',
        remoteDeployStage: 'ready_to_deploy',
      }),
      'asset_configuration'
    )
    expect(routerMock.push).toHaveBeenCalledWith(
      expect.objectContaining({
        args: ['asset-management', 'asset-configuration-view', { params: { id: 77 } }],
      })
    )
    expect(wrapper.vm.processing).toBe(false)
  })

  it('submitting without usbConfigItems sends an empty configuration', async () => {
    const { createApi } = await import('@/modules/remote-deployment/remote-deployment-api')
    const wrapper = await build()
    wrapper.findComponent(FormStub).vm.$emit('submit', { displayName: 'x' })
    await flushPromises()
    expect(createApi.mock.calls[0][0].configuration).toEqual([])
  })

  it('a failed create does not navigate and resets processing', async () => {
    const { createApi } = await import('@/modules/remote-deployment/remote-deployment-api')
    createApi.mockRejectedValueOnce(new Error('nope'))
    const wrapper = await build()
    await expect(wrapper.vm.handleFormSubmitted({ displayName: 'x' })).rejects.toThrow('nope')
    expect(routerMock.push).not.toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(false)
  })

  describe('cloning', () => {
    it('prefills the form from the cloned item', async () => {
      const { getApi } = await import('@/modules/remote-deployment/remote-deployment-api')
      getApi.mockResolvedValueOnce({
        id: 5,
        displayName: 'orig',
        endPointIds: [1],
        configType: 'c',
      })
      window.history.state = { cloningId: 5 }
      const wrapper = await build()
      expect(getApi).toHaveBeenCalledWith(5, 'asset_configuration')
      expect(wrapper.vm.defaultUsbConfiguration).toEqual(
        expect.objectContaining({ id: undefined, endPointIds: [], displayName: 'copy_of_name' })
      )
      expect(wrapper.vm.loading).toBe(false)
    })

    it('redirects to 404 when the cloned item cannot be fetched', async () => {
      const { getApi } = await import('@/modules/remote-deployment/remote-deployment-api')
      getApi.mockRejectedValueOnce(new Error('gone'))
      window.history.state = { cloningId: 5 }
      await build()
      expect(routerMock.replace).toHaveBeenCalledWith({ name: '404' })
    })
  })
})
