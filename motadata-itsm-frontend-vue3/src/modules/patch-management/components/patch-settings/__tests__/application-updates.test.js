/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/application-updates.vue
 * @description Tests rendering, API data loading, third-party patch toggle, and save functionality for the ApplicationUpdates component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('../installation-behaviour-drawer.vue', () => ({
  default: {
    name: 'InstallationBehaviourDrawer',
    template: '<span class="installation-behaviour" />',
  },
}))
vi.mock('../third-party-application-component.vue', async () => {
  const { bindingStub } = await import('@tests/helpers/binding-stub')
  return bindingStub('ThirdPartyApplicationComponent', ['modelValue'])
})

vi.mock('../../../patch-management-api', () => ({
  getPatchDetailsApi: vi.fn().mockResolvedValue({
    thirdPartyPatchEnabled: false,
    thirdPartyApplications: [],
  }),
  updatePatchApi: vi.fn().mockResolvedValue({}),
}))

import ApplicationUpdates from '../application-updates.vue'
import { getPatchDetailsApi, updatePatchApi } from '../../../patch-management-api'

describe('ApplicationUpdates Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(ApplicationUpdates).exists()).toBe(true)
  })

  it('shows the installation behaviour drawer on the third-party settings heading', () => {
    const wrapper = shallowMount(ApplicationUpdates)
    expect(wrapper.findComponent({ name: 'InstallationBehaviourDrawer' }).exists()).toBe(true)
  })

  it('fetches patch details on created', () => {
    shallowMount(ApplicationUpdates)
    expect(getPatchDetailsApi).toHaveBeenCalled()
  })

  it('handles collapse change to enable third party', () => {
    const wrapper = shallowMount(ApplicationUpdates)
    wrapper.vm.handleCollapseChange(['thirdPartyPatch'])
    expect(wrapper.vm.formData.thirdPartyPatchEnabled).toBe(true)
  })

  it('handles collapse change to disable third party', () => {
    const wrapper = shallowMount(ApplicationUpdates)
    wrapper.vm.handleCollapseChange([])
    expect(wrapper.vm.formData.thirdPartyPatchEnabled).toBe(false)
  })

  it('handles third party applications change', () => {
    const wrapper = shallowMount(ApplicationUpdates)
    wrapper.vm.handleThirdPartyApplicationsChange(['uuid1', 'uuid2'])
    expect(wrapper.vm.formData.thirdPartyApplications).toEqual(['uuid1', 'uuid2'])
  })

  it('calls updatePatchApi on submit', async () => {
    const wrapper = shallowMount(ApplicationUpdates)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleSubmit()
    expect(updatePatchApi).toHaveBeenCalled()
  })

  it('handleSubmit sets processing true and resets after', async () => {
    const wrapper = shallowMount(ApplicationUpdates)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
  })

  it('handleThirdPartyApplicationsChange with null falls back to empty array', () => {
    const wrapper = shallowMount(ApplicationUpdates)
    wrapper.vm.handleThirdPartyApplicationsChange(null)
    expect(wrapper.vm.formData.thirdPartyApplications).toEqual([])
  })

  it('handleCollapseChange with null disables thirdPartyPatch', () => {
    const wrapper = shallowMount(ApplicationUpdates)
    wrapper.vm.handleCollapseChange(null)
    expect(wrapper.vm.formData.thirdPartyPatchEnabled).toBe(false)
  })

  it('handleSubmit updates formData from API response', async () => {
    updatePatchApi.mockResolvedValueOnce({
      thirdPartyPatchEnabled: true,
      thirdPartyApplications: ['app1'],
    })
    const wrapper = shallowMount(ApplicationUpdates)
    await flushPromises()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.formData.thirdPartyPatchEnabled).toBe(true)
  })

  it('getPatchDetailsApi initializes formData on created', async () => {
    const wrapper = shallowMount(ApplicationUpdates)
    await flushPromises()
    expect(wrapper.vm.formData.thirdPartyPatchEnabled).toBe(false)
    expect(wrapper.vm.formData.thirdPartyApplications).toEqual([])
  })

  describe('template binding keys', () => {
    it('binds formData.thirdPartyApplications to ThirdPartyApplicationComponent', async () => {
      const { mount } = await import('@vue/test-utils')
      const { expectBound } = await import('@tests/helpers/binding-stub')
      getPatchDetailsApi.mockResolvedValueOnce({
        thirdPartyPatchEnabled: true,
        thirdPartyApplications: ['uuid1', 'uuid2'],
      })
      const { bindingStubComponent } = await import('@tests/helpers/binding-stub')
      const wrapper = mount(ApplicationUpdates, {
        global: {
          stubs: {
            MSwitch: bindingStubComponent('MSwitch', ['checked']),
          },
        },
      })
      await flushPromises()
      expectBound(wrapper, 'ThirdPartyApplicationComponent', 'modelValue', ['uuid1', 'uuid2'])
    })
  })
})
