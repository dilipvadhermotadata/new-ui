import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WatcherActionInput from '../watcher-action-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'someAction' },
        nodeActionPropKey: 'some_key',
      },
    },
    actionNodeSupportedActions: {},
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
  },
})

function mount(modelValue = {}, extraProps = {}) {
  return shallowMountWithPlugins(WatcherActionInput, {
    props: { modelValue, ...extraProps },
    global: { provide: buildProvide() },
  })
}

describe('watcher-action-input.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    expect(mount().exists()).toBe(true)
  })

  it('mounts with technicians and technicianGroups', () => {
    const w = mount({
      technicians: [1, 2],
      technicianGroups: [3],
      techniciansValueOriginType: 'direct',
      technicianGroupsValueOriginType: 'direct',
    })
    expect(w.exists()).toBe(true)
  })

  it('techniciansValueOriginType returns direct when not set', () => {
    const w = mount({})
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('direct')
  })

  it('techniciansValueOriginType returns reference when technicians includes ReferenceValueRest', () => {
    const w = mount({ technicians: '$.ReferenceValueRest.users' })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('reference')
  })

  it('techniciansValueOriginType returns explicit value when set', () => {
    const w = mount({ techniciansValueOriginType: 'reference' })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('reference')
  })

  it('setTechniciansValueOriginType emits update:modelValue with type', () => {
    const w = mount({ technicians: [1] })
    w.vm.$.setupState.setTechniciansValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].techniciansValueOriginType).toBe('reference')
  })

  it('setTechniciansValueOriginType emits with direct type', () => {
    const w = mount({ technicians: [1] })
    w.vm.$.setupState.setTechniciansValueOriginType('direct')
    expect(w.emitted('update:modelValue').at(-1)[0].techniciansValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns direct when not set', () => {
    const w = mount({})
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns reference when groups includes ReferenceValueRest', () => {
    const w = mount({ technicianGroups: '$.ReferenceValueRest.groups' })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType returns explicit value', () => {
    const w = mount({ technicianGroupsValueOriginType: 'reference' })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('setTechnicianGroupsValueOriginType emits update:modelValue', () => {
    const w = mount({ technicianGroups: [] })
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].technicianGroupsValueOriginType).toBe('reference')
  })

  it('techniciansValidation requires technicians when no groups', () => {
    const w = mount({ technicians: [], technicianGroups: [] })
    const validation = w.vm.$.setupState.techniciansValidation
    expect(validation.required).toBe(true)
  })

  it('techniciansValidation not required when groups have values', () => {
    const w = mount({ technicianGroups: [1, 2] })
    const validation = w.vm.$.setupState.techniciansValidation
    expect(validation.required).toBe(false)
  })

  it('techniciansValidation not required when groups is truthy string', () => {
    const w = mount({ technicianGroups: 'some-ref' })
    const validation = w.vm.$.setupState.techniciansValidation
    expect(validation.required).toBe(false)
  })

  it('technicianGroupsValidation requires groups when no technicians', () => {
    const w = mount({ technicians: [], technicianGroups: [] })
    const validation = w.vm.$.setupState.technicianGroupsValidation
    expect(validation.required).toBe(true)
  })

  it('technicianGroupsValidation not required when technicians have values', () => {
    const w = mount({ technicians: [1, 2] })
    const validation = w.vm.$.setupState.technicianGroupsValidation
    expect(validation.required).toBe(false)
  })

  it('technicianGroupsValidation not required when technicians is truthy string', () => {
    const w = mount({ technicians: 'some-ref' })
    const validation = w.vm.$.setupState.technicianGroupsValidation
    expect(validation.required).toBe(false)
  })

  it('mounts with all optional props', () => {
    const w = mount({}, {
      showLabels: true,
      availableKeywords: [{ keyword: '$.req' }],
      moduleName: 'request',
      subModuleName: 'sub',
      keywordPlacement: 'bottom',
    })
    expect(w.exists()).toBe(true)
  })
})
