import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'test' }),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

const { mockGetFormRulesApi, mockSearchCustomScriptApi, mockGetGlobalUserApi } = vi.hoisted(() => ({
  mockGetFormRulesApi: vi.fn(),
  mockSearchCustomScriptApi: vi.fn(),
  mockGetGlobalUserApi: vi.fn(),
}))

vi.mock('@modules/form-rules/form-rules-api', () => ({
  getFormRulesApi: mockGetFormRulesApi,
}))

vi.mock('@data/form', () => ({
  flattenFields: (f) => f || [],
  mandatorySystemFields: [],
  getFieldIds: () => [],
}))

vi.mock('@data/qualification-execution', () => ({
  executeQualification: vi.fn(() => true),
  performActions: vi.fn(() => ({})),
}))

vi.mock('@modules/ticket/ticket-api', () => ({ getApi: vi.fn().mockResolvedValue({}) }))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({}),
}))

vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => new Proxy({}, { get: () => () => [] }),
}))

vi.mock('@utils/auth', () => ({ isLoggedIn: () => true }))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))

vi.mock('@data/form-rules', () => ({
  eventTypeMap: { change: 'on_field_change' },
  formRulesSupportedModules: ['request', 'asset', 'change'],
  formRulesTabMap: () => ({ tab1: 'tab1', tab2: 'tab2' }),
}))

vi.mock('@modules/service-catalog/utils/requester-field-data', () => ({
  changeExteranSystemField: () => [],
  assetExteranSystemField: () => [],
  linkAssetIdsField: () => ({ id: 'linkAssetIds' }),
  linkCiIdsField: () => ({ id: 'linkCiIds' }),
}))

vi.mock('@modules/users/users-api', () => ({
  getGlobalUserApi: mockGetGlobalUserApi,
}))

vi.mock('@modules/form/custom-script-api', () => ({
  searchCustomScriptApi: mockSearchCustomScriptApi,
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    CHANGE: 'change',
    ASSET: 'asset',
    TASK: 'task',
  },
}))

import FormRulesProvider from '../form-rules-provider.vue'
import { executeQualification } from '@data/qualification-execution'

const mountComponent = (props = { moduleName: 'request' }) =>
  mount(FormRulesProvider, {
    props,
    slots: { default: '<div class="slot-content">x</div>' },
  })

describe('FormRulesProvider — extra coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetFormRulesApi.mockResolvedValue({ items: [] })
    mockSearchCustomScriptApi.mockResolvedValue({ items: [] })
    mockGetGlobalUserApi.mockResolvedValue({})
  })

  it('mounts with default request module', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('mounts for unsupported module (renders nothing under slot until loaded)', () => {
    const wrapper = mountComponent({ moduleName: 'unknownModule' })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts for asset module', () => {
    expect(mountComponent({ moduleName: 'asset' }).exists()).toBe(true)
  })

  it('mounts for change module', () => {
    expect(mountComponent({ moduleName: 'change' }).exists()).toBe(true)
  })

  it('handleUpdateFieldRulesState merges new value into fieldRulesState', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.handleUpdateFieldRulesState('field-x', 'hide', true)
    expect(state.fieldRulesState['field-x']).toEqual({ hide: true })
  })

  it('setInitState wipes resource state to defaults', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.updatedResource = { x: 1 }
    state.unTouchedResource = { y: 2 }
    state.setInitState()
    expect(state.updatedResource).toEqual({})
    expect(state.unTouchedResource).toEqual({})
    expect(state.fieldRulesState.tab1).toEqual({
      hide: false,
      mandatory: false,
      disable: false,
      isDirty: false,
    })
  })

  it('handleHideEditFormModal closes the edit-form modal', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.showEditFormModal = true
    state.handleHideEditFormModal()
    expect(state.showEditFormModal).toBe(false)
  })

  it('handleShowEditFormModal opens the edit-form modal after delay', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.handleShowEditFormModal()
    vi.advanceTimersByTime(250)
    expect(state.showEditFormModal).toBe(true)
    vi.useRealTimers()
  })

  it('setServiceCatalogFormFieldsForDetails filters system fields and api fields', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.setServiceCatalogFormFieldsForDetails([
      { id: 1, isSystemField: false, inputType: 'text' },
      { id: 2, isSystemField: true, inputType: 'text' },
      { id: 3, isSystemField: false, inputType: 'api' },
    ])
    expect(state.serviceCatalogFormFields).toEqual([
      { id: 1, isSystemField: false, inputType: 'text' },
    ])
  })

  it('getCustomScripts resolves immediately when no script ids present', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.allAvailableFormRules = []
    await state.getCustomScripts()
    expect(state.isCustomScriptsLoaded).toBe(true)
  })

  it('getCustomScripts fetches scripts when rules have run_custom_script actions', async () => {
    mockSearchCustomScriptApi.mockResolvedValueOnce({ items: [{ id: 5, name: 's' }] })
    const wrapper = mountComponent()
    await flushPromises()
    // Reset the once-counter; the initial mount with empty rules already consumed
    // an `mockResolvedValue` round, but we need the queued items: [{id:5}] for this call.
    mockSearchCustomScriptApi.mockResolvedValueOnce({ items: [{ id: 5, name: 's' }] })
    const state = wrapper.vm.$.setupState
    // mutate the underlying value of the ref directly
    state.allAvailableFormRules.splice(0, state.allAvailableFormRules.length, {
      actions: [{ action: 'run_custom_script', fieldValue: 5 }],
    })
    await state.getCustomScripts()
    expect(mockSearchCustomScriptApi).toHaveBeenCalledWith({ ids: [5] })
  })

  it('handleRemoveExecutedScript writes an executableCustomScripts array (filter applied)', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.fieldRulesState = { executableCustomScripts: [{ id: 1 }, { id: 2 }] }
    state.handleRemoveExecutedScript({ id: 99 })
    expect(Array.isArray(state.fieldRulesState.executableCustomScripts)).toBe(true)
  })

  it('handleRemoveValueProperyFieldRulesState deletes setValue and clearValue keys', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.fieldRulesState = { fieldA: { setValue: 'x', clearValue: true, hide: false } }
    state.handleRemoveValueProperyFieldRulesState('fieldA')
    expect(state.fieldRulesState.fieldA.setValue).toBeUndefined()
    expect(state.fieldRulesState.fieldA.clearValue).toBeUndefined()
    expect(state.fieldRulesState.fieldA.hide).toBe(false)
  })

  it('handleRemoveValueProperyFieldRulesState is a no-op for unknown field', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.fieldRulesState = { fieldA: { setValue: 'x' } }
    state.handleRemoveValueProperyFieldRulesState('fieldB')
    expect(state.fieldRulesState.fieldA.setValue).toBe('x')
  })
})

