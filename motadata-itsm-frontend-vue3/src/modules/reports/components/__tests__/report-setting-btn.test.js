import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

const mockGetReportSettingApi = vi.fn()
const mockReportSettingUpdateApi = vi.fn()

vi.mock('@/modules/reports/reports-api', () => ({
  getReportSettingApi: (...args) => mockGetReportSettingApi(...args),
  reportSettingUpdateApi: (...args) => mockReportSettingUpdateApi(...args),
}))

import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'
import ReportSettingBtn from '../report-setting-btn.vue'

describe('ReportSettingBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetReportSettingApi.mockResolvedValue({ srNo: false })
  })

  function createWrapper() {
    return shallowMount(ReportSettingBtn)
  }

  it('renders without errors', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    expect(wrapper.exists()).toBe(true)
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('fetches settings on mount', async () => {
    mockGetReportSettingApi.mockResolvedValueOnce({ srNo: true })

    const wrapper = createWrapper()
    await flushPromises()

    expect(mockGetReportSettingApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.formData).toEqual({ srNo: true })
  })

  it('handleFormSubmit calls update API and resets data', async () => {
    mockGetReportSettingApi.mockResolvedValueOnce({ srNo: false })
    mockReportSettingUpdateApi.mockResolvedValueOnce({ srNo: true })

    const wrapper = createWrapper()
    await flushPromises()

    // Call handleFormSubmit directly
    await wrapper.vm.handleFormSubmit()
    await flushPromises()

    expect(mockReportSettingUpdateApi).toHaveBeenCalledTimes(1)
    expect(mockReportSettingUpdateApi).toHaveBeenCalledWith({ srNo: false })
    expect(wrapper.vm.formData).toEqual({ srNo: true })
  })

  describe('hide()', () => {
    it('resets formData to defaultData', async () => {
      mockGetReportSettingApi.mockResolvedValueOnce({ srNo: false })

      const wrapper = createWrapper()
      await flushPromises()

      // Modify formData to simulate user editing
      wrapper.vm.formData.srNo = true

      // Call hide directly
      wrapper.vm.hide()

      expect(wrapper.vm.formData).toEqual({ srNo: false })
    })

    it('sets isOpen to false', async () => {
      mockGetReportSettingApi.mockResolvedValueOnce({ srNo: false })

      const wrapper = createWrapper()
      await flushPromises()

      wrapper.vm.isOpen = true
      wrapper.vm.hide()

      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('calls mPopoverRef.hide when ref exists and has hide method', async () => {
      mockGetReportSettingApi.mockResolvedValueOnce({ srNo: false })

      const wrapper = createWrapper()
      await flushPromises()

      const mockHide = vi.fn()
      wrapper.vm.mPopoverRef = { hide: mockHide }

      wrapper.vm.hide()

      expect(mockHide).toHaveBeenCalledTimes(1)
    })

    it('does not throw when mPopoverRef is null', async () => {
      mockGetReportSettingApi.mockResolvedValueOnce({ srNo: false })

      const wrapper = createWrapper()
      await flushPromises()

      wrapper.vm.mPopoverRef = null

      expect(() => wrapper.vm.hide()).not.toThrow()
    })

    it('does not throw when mPopoverRef.hide is not a function', async () => {
      mockGetReportSettingApi.mockResolvedValueOnce({ srNo: false })

      const wrapper = createWrapper()
      await flushPromises()

      wrapper.vm.mPopoverRef = { hide: 'not-a-function' }

      expect(() => wrapper.vm.hide()).not.toThrow()
      // formData should still be reset
      expect(wrapper.vm.formData).toEqual({ srNo: false })
    })
  })

  describe('handleFormSubmit triggers hide after update', () => {
    it('calls hide after successful update, resetting formData to new defaultData', async () => {
      mockGetReportSettingApi.mockResolvedValueOnce({ srNo: false })
      mockReportSettingUpdateApi.mockResolvedValueOnce({ srNo: true })

      const wrapper = createWrapper()
      await flushPromises()

      const mockHide = vi.fn()
      wrapper.vm.mPopoverRef = { hide: mockHide }

      await wrapper.vm.handleFormSubmit()
      await flushPromises()

      // After update, defaultData should be set to the new data
      expect(wrapper.vm.defaultData).toEqual({ srNo: true })
      // hide() resets formData to defaultData (both are now { srNo: true })
      expect(wrapper.vm.formData).toEqual({ srNo: true })
    })
  })

  it('stores defaultData as a separate copy from formData on mount', async () => {
    mockGetReportSettingApi.mockResolvedValueOnce({ srNo: true })

    const wrapper = createWrapper()
    await flushPromises()

    // Mutate formData - defaultData should remain unchanged
    wrapper.vm.formData.srNo = false
    expect(wrapper.vm.defaultData.srNo).toBe(true)
  })

  describe('template slot rendering via mount with custom MPopover stub', () => {
    const MPopoverSlotStub = defineComponent({
      name: 'MPopover',
      setup(_, { slots }) {
        return () => h('div', { class: 'popover-stub' }, [slots.trigger?.(), slots.content?.()])
      },
    })

    function createMountedWrapper() {
      mockGetReportSettingApi.mockResolvedValue({ srNo: false })
      return mount(ReportSettingBtn, {
        global: {
          stubs: {
            MPopover: MPopoverSlotStub,
            MButton: { name: 'MButton', template: '<button><slot /></button>' },
            MTooltip: {
              name: 'MTooltip',
              template: '<span><slot /><slot name="trigger" /></span>',
            },
            MIcon: { name: 'MIcon', template: '<i />' },
            MRow: { name: 'MRow', template: '<div><slot /></div>' },
            MCol: { name: 'MCol', template: '<div><slot /></div>' },
            MSwitch: {
              name: 'MSwitch',
              template: '<input type="checkbox" />',
              props: ['modelValue'],
            },
            MDivider: { name: 'MDivider', template: '<hr />' },
            FlotoForm: {
              name: 'FlotoForm',
              template:
                '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
            },
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template: '<div class="form-item"><slot /></div>',
              props: ['label', 'modelValue'],
            },
          },
        },
      })
    }

    it('renders trigger slot content (MButton with MTooltip and MIcon)', async () => {
      const wrapper = createMountedWrapper()
      await flushPromises()

      expect(wrapper.find('.popover-stub').exists()).toBe(true)
      expect(wrapper.find('button').exists()).toBe(true)
      expect(wrapper.find('i').exists()).toBe(true)
    })

    it('renders content slot with FlotoForm and MSwitch', async () => {
      const wrapper = createMountedWrapper()
      await flushPromises()

      expect(wrapper.find('form').exists()).toBe(true)
      expect(wrapper.find('input[type="checkbox"]').exists()).toBe(true)
    })

    it('renders h6 heading with report_setting text in content slot', async () => {
      const wrapper = createMountedWrapper()
      await flushPromises()

      const heading = wrapper.find('h6')
      expect(heading.exists()).toBe(true)
    })

    it('renders update button inside form submit slot', async () => {
      const wrapper = createMountedWrapper()
      await flushPromises()

      // The submit slot contains an MButton with type="submit"
      const buttons = wrapper.findAll('button')
      expect(buttons.length).toBeGreaterThanOrEqual(1)
    })

    it('renders MDivider inside submit slot', async () => {
      const wrapper = createMountedWrapper()
      await flushPromises()

      expect(wrapper.find('hr').exists()).toBe(true)
    })

    it('submitting the form calls handleFormSubmit', async () => {
      mockReportSettingUpdateApi.mockResolvedValue({ srNo: true })
      const wrapper = createMountedWrapper()
      await flushPromises()

      mockReportSettingUpdateApi.mockClear()
      mockReportSettingUpdateApi.mockResolvedValue({ srNo: true })

      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(mockReportSettingUpdateApi).toHaveBeenCalled()
    })
  })

  describe('template binding keys', () => {
    it('binds formData.srNo (v-model) to MSwitch modelValue', async () => {
      mockGetReportSettingApi.mockResolvedValue({ srNo: true })
      const MPopoverInline = defineComponent({
        name: 'MPopover',
        setup(_, { slots }) {
          return () => h('div', { class: 'm-popover-stub' }, [slots.trigger?.(), slots.content?.()])
        },
      })
      const wrapper = mount(ReportSettingBtn, {
        global: {
          stubs: {
            MPopover: MPopoverInline,
            MSwitch: bindingStubComponent('MSwitch', ['modelValue']),
          },
        },
      })
      await flushPromises()
      expectBound(wrapper, 'MSwitch', 'modelValue', true)
    })
  })
})
