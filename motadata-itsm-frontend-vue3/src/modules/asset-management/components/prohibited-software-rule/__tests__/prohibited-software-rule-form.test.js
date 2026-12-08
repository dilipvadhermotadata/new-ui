import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: { name: 'QualificationList', template: '<div/>' },
}))

vi.mock('@/modules/asset-management/components/shared/platform-uninstall-action.vue', () => ({
  default: { name: 'PlatformUninstallAction', template: '<div class="platform-action-stub"/>' },
}))

import ProhibitedSoftwareRuleForm from '../prohibited-software-rule-form.vue'

describe('ProhibitedSoftwareRuleForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultFormData = () => ({
    name: 'Test Rule',
    description: 'A test rule',
    moduleName: 'software_rules',
    qualifications: { groups: [], operators: [] },
  })

  const defaultSupportData = {
    qualifications: [{ label: 'Software Name', value: 'name' }],
  }

  const mountComponent = (props = {}) => {
    const formData = props.formData ?? defaultFormData()
    const wrapper = shallowMount(ProhibitedSoftwareRuleForm, {
      props: {
        formData,
        supportData: defaultSupportData,
        disabled: false,
        ...props,
        ...(props.formData ? {} : { formData }),
      },
      global: { plugins: [createPinia()] },
    })
    return { wrapper, formData }
  }

  it('renders without error', () => {
    const { wrapper } = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the OS-tabbed PlatformUninstallAction component', () => {
    const { wrapper } = mountComponent()
    expect(wrapper.findComponent({ name: 'PlatformUninstallAction' }).exists()).toBe(true)
  })

  it('seeds an empty platformActionMap when the form data has none', () => {
    const { formData } = mountComponent()
    expect(Object.keys(formData.platformActionMap)).toEqual(['windows', 'unix', 'mac'])
    expect(formData.platformActionMap.windows.actionType).toBe('pre_uninstall_command')
  })

  it('keeps an existing platformActionMap intact', () => {
    const formData = {
      ...defaultFormData(),
      platformActionMap: {
        windows: { actionType: 'pre_uninstall_command', silentUninstallCommand: 'msiexec /qn' },
      },
    }
    mountComponent({ formData })
    expect(formData.platformActionMap.windows.silentUninstallCommand).toBe('msiexec /qn')
  })

  it('accepts disabled=true prop', () => {
    const { wrapper } = mountComponent({ disabled: true })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('qualificationOptions returns supportData.qualifications', () => {
    const { wrapper } = mountComponent()
    expect(wrapper.vm.$.setupState.qualificationOptions).toEqual(defaultSupportData.qualifications)
  })

  it('qualificationOptions is empty array when supportData has no qualifications', () => {
    const { wrapper } = mountComponent({ supportData: {} })
    expect(wrapper.vm.$.setupState.qualificationOptions).toEqual([])
  })
})
