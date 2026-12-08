/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/patch-repository.vue
 * @description Tests rendering, data fetching on mount, form submission, manual update triggers, and third-party application change handling for the PatchRepository component.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))
vi.mock('@components/schedule/hour-input.vue', async () => {
  const { bindingStub } = await import('@tests/helpers/binding-stub')
  return bindingStub('HourInput', ['modelValue'])
})
vi.mock('@components/data-picker/patch-category-picker.vue', async () => {
  const { bindingStub } = await import('@tests/helpers/binding-stub')
  return bindingStub('PatchCategoryPicker', ['modelValue'])
})
vi.mock('@components/data-picker/osplatform-picker.vue', async () => {
  const { bindingStub } = await import('@tests/helpers/binding-stub')
  return bindingStub('OsPlatformPicker', ['modelValue'])
})
vi.mock('@components/data-picker/proxy-server-picker.vue', async () => {
  const { bindingStub } = await import('@tests/helpers/binding-stub')
  return bindingStub('ProxyServerPicker', ['modelValue'])
})
vi.mock('../last-sync-tag.vue', async () => {
  const { bindingStub } = await import('@tests/helpers/binding-stub')
  return bindingStub('LastSyncTag', ['status', 'isEnableSchedule'])
})
vi.mock('../patch-repository-guide.vue', () => ({
  default: {
    name: 'PatchRepositoryGuide',
    template: '<div class="patch-repository-guide-stub" />',
  },
}))

vi.mock('../../../patch-management-api', () => ({
  getPatchDetailsApi: vi.fn().mockResolvedValue({
    enableSchedule: true,
    lastSyncDate: 1640000000000,
    thirdPartyApplications: [],
  }),
  updatePatchApi: vi.fn().mockResolvedValue({}),
  updatePatchManuallApi: vi.fn().mockResolvedValue({}),
  getProcessStatusApi: vi.fn().mockResolvedValue(false),
}))

import PatchRepository from '../patch-repository.vue'
import {
  getPatchDetailsApi,
  updatePatchApi,
  updatePatchManuallApi,
  getProcessStatusApi,
} from '../../../patch-management-api'

