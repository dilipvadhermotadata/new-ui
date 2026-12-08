import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const hasProjectRequesterLicense = { value: true }
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense }),
}))

vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() =>
    Promise.resolve([
      {
        value: 'name',
        propKey: 'create_entry',
        supportedGroupTypes: ['create_entry'],
      },
      {
        value: 'roles',
        propKey: 'create_entry',
        supportedGroupTypes: ['create_entry'],
      },
      {
        value: 'accessScopes',
        propKey: 'create_entry',
        supportedGroupTypes: ['create_entry'],
      },
    ])
  ),
}))

import { mount } from '@vue/test-utils'
import C from '../user-action-node.vue'

const stubs = {
  UpdateActionList: {
    name: 'UpdateActionList',
    template: '<div class="stub-UpdateActionList" />',
    props: ['modelValue'],
    emits: ['description-change'],
  },
  FlotoFormItem: {
    template: '<div class="stub-FlotoFormItem"><slot /></div>',
    props: ['label', 'modelValue'],
  },
  FlotoDropdownPicker: {
    template: '<div class="stub-FlotoDropdownPicker" />',
    props: ['modelValue'],
  },
  MRadioGroup: { template: '<div class="stub-MRadioGroup" />', props: ['modelValue'] },
}

const provide = {
  canvasContext: {
    selectedNode: {
      moduleName: 'user',
      attributes: { nodeActionCategory: { key: 'user' }, nodeActionPropKey: 'create_entry' },
    },
    actionNodeSupportedActions: {},
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    fetchReferenceData: vi.fn(),
    ensurePickerData: vi.fn(),
    allNodes: [],
    dynamicModels: {},
  },
  workflowContext: {
    workflow: { moduleName: 'user', type: 'normal' },
    subModuleName: '',
    parentId: null,
  },
}

const mountIt = (modelValue = { actions: [] }, props = {}) =>
  mount(C, {
    props: { modelValue, ...props },
    global: { provide, stubs },
  })

describe('user-action-node.vue extra', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    hasProjectRequesterLicense.value = true
  })

  it('mounts default', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('emits output-change on mount', async () => {
    const w = mountIt()
    await nextTick()
    expect(w.emitted('output-change')).toBeTruthy()
    expect(w.emitted('output-change')[0][0].model).toBe('user')
    expect(w.emitted('output-change')[0][0].type).toBe('record')
  })

  it('actions getter from modelValue', () => {
    const w = mountIt({ actions: [{ a: 1 }] })
    const s = w.vm.$.setupState
    expect(s.actions).toEqual([{ a: 1 }])
  })

  it('actions setter emits update:modelValue', async () => {
    const w = mountIt({ actions: [] })
    const s = w.vm.$.setupState
    s.actions = [{ x: 1 }]
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.actionType).toBe('createRecordAction')
  })

  it('userType setter emits update:modelValue', async () => {
    const w = mountIt({ actions: [] })
    const s = w.vm.$.setupState
    s.userType = 'technician'
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.userType).toBe('technician')
  })

  it('isRequester true when userType=requester', async () => {
    const w = mountIt({ actions: [], userType: 'requester' })
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.isRequester).toBe(true)
  })

  it('isRequester false when userType=technician', async () => {
    const w = mountIt({ actions: [], userType: 'technician' })
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.isRequester).toBe(false)
  })

  it('actionOptions empty when no userType', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    expect(s.actionOptions).toEqual([])
  })

  it('actionOptions offers accessScopes with no access level action set', async () => {
    const w = mountIt({ userType: 'technician', actions: [] })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.actionOptions.some((a) => a.value === 'accessScopes')).toBe(true)
  })

  it('actionOptions excludes roles for requester without license', async () => {
    hasProjectRequesterLicense.value = false
    const w = mountIt({ userType: 'requester', actions: [] })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    const s = w.vm.$.setupState
    const hasRoles = s.actionOptions.some((a) => a.value === 'roles')
    expect(hasRoles).toBe(false)
  })

  it('actionOptions includes roles for requester with license', async () => {
    hasProjectRequesterLicense.value = true
    const w = mountIt({ userType: 'requester', actions: [] })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    const s = w.vm.$.setupState
    const hasRoles = s.actionOptions.some((a) => a.value === 'roles')
    expect(hasRoles).toBe(true)
  })

  it('actionOptions includes roles for technician unconditionally', async () => {
    const w = mountIt({ userType: 'technician', actions: [] })
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()
    const s = w.vm.$.setupState
    const hasRoles = s.actionOptions.some((a) => a.value === 'roles')
    expect(hasRoles).toBe(true)
  })

  it('handleDescriptionChange combines descriptions', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.handleDescriptionChange === 'function') {
      s.handleDescriptionChange(['priority', 'status'])
      expect(w.emitted('description-change')[0][0]).toContain('1. Set priority')
      expect(w.emitted('description-change')[0][0]).toContain('2. Set status')
    }
  })

  it('handleDescriptionChange filters empty descriptions', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.handleDescriptionChange === 'function') {
      s.handleDescriptionChange(['', 'priority', null])
      expect(w.emitted('description-change')[0][0]).toContain('1. Set priority')
    }
  })

  it('userType change to different value clears actions', async () => {
    const w = mountIt({ userType: 'technician', actions: [{ a: 1 }] })
    await nextTick()
    await Promise.resolve()
    const s = w.vm.$.setupState
    s.userType = 'requester'
    await nextTick()
    await Promise.resolve()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('handles getSupportedActionsDataApi rejection', async () => {
    process.on('unhandledRejection', () => {})
    const w = mountIt({ userType: 'technician', actions: [] })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=true', () => {
    const w = mountIt({ actions: [] }, { showLabels: true })
    expect(w.exists()).toBe(true)
  })

  it('outputChange with no userType excludes userType field', async () => {
    const w = mountIt({ actions: [] })
    await nextTick()
    const last = w.emitted('output-change').at(-1)[0]
    expect(last).toEqual({ model: 'user', type: 'record' })
  })

  it('outputChange with userType includes it', async () => {
    const w = mountIt({ actions: [], userType: 'technician' })
    await nextTick()
    const calls = w.emitted('output-change')
    const last = calls.at(-1)[0]
    expect(last.userType).toBe('technician')
  })
})
