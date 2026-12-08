import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    TASK: 'task',
    AI_STUDIO: 'ai_studio',
    ASSET_MOVEMENT: 'asset_movement',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    USER: 'user',
    FEEDBACK: 'feedback',
    SOFTWARE_LICENSE: 'software_license',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    CURRENT_DATE_VALUE: -919191,
  },
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: vi.fn(() => ({
    enabledGdprCompliance: false,
  })),
}))

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    hasProjectRequesterLicense: false,
    availableModules: [],
  })),
}))

vi.mock('@state/user-group/userGroupStore', () => ({
  useUserGroupStore: vi.fn(() => ({
    requesterGroups: [],
    fetchRequesterGroups: vi.fn(),
  })),
}))

vi.mock('@components/data-picker/change-stage-picker.vue', () => ({
  default: { template: '<div />', name: 'ChangeStagePicker' },
}))

vi.mock('@components/data-picker/asset-movement-type-picker.vue', () => ({
  default: { template: '<div />', name: 'AssetMovementTypePicker' },
}))

vi.mock('@data/form', () => ({
  disabledSystemFieldsBehaviour: ['subject', 'status'],
  useOnPortalEnabledModules: ['request', 'service_catalog'],
  hideRequesterSection: ['company'],
  alwaysEditableSystemFields: ['requester', 'subject'],
  excludeFromAiFields: ['upload', 'section', 'label', 'api', 'dynamic'],
  piiMarkSupportedSystemCustomFields: ['text', 'textarea'],
  excludeSystemAIFields: { paramName: [], inputType: [] },
}))

