import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    CHANGE: 'change',
    PROBLEM: 'problem',
    TASK: 'task',
    ASSET: 'asset',
    SERVICE_CATALOG: 'serviceCatalog',
    CMDB: 'cmdb',
    PROJECT: 'project',
  },
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    requestFields: vi.fn(() => []),
    changeFields: vi.fn(() => []),
    problemFields: vi.fn(() => []),
    assetFields: vi.fn(() => []),
    taskFields: vi.fn(() => []),
    serviceCatalogFields: vi.fn(() => []),
    userFields: vi.fn(() => []),
  })),
  useFormMethods: vi.fn(() => ({
    fetchForm: vi.fn(),
  })),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request', 'asset'] },
    hasProjectRequesterLicense: { value: false },
  })),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: vi.fn(() => ({
    enableMsp: { value: false },
  })),
}))

vi.mock('@data/form-rules', () => ({
  ruleExecutionOptions: vi.fn(() => [
    { text: 'On Create', value: 'on_create' },
    { text: 'On Update', value: 'on_update' },
  ]),
  ruleApplicableOptions: vi.fn(() => [
    { text: 'All Users', value: 'all_users' },
    { text: 'Technician', value: 'technician' },
  ]),
  ruleEventOptions: vi.fn(() => [
    { text: 'On Form Load', value: 'on_form_load' },
    { text: 'On Field Change', value: 'on_field_change' },
    { text: 'On Form Submit', value: 'on_form_submit' },
  ]),
  actionOptions: vi.fn(() => [
    { key: 'show', type: 'attribute' },
    { key: 'hide', type: 'attribute' },
    { key: 'mandate', type: 'attribute' },
    { key: 'enable', type: 'attribute' },
    { key: 'disable', type: 'attribute' },
    { key: 'set_value', type: 'value' },
    { key: 'clear_value', type: 'value' },
    { key: 'show_options', type: 'option' },
    { key: 'hide_options', type: 'option' },
    { key: 'run_custom_script', type: 'script' },
    { key: 'filter_data', type: 'filter_data' },
  ]),
}))

vi.mock('@data/form', () => ({
  flattenFields: vi.fn((fields) => fields || []),
  buildInputTypeForField: vi.fn((f) => f?.inputType || f?.type || 'text'),
}))

vi.mock('../helpers/action-field-utils', () => ({
  getActionFields: vi.fn(() => []),
}))

vi.mock('@modules/service-catalog/utils/requester-field-data', () => ({
  requesterField: vi.fn(() => ({ id: 9999, paramName: 'requesterId' })),
  requestStatusField: vi.fn(() => ({ id: 9991 })),
  changeExteranSystemField: vi.fn(() => []),
  requesterEmailField: vi.fn(() => ({ id: 9992 })),
  assetExteranSystemField: vi.fn(() => []),
}))

vi.mock('./form-rules-action-list.vue', () => ({
  default: {
    name: 'ActionList',
    template: '<div />',
    props: ['modelValue', 'moduleName', 'actionKeys', 'formFields', 'qualificationOptions'],
  },
}))

vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div />',
    props: ['modelValue', 'moduleName', 'parentId', 'qualificationOptions'],
  },
}))

vi.mock('./qualification-input-dropdown.vue', () => ({
  default: { name: 'QualificationInputDropdown', template: '<div />', props: ['options', 'value'] },
}))

import { useLicenseComputed } from '@/state/license/helpers'
import { useFormComputed } from '@/state/form/helpers'
import FormRulesForm from '../form-rules-form.vue'

const makeFormData = (overrides = {}) => ({
  name: 'Test Rule',
  formRuleExecutionOn: 'on_create_and_update',
  formRuleUserType: 'all_users',
  formRuleEvent: 'on_form_load',
  qualifications: { groups: [], operators: [] },
  actions: [],
  tags: [],
  ...overrides,
})

