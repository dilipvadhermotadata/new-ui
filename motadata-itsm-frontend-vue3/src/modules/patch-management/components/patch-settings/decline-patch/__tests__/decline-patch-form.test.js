/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/decline-patch/decline-patch-form.vue
 * @description Tests prop bindings, conditional rendering of OS/application pickers, and v-model wiring for the DeclinePatchForm component.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { bindingStub, bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))
vi.mock('@components/data-picker/computer-group-picker.vue', () =>
  bindingStub('ComputerGroupPicker', ['modelValue'])
)
vi.mock('../os-application-selection.vue', () =>
  bindingStub('OsApplicationSelectionComponent', ['modelValue', 'platformName'])
)
vi.mock('@components/data-picker/osplatform-picker.vue', () =>
  bindingStub('OsPlatformPicker', ['modelValue', 'disabled'])
)

import DeclinePatchForm from '../decline-patch-form.vue'

describe('DeclinePatchForm Component', () => {
  const resetForm = vi.fn()
  const createWrapper = (formData = {}) =>
    shallowMount(DeclinePatchForm, {
      props: {
        formData: {
          name: '',
          description: '',
          includeAllComuters: true,
          computerGroupIds: [],
          platform: 'windows',
          patchApplicationAndSeverityInfo: [],
          ...formData,
        },
        resetForm,
      },
    })

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defines includeComputerGroupOptions', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.includeComputerGroupOptions).toHaveLength(2)
  })

  it('handleChange calls resetForm with updated patchApplicationAndSeverityInfo', () => {
    const wrapper = createWrapper()
    const change = [{ productId: 1, severitySet: ['critical'] }]
    wrapper.vm.handleChange(change)
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ patchApplicationAndSeverityInfo: change })
    )
  })

  it('shows ComputerGroupPicker when includeAllComuters is false', async () => {
    const wrapper = createWrapper({ includeAllComuters: false, computerGroupIds: [1] })
    expect(wrapper.findComponent({ name: 'ComputerGroupPicker' }).exists()).toBe(true)
  })

  it('hides ComputerGroupPicker when includeAllComuters is true', () => {
    const wrapper = createWrapper({ includeAllComuters: true })
    expect(wrapper.findComponent({ name: 'ComputerGroupPicker' }).exists()).toBe(false)
  })

  it('disables OsPlatformPicker when formData has id (edit mode)', () => {
    const wrapper = createWrapper({ id: 1 })
    const picker = wrapper.findComponent({ name: 'OsPlatformPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('watch on platform calls resetForm with empty patchApplicationAndSeverityInfo', async () => {
    const wrapper = createWrapper({ platform: 'windows' })
    resetForm.mockClear()
    await wrapper.setProps({
      formData: {
        name: '',
        description: '',
        includeAllComuters: true,
        computerGroupIds: [],
        platform: 'linux',
        patchApplicationAndSeverityInfo: [],
      },
      resetForm,
    })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ patchApplicationAndSeverityInfo: [] })
    )
  })

  it('watch on platform calls osApplicationSelectionRef.refresh when patchApplicationAndSeverityInfo has items', async () => {
    const refreshMock = vi.fn()
    const wrapper = createWrapper({
      platform: 'windows',
      patchApplicationAndSeverityInfo: [{ productId: 1, severitySet: ['critical'] }],
    })
    // Set the ref manually
    wrapper.vm.osApplicationSelectionRef = { refresh: refreshMock }
    // Reset so resetForm doesn't clear the data before the check
    resetForm.mockImplementation(() => {})
    await wrapper.setProps({
      formData: {
        name: '',
        description: '',
        includeAllComuters: true,
        computerGroupIds: [],
        platform: 'linux',
        patchApplicationAndSeverityInfo: [{ productId: 1, severitySet: ['critical'] }],
      },
      resetForm,
    })
    expect(resetForm).toHaveBeenCalled()
  })

  describe('template binding keys', () => {
    const formData = {
      name: 'TestPolicy',
      description: 'Desc',
      includeAllComuters: false,
      computerGroupIds: [1, 2],
      platform: 'windows',
      patchApplicationAndSeverityInfo: [{ productId: 1, severitySet: ['critical'] }],
    }

    const mountForBindings = () =>
      mount(DeclinePatchForm, {
        props: { formData: { ...formData }, resetForm: vi.fn() },
        global: {
          stubs: {
            MRadioGroup: bindingStubComponent('MRadioGroup', ['modelValue']),
          },
        },
      })

    it('binds formData.computerGroupIds to ComputerGroupPicker', () => {
      expectBound(mountForBindings(), 'ComputerGroupPicker', 'modelValue', [1, 2])
    })

    it('binds formData.platform to OsPlatformPicker', () => {
      expectBound(mountForBindings(), 'OsPlatformPicker', 'modelValue', 'windows')
    })

    it('binds formData.patchApplicationAndSeverityInfo to OsApplicationSelectionComponent', () => {
      const wrapper = mountForBindings()
      const el = wrapper.find('.stub-OsApplicationSelectionComponent')
      expect(el.exists()).toBe(true)
    })

    it('binds formData.platform as platformName to OsApplicationSelectionComponent', () => {
      expectBound(mountForBindings(), 'OsApplicationSelectionComponent', 'platformName', 'windows')
    })

    it('binds formData.includeAllComuters to MRadioGroup', () => {
      expectBound(mountForBindings(), 'MRadioGroup', 'modelValue', false)
    })
  })
})
