/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/file-server-config.vue
 * @description Tests rendering, storage configuration API loading, form field binding, and save/update behavior for FileServerConfig.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@modules/patch-management/patch-management-api', () => ({
  getStorageConfigApi: vi.fn().mockResolvedValue({
    removeSupersededPatches: false,
    removeOldPatches: false,
    patchAge: 6,
    notifyOnSizeExceed: false,
    maxSize: 100,
  }),
  updateStorageConfigApi: vi.fn().mockResolvedValue({}),
}))

import FileServerConfig from '../file-server-config.vue'
import { getStorageConfigApi, updateStorageConfigApi } from '@modules/patch-management/patch-management-api'

describe('FileServerConfig Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(FileServerConfig).exists()).toBe(true)
  })

  it('fetches storage config on created', () => {
    shallowMount(FileServerConfig)
    expect(getStorageConfigApi).toHaveBeenCalled()
  })

  it('sets loading to false after fetch', async () => {
    const wrapper = shallowMount(FileServerConfig)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('calls updateStorageConfigApi on submit', async () => {
    const wrapper = shallowMount(FileServerConfig)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleSubmit()
    expect(updateStorageConfigApi).toHaveBeenCalled()
  })

  it('exposes FILESERVER_HOST_SUFFIX', () => {
    const wrapper = shallowMount(FileServerConfig)
    expect(wrapper.vm.fileserverHostSuffix).toBe('/fileserver')
  })

  it('handleSubmit sets processing to true', async () => {
    const wrapper = shallowMount(FileServerConfig)
    await flushPromises()
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('handleSubmit resets processing after completion', async () => {
    const wrapper = shallowMount(FileServerConfig)
    await flushPromises()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit calls getStorageConfig again after update', async () => {
    const wrapper = shallowMount(FileServerConfig)
    await flushPromises()
    vi.clearAllMocks()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(getStorageConfigApi).toHaveBeenCalled()
  })

  it('getStorageConfig assigns data to formData', async () => {
    const wrapper = shallowMount(FileServerConfig)
    await flushPromises()
    expect(wrapper.vm.formData.removeSupersededPatches).toBe(false)
    expect(wrapper.vm.formData.patchAge).toBe(6)
  })

  it('shows patchAge input when removeOldPatches is true', async () => {
    getStorageConfigApi.mockResolvedValueOnce({
      removeSupersededPatches: false,
      removeOldPatches: true,
      patchAge: 6,
      notifyOnSizeExceed: false,
      maxSize: 100,
    })
    const wrapper = shallowMount(FileServerConfig)
    await flushPromises()
    expect(wrapper.html()).toContain('older_release_months')
  })

  it('shows maxSize and notifyTo inputs when notifyOnSizeExceed is true', async () => {
    getStorageConfigApi.mockResolvedValueOnce({
      removeSupersededPatches: false,
      removeOldPatches: false,
      patchAge: 6,
      notifyOnSizeExceed: true,
      maxSize: 200,
      notifyTechnicianIds: [1],
    })
    const wrapper = shallowMount(FileServerConfig)
    await flushPromises()
    expect(wrapper.html()).toContain('threshold_size')
    expect(wrapper.html()).toContain('notify_to')
  })

  it('isProcessRunning is initially false', async () => {
    const wrapper = shallowMount(FileServerConfig)
    expect(wrapper.vm.isProcessRunning).toBe(false)
  })

  describe('template binding keys', () => {
    it('binds formData switches via checked prop', async () => {
      getStorageConfigApi.mockResolvedValueOnce({
        removeSupersededPatches: true,
        removeOldPatches: true,
        patchAge: 6,
        notifyOnSizeExceed: true,
        maxSize: 200,
        notifyTechnicianIds: [1],
      })
      const wrapper = mount(FileServerConfig, {
        global: {
          stubs: {
            MSwitch: bindingStubComponent('MSwitch', ['checked']),
            MInputNumber: bindingStubComponent('MInputNumber', ['modelValue']),
            FlotoTechnicianPicker: bindingStubComponent('FlotoTechnicianPicker', ['modelValue']),
          },
        },
      })
      await flushPromises()
      const switches = wrapper.findAll('.stub-MSwitch')
      expect(switches.length).toBe(3)
      expect(switches[0].attributes('data-checked')).toBe('true')
      expect(switches[1].attributes('data-checked')).toBe('true')
      expect(switches[2].attributes('data-checked')).toBe('true')
    })

    it('binds formData.maxSize to MInputNumber', async () => {
      getStorageConfigApi.mockResolvedValueOnce({
        removeSupersededPatches: false,
        removeOldPatches: false,
        patchAge: 6,
        notifyOnSizeExceed: true,
        maxSize: 200,
        notifyTechnicianIds: [5],
      })
      const wrapper = mount(FileServerConfig, {
        global: {
          stubs: {
            MInputNumber: bindingStubComponent('MInputNumber', ['modelValue']),
            FlotoTechnicianPicker: bindingStubComponent('FlotoTechnicianPicker', ['modelValue']),
          },
        },
      })
      await flushPromises()
      expectBound(wrapper, 'MInputNumber', 'modelValue', 200)
    })

    it('binds formData.notifyTechnicianIds to FlotoTechnicianPicker', async () => {
      getStorageConfigApi.mockResolvedValueOnce({
        removeSupersededPatches: false,
        removeOldPatches: false,
        patchAge: 6,
        notifyOnSizeExceed: true,
        maxSize: 200,
        notifyTechnicianIds: [5],
      })
      const wrapper = mount(FileServerConfig, {
        global: {
          stubs: {
            FlotoTechnicianPicker: bindingStubComponent('FlotoTechnicianPicker', ['modelValue']),
          },
        },
      })
      await flushPromises()
      expectBound(wrapper, 'FlotoTechnicianPicker', 'modelValue', [5])
    })
  })
})