describe('PatchRepository Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchRepository).exists()).toBe(true)
  })

  it('fetches patch details on created', () => {
    shallowMount(PatchRepository)
    expect(getPatchDetailsApi).toHaveBeenCalled()
  })

  it('emits navigate with file_server when navigateToFileServer is called', () => {
    const wrapper = shallowMount(PatchRepository)
    wrapper.vm.navigateToFileServer()
    expect(wrapper.emitted('navigate')[0][0]).toBe('file_server')
  })

  it('calls updatePatchManuallApi on manual update', () => {
    const wrapper = shallowMount(PatchRepository)
    wrapper.vm.updatePatchManually()
    expect(updatePatchManuallApi).toHaveBeenCalled()
  })

  it('calls updatePatchApi on submit', async () => {
    const wrapper = shallowMount(PatchRepository)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    wrapper.vm.handleSubmit()
    expect(updatePatchApi).toHaveBeenCalled()
  })

  it('sets processing during submit', () => {
    const wrapper = shallowMount(PatchRepository)
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('handles thirdPartyApplications change', () => {
    const wrapper = shallowMount(PatchRepository)
    wrapper.vm.handleThirdPartyApplicationsChange([1, 2])
    expect(wrapper.vm.formData.thirdPartyApplications).toEqual([1, 2])
  })

  it('handles collapse change', () => {
    const wrapper = shallowMount(PatchRepository)
    wrapper.vm.handleCollapseChange(['thirdPartyPatch'])
    expect(wrapper.vm.formData.thirdPartyPatchEnabled).toBe(true)
  })

  it('getProcessStatus calls API and sets isProcessRunning', async () => {
    // First call is from created, second is our explicit call
    getProcessStatusApi.mockResolvedValue(false)
    const wrapper = shallowMount(PatchRepository)
    await flushPromises()
    // Now mock it to return true for the next call
    getProcessStatusApi.mockResolvedValueOnce(true)
    await wrapper.vm.getProcessStatus()
    await flushPromises()
    expect(wrapper.vm.isProcessRunning).toBe(true)
  })

  it('updatePatchManually sets isProcessRunning to true on success', async () => {
    const wrapper = shallowMount(PatchRepository)
    await flushPromises()
    updatePatchManuallApi.mockResolvedValueOnce({})
    await wrapper.vm.updatePatchManually()
    await flushPromises()
    expect(wrapper.vm.isProcessRunning).toBe(true)
  })

  it('handleSubmit resets processing after success', async () => {
    const wrapper = shallowMount(PatchRepository)
    await flushPromises()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit updates formData from response', async () => {
    updatePatchApi.mockResolvedValueOnce({ enableSchedule: false })
    const wrapper = shallowMount(PatchRepository)
    await flushPromises()
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.formData.enableSchedule).toBe(false)
  })

  it('formatDateTime delegates to datetime filter', () => {
    const wrapper = shallowMount(PatchRepository)
    expect(wrapper.vm.formatDateTime(1234)).toBe('formatted-1234')
  })

  it('handleThirdPartyApplicationsChange with null falls back to empty array', () => {
    const wrapper = shallowMount(PatchRepository)
    wrapper.vm.handleThirdPartyApplicationsChange(null)
    expect(wrapper.vm.formData.thirdPartyApplications).toEqual([])
  })

  it('handleCollapseChange with null disables thirdPartyPatch', () => {
    const wrapper = shallowMount(PatchRepository)
    wrapper.vm.handleCollapseChange(null)
    expect(wrapper.vm.formData.thirdPartyPatchEnabled).toBe(false)
  })

  describe('template binding keys', () => {
    it('binds formData.proxyConfigId to ProxyServerPicker', async () => {
      const { mount } = await import('@vue/test-utils')
      const { bindingStubComponent, expectBound } = await import('@tests/helpers/binding-stub')
      getPatchDetailsApi.mockResolvedValueOnce({
        enableSchedule: true,
        lastSyncDate: 1640000000000,
        thirdPartyApplications: [],
        proxyConfigId: 42,
        recurringStartHour: 3,
        technicianIds: [1],
        patchUpdateCategories: ['security'],
        patchSyncOs: ['windows'],
      })
      const wrapper = mount(PatchRepository, {
        global: {
          stubs: {
            MSwitch: bindingStubComponent('MSwitch', ['checked']),
          },
        },
      })
      await flushPromises()
      expectBound(wrapper, 'ProxyServerPicker', 'modelValue', 42)
      expectBound(wrapper, 'MSwitch', 'checked', true)
    })

    it('binds formData.recurringStartHour to HourInput', async () => {
      const { mount } = await import('@vue/test-utils')
      const { expectBound } = await import('@tests/helpers/binding-stub')
      getPatchDetailsApi.mockResolvedValueOnce({
        enableSchedule: true,
        recurringStartHour: 5,
        thirdPartyApplications: [],
      })
      const wrapper = mount(PatchRepository)
      await flushPromises()
      expectBound(wrapper, 'HourInput', 'modelValue', 5)
    })

    it('binds formData.patchUpdateCategories to PatchCategoryPicker', async () => {
      const { mount } = await import('@vue/test-utils')
      const { expectBound } = await import('@tests/helpers/binding-stub')
      getPatchDetailsApi.mockResolvedValueOnce({
        enableSchedule: true,
        patchUpdateCategories: ['security', 'critical'],
        thirdPartyApplications: [],
      })
      const wrapper = mount(PatchRepository)
      await flushPromises()
      expectBound(wrapper, 'PatchCategoryPicker', 'modelValue', ['security', 'critical'])
    })

    it('binds formData.patchSyncOs to OsPlatformPicker', async () => {
      const { mount } = await import('@vue/test-utils')
      const { expectBound } = await import('@tests/helpers/binding-stub')
      getPatchDetailsApi.mockResolvedValueOnce({
        enableSchedule: true,
        patchSyncOs: ['windows'],
        thirdPartyApplications: [],
      })
      const wrapper = mount(PatchRepository)
      await flushPromises()
      expectBound(wrapper, 'OsPlatformPicker', 'modelValue', ['windows'])
    })

    it('forwards lastSyncStatus, enableSchedule and isRunning to LastSyncTag', async () => {
      // FlotoPageHeader is a global stub with only a default slot, so named-slot
      // children (LastSyncTag in #after-title) are not rendered by the default
      // stub. Override the stub locally to render every slot.
      const { mount } = await import('@vue/test-utils')
      getPatchDetailsApi.mockResolvedValueOnce({
        enableSchedule: true,
        lastSyncDate: 1700000000000,
        lastSyncStatus: 'failed',
        lastSyncTrigger: 'schedule',
        thirdPartyApplications: [],
      })
      getProcessStatusApi.mockResolvedValueOnce(false)
      const wrapper = mount(PatchRepository, {
        global: {
          stubs: {
            FlotoPageHeader: {
              name: 'FlotoPageHeader',
              template:
                '<div class="stub-FlotoPageHeader"><slot /><slot name="title-append" /><slot name="after-title" /></div>',
            },
          },
        },
      })
      await flushPromises()
      const tag = wrapper.findComponent({ name: 'LastSyncTag' })
      expect(tag.exists()).toBe(true)
      expect(tag.props('status')).toBe('failed')
      expect(tag.props('isEnableSchedule')).toBe(true)
    })

    it('forces LastSyncTag status to in_process while isProcessRunning is true', async () => {
      // While the sync poll reports running, the tag MUST render in_process
      // regardless of the previous sync result carried in lastSyncStatus.
      const { mount } = await import('@vue/test-utils')
      getPatchDetailsApi.mockResolvedValueOnce({
        enableSchedule: true,
        lastSyncDate: 1700000000000,
        lastSyncStatus: 'failed',
        thirdPartyApplications: [],
      })
      getProcessStatusApi.mockResolvedValueOnce(true)
      const wrapper = mount(PatchRepository, {
        global: {
          stubs: {
            FlotoPageHeader: {
              name: 'FlotoPageHeader',
              template:
                '<div class="stub-FlotoPageHeader"><slot /><slot name="title-append" /><slot name="after-title" /></div>',
            },
          },
        },
      })
      await flushPromises()
      const tag = wrapper.findComponent({ name: 'LastSyncTag' })
      expect(tag.props('status')).toBe('in_process')
    })

    it('renders the PatchRepositoryGuide right-side panel', () => {
      const wrapper = shallowMount(PatchRepository)
      expect(wrapper.findComponent({ name: 'PatchRepositoryGuide' }).exists()).toBe(true)
    })
  })

  describe('sync polling lifecycle', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('starts polling and refreshes patch details when a manual sync completes', async () => {
      getPatchDetailsApi
        .mockResolvedValueOnce({
          enableSchedule: true,
          lastSyncStatus: 'success',
          lastSyncTrigger: 'manual',
          thirdPartyApplications: [],
        })
        .mockResolvedValueOnce({
          enableSchedule: true,
          lastSyncStatus: 'failed',
          lastSyncTrigger: 'manual',
          thirdPartyApplications: [],
        })
      getProcessStatusApi.mockResolvedValueOnce(false)
      updatePatchManuallApi.mockResolvedValueOnce({})
      // Polling sequence: still running, then finished
      getProcessStatusApi.mockResolvedValueOnce(true).mockResolvedValueOnce(false)

      const wrapper = shallowMount(PatchRepository)
      await flushPromises()
      // Trigger Update Now
      wrapper.vm.updatePatchManually()
      await flushPromises()
      expect(wrapper.vm.isProcessRunning).toBe(true)

      // First poll tick: still running
      await vi.advanceTimersByTimeAsync(5000)
      await flushPromises()
      expect(wrapper.vm.isProcessRunning).toBe(true)

      // Second poll tick: sync just finished → refresh fires
      await vi.advanceTimersByTimeAsync(5000)
      await flushPromises()
      expect(wrapper.vm.isProcessRunning).toBe(false)
      // getPatchDetailsApi is called once on mount + once on poll-finish
      expect(getPatchDetailsApi).toHaveBeenCalledTimes(2)
      expect(wrapper.vm.formData.lastSyncStatus).toBe('failed')
    })

    it('clears the poll timer on unmount', async () => {
      getProcessStatusApi.mockResolvedValue(true)
      const wrapper = shallowMount(PatchRepository)
      await flushPromises()
      wrapper.unmount()
      // After unmount, advancing timers must not throw or invoke the API again.
      const callsBefore = getProcessStatusApi.mock.calls.length
      await vi.advanceTimersByTimeAsync(20000)
      expect(getProcessStatusApi.mock.calls.length).toBe(callsBefore)
    })
  })
})
