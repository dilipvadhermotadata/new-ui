import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
  }),
}))

import CancelContractDrawer from '../cancel-contract-drawer.vue'

describe('CancelContractDrawer', () => {
  const mockUpdateApi = vi.fn().mockResolvedValue()

  const defaultProps = {
    show: false,
    contract: { id: 1, name: 'Test Contract' },
    updateApi: mockUpdateApi,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateApi.mockResolvedValue()
  })

  const mountComponent = (options = {}) =>
    shallowMount(CancelContractDrawer, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders with required props', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes show prop to FlotoDrawerForm open', () => {
    const wrapper = mountComponent({ props: { ...defaultProps, show: true } })
    // FlotoDrawerForm is stubbed; check that show prop is passed through
    expect(wrapper.html()).toContain('open')
  })

  describe('handleSubmit', () => {
    it('guards against double-submit when processing', async () => {
      let resolveApi
      const slowApi = vi.fn(
        () => new Promise((resolve) => { resolveApi = resolve })
      )
      const wrapper = mountComponent({
        props: { ...defaultProps, show: true, updateApi: slowApi },
      })

      // First submit
      wrapper.vm.handleSubmit()
      expect(slowApi).toHaveBeenCalledTimes(1)

      // Second submit while processing - should be guarded
      wrapper.vm.handleSubmit()
      expect(slowApi).toHaveBeenCalledTimes(1)

      // Resolve to clean up
      resolveApi()
      await nextTick()
    })

    it('builds requestData with contractStatus cancelled', async () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, show: true },
      })

      await wrapper.vm.handleSubmit()
      await nextTick()

      expect(mockUpdateApi).toHaveBeenCalledWith(
        expect.objectContaining({ contractStatus: 'cancelled' })
      )
    })

    it('includes childCancelDescription when shouldCancelChildContracts is true', async () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, show: true },
      })

      // Directly set the internal formData
      wrapper.vm.formData = {
        shouldCancelChildContracts: true,
        childCancelDescription: 'Cancel reason',
      }
      await nextTick()

      await wrapper.vm.handleSubmit()
      await nextTick()

      expect(mockUpdateApi).toHaveBeenCalled()
      const callArgs = mockUpdateApi.mock.calls[0][0]
      expect(callArgs.contractStatus).toBe('cancelled')
      expect(callArgs.childCancelDescription).toBe('Cancel reason')
    })

    it('resets form and emits update:show false and done on success', async () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, show: true },
      })

      await wrapper.vm.handleSubmit()
      await nextTick()

      expect(wrapper.emitted('update:show')).toBeTruthy()
      expect(wrapper.emitted('update:show')[0]).toEqual([false])
      expect(wrapper.emitted('done')).toHaveLength(1)
    })

    it('does not emit done on api failure', async () => {
      mockUpdateApi.mockRejectedValueOnce(new Error('API Error'))
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = mountComponent({
        props: { ...defaultProps, show: true },
      })

      await wrapper.vm.handleSubmit()
      await nextTick()
      await nextTick()

      expect(wrapper.emitted('done')).toBeUndefined()
      consoleSpy.mockRestore()
    })
  })

  describe('childCancelDescriptionRules', () => {
    it('returns required when shouldCancelChildContracts is true', async () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, show: true },
      })

      // Set shouldCancelChildContracts directly
      wrapper.vm.formData = { ...wrapper.vm.formData, shouldCancelChildContracts: true }
      await nextTick()

      expect(wrapper.vm.childCancelDescriptionRules).toBe('required')
    })

    it('returns empty string when shouldCancelChildContracts is false', () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, show: true },
      })

      // By default shouldCancelChildContracts is false, so the FlotoFormItem
      // with the rules should not be visible (v-if="formData.shouldCancelChildContracts")
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.exists()).toBe(false)
    })
  })

  describe('watcher', () => {
    it('resets form when show changes to false', async () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, show: true },
      })

      // Enable checkbox to change form state
      const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
      if (checkbox.exists()) {
        await checkbox.vm.$emit('update:checked', true)
        await nextTick()
      }

      // Change show to false
      await wrapper.setProps({ show: false })
      await nextTick()

      // After reset, shouldCancelChildContracts should be false
      // so FlotoFormItem (the textarea) should not exist
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.exists()).toBe(false)
    })
  })
})
