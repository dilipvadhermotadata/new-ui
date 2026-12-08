/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/patch-approval-policy.vue
 * @description Tests approval type selection, hour-input binding, defaultValue re-sync on late-arriving props, and save callback invocation for the PatchApprovalPolicy component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive, nextTick } from 'vue'
import { shallowMount, mount } from '@vue/test-utils'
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
vi.mock('@components/schedule/hour-input.vue', async () => {
  const { bindingStub } = await import('@tests/helpers/binding-stub')
  return bindingStub('HourInput', ['modelValue'])
})

import PatchApprovalPolicy from '../patch-approval-policy.vue'

describe('PatchApprovalPolicy Component', () => {
  const saveFn = vi.fn().mockResolvedValue({})

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const createWrapper = (props = {}) =>
    shallowMount(PatchApprovalPolicy, {
      props: {
        defaultValue: { approvalType: 'all_patches_pre_approved' },
        saveFn,
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('initializes formData from defaultValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData.approvalType).toBe('all_patches_pre_approved')
  })

  it('defines 3 approval policy options', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.patchApprovalPolicyOptions).toHaveLength(3)
  })

  it('calls saveFn on submit', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleSubmit()
    expect(saveFn).toHaveBeenCalledWith(wrapper.vm.formData)
  })

  it('sets processing to true during submit', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('resets processing after saveFn resolves', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.handleSubmit()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('shows HourInput when approvalType is few_patches_will_approved_by_test', () => {
    const wrapper = createWrapper({
      defaultValue: { approvalType: 'few_patches_will_approved_by_test', recurringStartHour: 3 },
    })
    expect(wrapper.findComponent({ name: 'HourInput' }).exists()).toBe(true)
  })

  it('hides HourInput when approvalType is all_patches_pre_approved', () => {
    const wrapper = createWrapper()
    expect(wrapper.findComponent({ name: 'HourInput' }).exists()).toBe(false)
  })

  describe('defaultValue re-sync', () => {
    it('updates formData when defaultValue prop changes', async () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.formData.approvalType).toBe('all_patches_pre_approved')

      await wrapper.setProps({
        defaultValue: { approvalType: 'all_patches_will_manually_approved' },
      })

      expect(wrapper.vm.formData.approvalType).toBe('all_patches_will_manually_approved')
    })

    // Regression: landing directly on this tab mounts the component before the
    // parent's fetch resolves, so defaultValue starts empty and arrives late.
    it('populates formData when defaultValue arrives after mount', async () => {
      const wrapper = createWrapper({ defaultValue: {} })
      expect(wrapper.vm.formData.approvalType).toBeUndefined()

      await wrapper.setProps({
        defaultValue: {
          approvalType: 'few_patches_will_approved_by_test',
          recurringStartHour: 5,
        },
      })

      expect(wrapper.vm.formData.approvalType).toBe('few_patches_will_approved_by_test')
      expect(wrapper.vm.formData.recurringStartHour).toBe(5)
    })

    it('re-syncs on a mutation within the same defaultValue object (deep watch)', async () => {
      const defaultValue = reactive({ approvalType: 'all_patches_pre_approved' })
      const wrapper = shallowMount(PatchApprovalPolicy, { props: { defaultValue, saveFn } })

      defaultValue.approvalType = 'all_patches_will_manually_approved'
      await nextTick()

      expect(wrapper.vm.formData.approvalType).toBe('all_patches_will_manually_approved')
    })

    it('renders HourInput once a test-approval defaultValue arrives late', async () => {
      const wrapper = createWrapper({ defaultValue: {} })
      expect(wrapper.findComponent({ name: 'HourInput' }).exists()).toBe(false)

      await wrapper.setProps({
        defaultValue: { approvalType: 'few_patches_will_approved_by_test', recurringStartHour: 2 },
      })

      expect(wrapper.findComponent({ name: 'HourInput' }).exists()).toBe(true)
    })

    // Object.assign merges rather than replaces, so keys absent from the incoming
    // value survive. Pinning this so a future switch to replacement is a visible change.
    it('retains keys absent from the incoming defaultValue', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          approvalType: 'few_patches_will_approved_by_test',
          recurringStartHour: 9,
        },
      })

      await wrapper.setProps({
        defaultValue: { approvalType: 'all_patches_pre_approved' },
      })

      expect(wrapper.vm.formData.approvalType).toBe('all_patches_pre_approved')
      expect(wrapper.vm.formData.recurringStartHour).toBe(9)
    })
  })

  describe('template binding keys', () => {
    it('binds formData.approvalType to MRadioGroup', () => {
      const wrapper = mount(PatchApprovalPolicy, {
        props: {
          defaultValue: { approvalType: 'all_patches_pre_approved' },
          saveFn: vi.fn().mockResolvedValue({}),
        },
        global: {
          stubs: {
            MRadioGroup: bindingStubComponent('MRadioGroup', ['modelValue']),
          },
        },
      })
      expectBound(wrapper, 'MRadioGroup', 'modelValue', 'all_patches_pre_approved')
    })

    it('binds formData.recurringStartHour to HourInput when test approval type', () => {
      const wrapper = mount(PatchApprovalPolicy, {
        props: {
          defaultValue: {
            approvalType: 'few_patches_will_approved_by_test',
            recurringStartHour: 8,
          },
          saveFn: vi.fn().mockResolvedValue({}),
        },
        global: {
          stubs: {
            MRadioGroup: bindingStubComponent('MRadioGroup', ['modelValue']),
          },
        },
      })
      expectBound(wrapper, 'HourInput', 'modelValue', 8)
    })
  })
})