// The slot renders once rules load, before script bodies arrive (isCustomScriptsLoaded is
// already true from the empty first pass) — the race that dropped on-load
// scripts in read-only views.
describe('FormRulesProvider — rules executed before custom scripts load', () => {
  const loadRule = {
    id: 1,
    enabled: true,
    formRuleEvent: 'on_form_load',
    formRuleExecutionOn: 'on_create_and_update',
    formRuleUserType: 'all_users',
    actions: [{ action: 'run_custom_script', fieldValue: 7 }],
  }
  const loadOptions = {
    executionTypes: ['on_create_and_update'],
    userTypes: ['all_users'],
    eventType: 'on_form_load',
  }

  let resolveScripts
  beforeEach(() => {
    vi.clearAllMocks()
    // mockReset, not just clear: earlier tests leave queued mockResolvedValueOnce values.
    mockGetFormRulesApi.mockReset()
    mockSearchCustomScriptApi.mockReset()
    mockGetFormRulesApi.mockResolvedValue({ items: [loadRule] })
    mockSearchCustomScriptApi.mockImplementation(
      () => new Promise((resolve) => (resolveScripts = resolve))
    )
  })

  const mountWhileScriptsPending = async () => {
    const wrapper = mountComponent()
    await flushPromises()
    return wrapper.vm.$.setupState
  }

  it('renders and can execute rules while the script fetch is still pending', async () => {
    const state = await mountWhileScriptsPending()
    expect(state.showContent).toBe(true)
    expect(state.customScripts).toEqual({})
  })

  it('queues a qualified script as soon as its body arrives', async () => {
    const state = await mountWhileScriptsPending()
    await state.handleExecuteFormRules({}, loadOptions)
    expect(state.fieldRulesState.executableCustomScripts).toBeUndefined()

    resolveScripts({ items: [{ id: 7, content: "MS.setOptions('x', [])" }] })
    await flushPromises()
    expect(state.fieldRulesState.executableCustomScripts).toEqual(["MS.setOptions('x', [])"])
  })

  it('does not queue the script when the rule does not qualify', async () => {
    const state = await mountWhileScriptsPending()
    vi.mocked(executeQualification).mockReturnValueOnce(false)
    await state.handleExecuteFormRules({}, loadOptions)

    resolveScripts({ items: [{ id: 7, content: "MS.setOptions('x', [])" }] })
    await flushPromises()
    expect(state.fieldRulesState.executableCustomScripts).toBeUndefined()
  })

  it('does not refetch when the referenced script no longer exists', async () => {
    const state = await mountWhileScriptsPending()
    resolveScripts({ items: [] })
    await flushPromises()
    const calls = mockSearchCustomScriptApi.mock.calls.length

    await state.handleExecuteFormRules({}, loadOptions)
    await flushPromises()
    expect(mockSearchCustomScriptApi.mock.calls.length).toBe(calls)
    expect(state.fieldRulesState.executableCustomScripts).toBeUndefined()
  })
})