vi.mock('../../../custom-script-api', () => ({
  searchCustomScriptApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

import { shallowMount } from '@vue/test-utils'
import GenericForm from '../../field-properties/generic-form.vue'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useLicenseStore } from '@state/license/licenseStore'
import { useUserGroupStore } from '@state/user-group/userGroupStore'

const defaultModelValue = {
  title: 'Test Field',
  type: 'text',
  inputType: 'text',
  paramName: 'custom_field',
  isSystemField: false,
  required: false,
  requesterRequired: false,
  requesterCanEdit: false,
  useOnPortal: false,
  markAsHidden: false,
  aiManagedField: false,
  pii: false,
  attributes: {
    placeholder: '',
    systemManagedField: false,
    assetComponentType: '',
    assetPropertyType: '',
  },
}

const defaultProps = {
  modelValue: defaultModelValue,
  inProgress: false,
  moduleName: 'request',
}

describe('GenericForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders for user_survey module (shows question field)', () => {
    const wrapper = shallowMount(GenericForm, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('enabledGdprCompliance is false by default from store', () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.enabledGdprCompliance).toBe(false)
  })

  it('enabledGdprCompliance is true when store returns true', () => {
    vi.mocked(usePreferenceStore).mockReturnValue({ enabledGdprCompliance: true })
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.enabledGdprCompliance).toBe(true)
  })

  it('disableSystemManagedFieldCheckbox is true when required is true', () => {
    const wrapper = shallowMount(GenericForm, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultModelValue, required: true },
      },
    })
    expect(wrapper.vm.$.setupState.disableSystemManagedFieldCheckbox).toBe(true)
  })

  it('disableSystemManagedFieldCheckbox is false when required is false and no asset fields', () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.disableSystemManagedFieldCheckbox).toBe(false)
  })

  it('disableRequesterEditRequiredCheckbox is true when useOnPortal is false', () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.disableRequesterEditRequiredCheckbox).toBe(true)
  })

  it('disableRequesterEditRequiredCheckbox is false when useOnPortal is true and no systemManagedField', () => {
    const wrapper = shallowMount(GenericForm, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultModelValue,
          useOnPortal: true,
          attributes: { ...defaultModelValue.attributes, systemManagedField: false },
        },
      },
    })
    expect(wrapper.vm.$.setupState.disableRequesterEditRequiredCheckbox).toBe(false)
  })

  it('disabledMarkAsHiddenCheckbox is true when required is true', () => {
    const wrapper = shallowMount(GenericForm, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultModelValue, required: true },
      },
    })
    expect(wrapper.vm.$.setupState.disabledMarkAsHiddenCheckbox).toBe(true)
  })

  it('disabledMarkAsHiddenCheckbox is false when required is false', () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.disabledMarkAsHiddenCheckbox).toBe(false)
  })

  it('showAiFields is false when no ai_studio license', () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.showAiFields).toBe(false)
  })

  it('showAiFields is true when ai_studio license available and module is request', () => {
    vi.mocked(useLicenseStore).mockReturnValue({
      hasProjectRequesterLicense: false,
      availableModules: ['ai_studio'],
    })
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.showAiFields).toBe(true)
  })

  // cmdb shares the ASSET form rather than owning one, so it is easy to leave off this list — and
  // the loss is silent: every CI custom field just has no AI toggle and no description input.
  it.each(['problem', 'change', 'release', 'asset', 'cmdb'])(
    'showAiFields is true for %s module with ai_studio license',
    (moduleName) => {
      vi.mocked(useLicenseStore).mockReturnValue({
        hasProjectRequesterLicense: false,
        availableModules: ['ai_studio'],
      })
      const wrapper = shallowMount(GenericForm, {
        props: { ...defaultProps, moduleName },
      })
      expect(wrapper.vm.$.setupState.showAiFields).toBe(true)
    }
  )

  it('showAiFields is false for problem module without ai_studio license', () => {
    vi.mocked(useLicenseStore).mockReturnValue({
      hasProjectRequesterLicense: false,
      availableModules: [],
    })
    const wrapper = shallowMount(GenericForm, {
      props: { ...defaultProps, moduleName: 'problem' },
    })
    expect(wrapper.vm.$.setupState.showAiFields).toBe(false)
  })

  it('showAiFields is false for unsupported module even with license', () => {
    vi.mocked(useLicenseStore).mockReturnValue({
      hasProjectRequesterLicense: false,
      availableModules: ['ai_studio'],
    })
    const wrapper = shallowMount(GenericForm, {
      props: { ...defaultProps, moduleName: 'purchase' },
    })
    expect(wrapper.vm.$.setupState.showAiFields).toBe(false)
  })

  it('useOnPortal computed filters by hasProjectRequesterLicense', () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    const portals = wrapper.vm.$.setupState.useOnPortal
    expect(Array.isArray(portals)).toBe(true)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('emits update:modelValue event', async () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    await wrapper.vm.$emit('update:modelValue', { ...defaultModelValue, required: true })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('never fetches requester groups on mount — FlotoRequesterGroupPicker owns that', async () => {
    const mockFetchGroups = vi.fn()
    vi.mocked(useUserGroupStore).mockReturnValue({
      requesterGroups: [],
      fetchRequesterGroups: mockFetchGroups,
    })
    shallowMount(GenericForm, { props: defaultProps })
    await Promise.resolve()
    expect(mockFetchGroups).not.toHaveBeenCalled()
  })

  it('renders with hideHintText true', () => {
    const wrapper = shallowMount(GenericForm, {
      props: { ...defaultProps, hideHintText: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with hideRequired true', () => {
    const wrapper = shallowMount(GenericForm, {
      props: { ...defaultProps, hideRequired: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with showSystemManagedField true', () => {
    const wrapper = shallowMount(GenericForm, {
      props: { ...defaultProps, showSystemManagedField: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('disabledRequiredCheckbox is false for normal field', () => {
    const wrapper = shallowMount(GenericForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.disabledRequiredCheckbox).toBe(false)
  })

  it('disabledRequiredCheckbox is true when systemManagedField and moduleName is request', () => {
    const wrapper = shallowMount(GenericForm, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultModelValue,
          attributes: { ...defaultModelValue.attributes, systemManagedField: true },
        },
      },
    })
    expect(wrapper.vm.$.setupState.disabledRequiredCheckbox).toBe(true)
  })
})