describe('FormRulesForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['request', 'asset'] },
      hasProjectRequesterLicense: { value: false },
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes the catalog item id, not the saved rule form id, to the conditions', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: {
        formData: { ...makeFormData(), parentId: 8 },
        resetForm: vi.fn(),
        moduleName: 'request',
        parentResourceId: 3,
      },
    })
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('parentId')).toBe(3)
  })

  it('qualificationOptions returns supportedData.qualifications', () => {
    const supportedData = { qualifications: [{ text: 'Status', value: 'status' }] }
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request', supportedData },
    })
    expect(wrapper.vm.qualificationOptions).toEqual(supportedData.qualifications)
  })

  it('qualificationOptions returns empty array when no supportedData', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request' },
    })
    expect(wrapper.vm.qualificationOptions).toEqual([])
  })

  it('actionKeys filters out linkAssetIds when asset not in availableModules', () => {
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: [] },
      hasProjectRequesterLicense: { value: false },
    })
    const supportedData = { actions: [{ key: 'linkAssetIds' }, { key: 'setField' }] }
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request', supportedData },
    })
    expect(wrapper.vm.actionKeys.map((a) => a.key)).not.toContain('linkAssetIds')
    expect(wrapper.vm.actionKeys.map((a) => a.key)).toContain('setField')
  })

  it('actionKeys keeps linkAssetIds when asset in availableModules', () => {
    const supportedData = { actions: [{ key: 'linkAssetIds' }] }
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request', supportedData },
    })
    expect(wrapper.vm.actionKeys.map((a) => a.key)).toContain('linkAssetIds')
  })

  it('tabKeys returns supportedData.tabs', () => {
    const supportedData = { tabs: [{ key: 'tab1' }] }
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request', supportedData },
    })
    expect(wrapper.vm.tabKeys).toEqual([{ key: 'tab1' }])
  })

  it('selectedActionList returns list of action keys', () => {
    const formData = makeFormData({ actions: [{ action: 'setField' }, { action: 'hideField' }] })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm: vi.fn(), moduleName: 'request' },
    })
    expect(wrapper.vm.selectedActionList).toEqual(['setField', 'hideField'])
  })

  // FRE_001 — Rule Event change should retain supported actions and only
  // strip unsupported ones after user confirmation. The handler reads the new
  // event from formData.formRuleEvent (already mutated by v-model on the
  // MRadioGroup) and uses an internal committedRuleEvent ref to revert on
  // cancel.
  it('handleRuleEventChange applies silently when no unsupported actions exist', async () => {
    const resetForm = vi.fn()
    const formData = makeFormData({
      formRuleEvent: 'on_form_load',
      actions: [
        { action: 'set_value', fieldId: 1 },
        { action: 'run_custom_script', fieldValue: 's1' },
      ],
    })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm, moduleName: 'request' },
    })
    formData.formRuleEvent = 'on_form_submit' // simulate v-model mutation
    wrapper.vm.handleRuleEventChange()
    expect(resetForm).toHaveBeenCalledTimes(1)
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        formRuleEvent: 'on_form_submit',
        actions: [
          { action: 'set_value', fieldId: 1 },
          { action: 'run_custom_script', fieldValue: 's1' },
        ],
      })
    )
    expect(wrapper.vm.showRuleEventConfirm).toBe(false)
  })

  it('handleRuleEventChange opens confirm modal when unsupported actions exist', () => {
    const resetForm = vi.fn()
    const formData = makeFormData({
      formRuleEvent: 'on_form_load',
      actions: [
        { action: 'show', fieldId: 1 },
        { action: 'set_value', fieldId: 2 },
      ],
    })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm, moduleName: 'request' },
    })
    formData.formRuleEvent = 'on_form_submit'
    wrapper.vm.handleRuleEventChange()
    expect(resetForm).not.toHaveBeenCalled()
    expect(wrapper.vm.showRuleEventConfirm).toBe(true)
    expect(wrapper.vm.pendingRuleEvent).toBe('on_form_submit')
  })

  it('confirmRuleEventChange strips only unsupported actions and applies the change', () => {
    const resetForm = vi.fn()
    const formData = makeFormData({
      formRuleEvent: 'on_form_load',
      actions: [
        { action: 'show', fieldId: 1 },
        { action: 'set_value', fieldId: 2 },
        { action: 'filter_data', fieldId: 3 },
        { action: 'run_custom_script', fieldValue: 's1' },
      ],
    })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm, moduleName: 'request' },
    })
    formData.formRuleEvent = 'on_form_submit'
    wrapper.vm.handleRuleEventChange()
    wrapper.vm.confirmRuleEventChange()
    expect(resetForm).toHaveBeenCalledTimes(1)
    const payload = resetForm.mock.calls[0][0]
    expect(payload.formRuleEvent).toBe('on_form_submit')
    expect(payload.actions).toEqual([
      { action: 'set_value', fieldId: 2 },
      { action: 'run_custom_script', fieldValue: 's1' },
    ])
    expect(wrapper.vm.pendingRuleEvent).toBeNull()
  })

  it('cancelRuleEventChange reverts formData.formRuleEvent to the committed value', () => {
    const resetForm = vi.fn()
    const formData = makeFormData({
      formRuleEvent: 'on_form_load',
      actions: [{ action: 'show', fieldId: 1 }],
    })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm, moduleName: 'request' },
    })
    formData.formRuleEvent = 'on_form_submit'
    wrapper.vm.handleRuleEventChange()
    expect(wrapper.vm.showRuleEventConfirm).toBe(true)
    wrapper.vm.cancelRuleEventChange()
    expect(resetForm).toHaveBeenCalledTimes(1)
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ formRuleEvent: 'on_form_load' })
    )
    expect(wrapper.vm.pendingRuleEvent).toBeNull()
  })

  it('handleRuleEventChange preserves fieldsChangedTrigger when leaving on_field_change (so a round-trip back to on_field_change keeps the field selection)', () => {
    const resetForm = vi.fn()
    const formData = makeFormData({
      formRuleEvent: 'on_field_change',
      fieldsChangedTrigger: ['statusId'],
      actions: [{ action: 'set_value', fieldId: 1 }],
    })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm, moduleName: 'request' },
    })
    formData.formRuleEvent = 'on_form_load'
    wrapper.vm.handleRuleEventChange()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        formRuleEvent: 'on_form_load',
        fieldsChangedTrigger: ['statusId'],
      })
    )
  })

  it('handleRuleEventChange preserves fieldsChangedTrigger when switching to on_field_change', () => {
    const resetForm = vi.fn()
    const formData = makeFormData({
      formRuleEvent: 'on_form_load',
      fieldsChangedTrigger: ['statusId'],
      actions: [],
    })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm, moduleName: 'request' },
    })
    formData.formRuleEvent = 'on_field_change'
    wrapper.vm.handleRuleEventChange()
    const payload = resetForm.mock.calls[0][0]
    expect(payload.formRuleEvent).toBe('on_field_change')
    expect(payload.fieldsChangedTrigger).toEqual(['statusId'])
  })

  it('handleRuleEventChange is a no-op when the value did not change', () => {
    const resetForm = vi.fn()
    const formData = makeFormData({ formRuleEvent: 'on_form_load' })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm, moduleName: 'request' },
    })
    wrapper.vm.handleRuleEventChange()
    expect(resetForm).not.toHaveBeenCalled()
    expect(wrapper.vm.showRuleEventConfirm).toBe(false)
  })

  it('Rule Event change is functional when editing an existing rule (disabled gate removed)', () => {
    const resetForm = vi.fn()
    const formData = makeFormData({
      id: 42,
      formRuleEvent: 'on_form_load',
      actions: [{ action: 'set_value', fieldId: 1 }],
    })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData, resetForm, moduleName: 'request' },
    })
    formData.formRuleEvent = 'on_field_change'
    wrapper.vm.handleRuleEventChange()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ formRuleEvent: 'on_field_change' })
    )
  })

  // Task and Asset have no requester field on their form — requesterDetails
  // would stay empty at runtime and the From mapping would silently resolve
  // to undefined. Don't offer the option at configuration time.
  it('requesterSourceOptions returns an empty list for the task module', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'task' },
    })
    expect(wrapper.vm.requesterSourceOptions).toEqual([])
  })

  it('requesterSourceOptions returns an empty list for the asset module', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'asset' },
    })
    expect(wrapper.vm.requesterSourceOptions).toEqual([])
  })

  it('requesterSourceOptions returns the populated source list for the request module', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request' },
    })
    const titles = wrapper.vm.requesterSourceOptions.map((o) => o.text)
    expect(titles).toContain('manager')
    expect(titles).toContain('location')
  })

  // LUM_001 — Logged-in User Fields is a separate section in the same From
  // dropdown, scoped by spec to Request / Problem / Change.
  it.each(['request', 'problem', 'change'])(
    'loggedInUserSourceOptions is populated for the %s module',
    (moduleName) => {
      const wrapper = shallowMountWithPlugins(FormRulesForm, {
        props: { formData: makeFormData(), resetForm: vi.fn(), moduleName },
      })
      const titles = wrapper.vm.loggedInUserSourceOptions.map((o) => o.text)
      expect(titles).toContain('manager')
      expect(titles).toContain('location')
      expect(titles).toContain('email')
      expect(titles).toContain('logon_name')
    }
  )

  // Service Catalog is deliberately out of scope for LUM_001 even though it
  // DOES offer requester mapping — asserted together so the asymmetry is
  // recorded as intentional rather than rediscovered as a bug.
  // service_catalog has no `service_catalogFields` helper, so it is always
  // mounted with an explicit customFields prop (see views/list.vue).
  it('loggedInUserSourceOptions is empty for service_catalog while requester options remain', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: {
        formData: makeFormData(),
        resetForm: vi.fn(),
        moduleName: 'service_catalog',
        customFields: [],
      },
    })
    expect(wrapper.vm.loggedInUserSourceOptions).toEqual([])
    expect(wrapper.vm.requesterSourceOptions.length).toBeGreaterThan(0)
  })

  it.each(['task', 'asset'])(
    'loggedInUserSourceOptions is empty for the %s module',
    (moduleName) => {
      const wrapper = shallowMountWithPlugins(FormRulesForm, {
        props: { formData: makeFormData(), resetForm: vi.fn(), moduleName },
      })
      expect(wrapper.vm.loggedInUserSourceOptions).toEqual([])
    }
  )

  it('loggedInUserSourceOptions keys are logged_in_user-prefixed and grouped separately', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request' },
    })
    const options = wrapper.vm.loggedInUserSourceOptions
    expect(options.length).toBeGreaterThan(0)
    options.forEach((o) => {
      expect(o.key.startsWith('logged_in_user.')).toBe(true)
      expect(o.groupName).toBe('logged_in_user_fields')
    })
    // The prefix is what the runtime resolver keys on to pick the logged-in
    // user context instead of the requester's.
    expect(options.map((o) => o.key)).toContain('logged_in_user.email')
  })

  // The two sections carry the same profile fields under distinct keys, so a
  // rule can map Requester.Location and Logged-in User.Location independently.
  it('fromSourceOptions merges both sections without key collisions', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request' },
    })
    const merged = wrapper.vm.fromSourceOptions
    const keys = merged.map((o) => o.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toContain('requester.locationId')
    expect(keys).toContain('logged_in_user.locationId')
    expect(merged.length).toBe(
      wrapper.vm.requesterSourceOptions.length + wrapper.vm.loggedInUserSourceOptions.length
    )
  })

  it('requesterSourceOptions excludes system and dependent custom user fields', () => {
    const userFieldList = [
      { id: 101, title: 'User Text', type: 'text', inputType: 'text' },
      { id: 102, title: 'User Dependent', type: 'dependent', inputType: 'dependent' },
      { id: 103, title: 'User Time', type: 'time', inputType: 'time' },
      { id: 104, title: 'User Number', type: 'number', inputType: 'number' },
    ]
    vi.mocked(useFormComputed).mockReturnValue({
      requestFields: vi.fn(() => []),
      // Mirror the real userFields helper: drop fields whose `type`/`inputType`
      // is in the exclude list. The source calls userFields({ exclude:
      // ['system', 'dependent'] }), so dependent fields are filtered out while
      // other custom types (text, time, number) are kept.
      userFields: vi.fn((args = {}) => {
        const exclude = args.exclude || []
        return userFieldList.filter((f) => {
          if (exclude.includes('system') && f.isSystemField === true) return false
          if (f.inputType && exclude.includes(f.inputType)) return false
          if (f.type && exclude.includes(f.type)) return false
          return true
        })
      }),
      changeFields: vi.fn(() => []),
      problemFields: vi.fn(() => []),
      assetFields: vi.fn(() => []),
      taskFields: vi.fn(() => []),
      serviceCatalogFields: vi.fn(() => []),
    })
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request' },
    })
    const customSourceIds = wrapper.vm.requesterSourceOptions
      .filter((o) => /^requester\.\d+$/.test(o.key))
      .map((o) => o.key)
    expect(customSourceIds).toContain('requester.101')
    expect(customSourceIds).toContain('requester.104')
    // dependent fields are excluded via exclude: ['system', 'dependent']
    expect(customSourceIds).not.toContain('requester.102')
    // time fields are NOT in the exclude list, so they remain available
    expect(customSourceIds).toContain('requester.103')
  })

  it('flattenFieldsArray adds requester fields for service-catalog module', () => {
    const wrapper = shallowMountWithPlugins(FormRulesForm, {
      props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'serviceCatalog' },
    })
    expect(wrapper.vm.flattenFieldsArray.some((f) => f.id === 9999)).toBe(true)
  })

  describe('Bug 41479 — hasProjectRequesterLicense scope', () => {
    const techField = { id: 201, paramName: 'technicianId', inputType: 'technician', type: 'user' }
    const groupField = {
      id: 202,
      paramName: 'groupId',
      inputType: 'technician_group',
      type: 'user_group',
    }

    const mockFieldsForModule = (moduleKey) => {
      vi.mocked(useFormComputed).mockReturnValue({
        requestFields: vi.fn(() => (moduleKey === 'request' ? [techField, groupField] : [])),
        problemFields: vi.fn(() => (moduleKey === 'problem' ? [techField, groupField] : [])),
        taskFields: vi.fn(() => (moduleKey === 'task' ? [techField, groupField] : [])),
        // 'project' module: form store helpers expose projectFields()
        projectFields: vi.fn(() => (moduleKey === 'project' ? [techField, groupField] : [])),
        changeFields: vi.fn(() => []),
        assetFields: vi.fn(() => []),
        serviceCatalogFields: vi.fn(() => []),
        userFields: vi.fn(() => []),
      })
    }

    it('does NOT remap technicianId / groupId for Request module when Project license is enabled', () => {
      vi.mocked(useLicenseComputed).mockReturnValue({
        availableModules: { value: ['request', 'project'] },
        hasProjectRequesterLicense: { value: true },
      })
      mockFieldsForModule('request')
      const wrapper = shallowMountWithPlugins(FormRulesForm, {
        props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'request' },
      })
      const tech = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'technicianId')
      const group = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'groupId')
      // Original inputTypes must be preserved so Technician custom fields can map to Assignee.
      expect(tech.inputType).toBe('technician')
      expect(group.inputType).toBe('technician_group')
    })

    it('does NOT remap technicianId / groupId for Problem module when Project license is enabled', () => {
      vi.mocked(useLicenseComputed).mockReturnValue({
        availableModules: { value: ['problem', 'project'] },
        hasProjectRequesterLicense: { value: true },
      })
      mockFieldsForModule('problem')
      const wrapper = shallowMountWithPlugins(FormRulesForm, {
        props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'problem' },
      })
      const tech = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'technicianId')
      expect(tech.inputType).toBe('technician')
    })

    it('remaps technicianId → requester and groupId → user_group for the Task (Project Task) module when license is enabled', () => {
      vi.mocked(useLicenseComputed).mockReturnValue({
        availableModules: { value: ['task', 'project'] },
        hasProjectRequesterLicense: { value: true },
      })
      mockFieldsForModule('task')
      const wrapper = shallowMountWithPlugins(FormRulesForm, {
        props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'task' },
      })
      const tech = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'technicianId')
      const group = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'groupId')
      expect(tech.inputType).toBe('requester')
      expect(group.inputType).toBe('user_group')
    })

    it('does NOT remap technicianId / groupId for the Task module when the Project license is DISABLED', () => {
      vi.mocked(useLicenseComputed).mockReturnValue({
        availableModules: { value: ['task', 'project'] },
        hasProjectRequesterLicense: { value: false },
      })
      mockFieldsForModule('task')
      const wrapper = shallowMountWithPlugins(FormRulesForm, {
        props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'task' },
      })
      const tech = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'technicianId')
      const group = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'groupId')
      expect(tech.inputType).toBe('technician')
      expect(group.inputType).toBe('technician_group')
    })

    // This repo has no Project form rules (Project is not in
    // formRulesSupportedModules); Project Tasks use the Task module. The remap
    // is therefore scoped to Constants.TASK only — the 'project' moduleName must
    // fall through unchanged even with the license enabled.
    it('does NOT remap for the Project module even when license is enabled (no Project form rules in this repo)', () => {
      vi.mocked(useLicenseComputed).mockReturnValue({
        availableModules: { value: ['project'] },
        hasProjectRequesterLicense: { value: true },
      })
      mockFieldsForModule('project')
      const wrapper = shallowMountWithPlugins(FormRulesForm, {
        props: { formData: makeFormData(), resetForm: vi.fn(), moduleName: 'project' },
      })
      const tech = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'technicianId')
      const group = wrapper.vm.flattenFieldsArray.find((f) => f.paramName === 'groupId')
      expect(tech.inputType).toBe('technician')
      expect(group.inputType).toBe('technician_group')
    })
  })
})
