/**
 * @testType Component
 * @covers src/modules/patch-management/components/red-hat-patch-settings/red-hat-patching-methods.vue
 * @description Tests radio option definitions, patching method selection, and update function invocation for the RedHatPatchingMethods component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

import RedHatPatchingMethods from '../red-hat-patching-methods.vue'

describe('RedHatPatchingMethods Component', () => {
  const defaultProps = {
    defaultValue: {
      performRedHatPatchManagementThroughSatelliteServer: false,
    },
    updateFn: vi.fn().mockResolvedValue({}),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(RedHatPatchingMethods, {
      props: defaultProps,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defines two radio options', () => {
    const wrapper = shallowMount(RedHatPatchingMethods, {
      props: defaultProps,
    })
    expect(wrapper.vm.redHatPatchingMethodOptions).toHaveLength(2)
  })

  it('initializes formData from defaultValue', () => {
    const wrapper = shallowMount(RedHatPatchingMethods, {
      props: defaultProps,
    })
    expect(
      wrapper.vm.formData.performRedHatPatchManagementThroughSatelliteServer
    ).toBe(false)
  })

  it('shows confirmation modal on method change', () => {
    const wrapper = shallowMount(RedHatPatchingMethods, {
      props: defaultProps,
    })
    wrapper.vm.onRedHatMethodChange()
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('hides modal and reverts value on cancel', () => {
    const wrapper = shallowMount(RedHatPatchingMethods, {
      props: defaultProps,
    })
    wrapper.vm.formData.performRedHatPatchManagementThroughSatelliteServer = true
    wrapper.vm.showModal = true
    wrapper.vm.hideConfirmation()
    expect(wrapper.vm.showModal).toBe(false)
    expect(
      wrapper.vm.formData.performRedHatPatchManagementThroughSatelliteServer
    ).toBe(false)
  })

  it('calls updateFn on confirm', async () => {
    const wrapper = shallowMount(RedHatPatchingMethods, {
      props: defaultProps,
    })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    expect(defaultProps.updateFn).toHaveBeenCalledWith(wrapper.vm.formData)
  })

  it('updates formData when defaultValue prop changes', async () => {
    const wrapper = shallowMount(RedHatPatchingMethods, {
      props: defaultProps,
    })
    await wrapper.setProps({
      defaultValue: {
        performRedHatPatchManagementThroughSatelliteServer: true,
      },
    })
    expect(
      wrapper.vm.formData.performRedHatPatchManagementThroughSatelliteServer
    ).toBe(true)
  })

  it('handleConfirmAction sets processing during call', async () => {
    const wrapper = shallowMount(RedHatPatchingMethods, { props: defaultProps })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleConfirmAction updates previousValue on success', async () => {
    const wrapper = shallowMount(RedHatPatchingMethods, { props: defaultProps })
    wrapper.vm.formData.performRedHatPatchManagementThroughSatelliteServer = true
    await wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(wrapper.vm.previousValue).toBe(true)
  })

  it('handleConfirmAction hides modal on success', async () => {
    const wrapper = shallowMount(RedHatPatchingMethods, { props: defaultProps })
    wrapper.vm.showModal = true
    await wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction resets processing on failure', async () => {
    const failUpdateFn = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = shallowMount(RedHatPatchingMethods, {
      props: { ...defaultProps, updateFn: failUpdateFn },
    })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })
})
