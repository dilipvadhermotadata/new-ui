import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const formSubmit = vi.fn()
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const { routerPush, routerReplace, routeParams } = vi.hoisted(() => ({
  routerPush: vi.fn(),
  routerReplace: vi.fn(() => Promise.resolve()),
  routeParams: { id: '1', configType: 'asset_configuration' },
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush, replace: routerReplace, back: vi.fn() }),
  useRoute: () => ({
    params: routeParams,
    query: {},
    meta: {},
    name: 'test-route',
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_CONFIGURATION: 'asset_configuration' } }))
vi.mock(
  '../../components/asset-configuration/asset-configuration-form.vue',
  () => ({ default: { template: '<div />', name: 'AssetConfigurationForm' } }),
  { virtual: true }
)
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  getApi: vi.fn(() => Promise.resolve({ id: 1, displayName: 'Test' })),
  updateApi: vi.fn(() => Promise.resolve({ id: 1 })),
}))

vi.mock(
  '@/modules/asset-management/components/asset-configuration/asset-configuration-form.vue',
  () => ({
    default: {
      name: 'AssetConfigurationForm',
      props: ['defaultValue', 'moduleName'],
      emits: ['submit'],
      template: '<div />',
      methods: { submit: () => formSubmit() },
    },
  })
)

import { getApi, updateApi } from '@/modules/remote-deployment/remote-deployment-api'
import EditAssetConfiguration from '../../../views/asset-configuration/edit.vue'

describe('EditAssetConfiguration view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(EditAssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(EditAssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(EditAssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('moduleName is read from route params', () => {
    const wrapper = shallowMount(EditAssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.moduleName).toBe('asset_configuration')
  })
})

describe('EditAssetConfiguration view behaviour', () => {
  const stubs = {
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      props: ['title', 'backLink'],
      setup(_, { slots }) {
        return () => h('div', [slots['after-title']?.()])
      },
    },
    FlotoContentLoader: {
      name: 'FlotoContentLoader',
      props: ['loading'],
      template: '<div><slot /></div>',
    },
    MButton: {
      name: 'MButton',
      props: ['loading'],
      emits: ['click'],
      setup(_, { slots, attrs, emit }) {
        return () => h('button', { id: attrs.id, onClick: () => emit('click') }, slots.default?.())
      },
    },
  }
  const mountIt = async () => {
    const w = mount(EditAssetConfiguration, { global: { stubs } })
    await flushPromises()
    return w
  }

  beforeEach(() => {
    vi.clearAllMocks()
    routeParams.id = '1'
    routeParams.configType = 'asset_configuration'
  })

  it('loads the configuration for the route id and hands it to the form', async () => {
    getApi.mockResolvedValueOnce({ id: 1, displayName: 'USB' })
    const w = await mountIt()
    expect(getApi).toHaveBeenCalledWith('1', 'asset_configuration')
    const form = w.findComponent({ name: 'AssetConfigurationForm' })
    expect(form.props('defaultValue')).toEqual({ id: 1, displayName: 'USB' })
    expect(form.props('moduleName')).toBe('asset_configuration')
    expect(w.findComponent({ name: 'FlotoContentLoader' }).props('loading')).toBe(false)
  })

  it('redirects to the 404 route when loading fails', async () => {
    getApi.mockRejectedValueOnce(new Error('missing'))
    const w = await mountIt()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    expect(w.findComponent({ name: 'FlotoContentLoader' }).props('loading')).toBe(true)
  })

  it('does not load when there is no id', async () => {
    routeParams.id = undefined
    await mountIt()
    expect(getApi).not.toHaveBeenCalled()
  })

  it('falls back to the default module name when configType is missing', async () => {
    routeParams.configType = undefined
    await mountIt()
    expect(getApi).toHaveBeenCalledWith('1', 'asset_configuration')
  })

  it('edit button triggers the form submit', async () => {
    const w = await mountIt()
    await w.find('#edit-btn').trigger('click')
    expect(formSubmit).toHaveBeenCalled()
  })

  it('maps usb items to configuration ids, saves, navigates to the view and resets processing', async () => {
    const w = await mountIt()
    updateApi.mockResolvedValueOnce({ id: 9 })
    w.findComponent({ name: 'AssetConfigurationForm' }).vm.$emit('submit', {
      id: 9,
      usbConfigItems: [{ id: 3 }, { id: 4 }],
    })
    expect(w.vm.processing).toBe(true)
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(
      {
        id: 9,
        usbConfigItems: [{ id: 3 }, { id: 4 }],
        configuration: [{ configId: 3 }, { configId: 4 }],
      },
      'asset_configuration'
    )
    expect(routerPush).toHaveBeenCalledWith({ name: 'test-route' })
    expect(w.vm.processing).toBe(false)
  })

  it('sends an empty configuration list when no usb items exist and resets processing on failure', async () => {
    const w = await mountIt()
    updateApi.mockRejectedValueOnce(new Error('fail'))
    const result = w.vm.handleFormSubmitted({ id: 1 })
    await expect(result).rejects.toThrow('fail')
    expect(updateApi.mock.calls[0][0].configuration).toEqual([])
    expect(routerPush).not.toHaveBeenCalled()
    expect(w.vm.processing).toBe(false)
  })
})
