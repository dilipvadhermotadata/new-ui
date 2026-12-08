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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WatcherActionInput from '../watcher-action-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('watcher-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('onMounted calls ensurePickerData', () => {
    const ensurePickerData = vi.fn()
    shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: {} },
      global: {
        provide: {
          canvasContext: { selectedNode: {}, ensurePickerData, allNodes: [] },
        },
      },
    })
    expect(ensurePickerData).toHaveBeenCalledWith(['technician', 'technicianGroup'])
  })

  it('onMounted does not throw when canvasContext has no ensurePickerData', () => {
    expect(() =>
      shallowMountWithPlugins(WatcherActionInput, {
        props: { modelValue: {} },
        global: {
          provide: { canvasContext: { selectedNode: {} } },
        },
      })
    ).not.toThrow()
  })

  // technicians computed
  it('technicians getter returns modelValue.technicians', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicians: [1, 2, 3] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicians).toEqual([1, 2, 3])
  })

  it('technicians getter returns undefined when not set', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicians).toBeUndefined()
  })

  it('technicians setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.technicians = [5, 6]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].technicians).toEqual([5, 6])
  })

  // technicianGroups computed
  it('technicianGroups getter returns modelValue.technicianGroups', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicianGroups: [10, 20] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroups).toEqual([10, 20])
  })

  it('technicianGroups setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.technicianGroups = [7, 8]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].technicianGroups).toEqual([7, 8])
  })

  // techniciansValueOriginType branches
  it('techniciansValueOriginType=direct when not set', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('direct')
  })

  it('techniciansValueOriginType uses explicit value from modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { techniciansValueOriginType: 'reference' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('reference')
  })

  it('techniciansValueOriginType=reference when technicians is reference string', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicians: '$.ReferenceValueRest.{{node-1.x}}' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('reference')
  })

  it.each([
    ['technicians', 'techniciansValueOriginType'],
    ['technicianGroups', 'technicianGroupsValueOriginType'],
  ])('%s infers reference origin from an array-wrapped reference', (field, originKey) => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { [field]: ['$.ReferenceValueRest.{{node1.assigneeId.id}}'] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState[originKey]).toBe('reference')
  })

  it('stays direct for an array of plain ids', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicians: [1, 2], technicianGroups: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('direct')
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('setTechniciansValueOriginType emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.setTechniciansValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].techniciansValueOriginType).toBe('reference')
  })

  // technicianGroupsValueOriginType branches
  it('technicianGroupsValueOriginType=direct when not set', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType uses explicit value', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicianGroupsValueOriginType: 'reference' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType=reference when technicianGroups is reference string', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicianGroups: '$.ReferenceValueRest.{{node-1.group}}' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('setTechnicianGroupsValueOriginType emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].technicianGroupsValueOriginType).toBe('reference')
  })

  // techniciansValidation branches
  it('techniciansValidation required=true when technicianGroups is empty', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicians: [1], technicianGroups: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(true)
  })

  it('techniciansValidation required=false when technicianGroups has items', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicianGroups: [5, 6] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(false)
  })

  it('techniciansValidation required=false when technicianGroups is a non-empty string', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicianGroups: 'some-ref' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(false)
  })

  // technicianGroupsValidation branches
  it('technicianGroupsValidation required=true when technicians is empty', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicians: [], technicianGroups: [1] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  it('technicianGroupsValidation required=false when technicians has items', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicians: [1, 2] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  it('technicianGroupsValidation required=false when technicians is non-empty string', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue: { technicians: 'some-ref-value' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  it('mounts with fieldActionTypeMap and fieldDetailsMap props', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: {
        modelValue: {},
        fieldActionTypeMap: { x: 'set' },
        fieldDetailsMap: { x: {} },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})

// The array-wrapped cases live in the branches block above; these cover the rest of the rule.
describe('watcher-action-input.vue value origin of a saved reference', () => {
  const TOKEN = '$.ReferenceValueRest.{{node1.assigneeId.id}}'
  const FIELDS = ['technicians', 'technicianGroups']
  const originOf = (field, modelValue) =>
    shallowMountWithPlugins(WatcherActionInput, {
      props: { modelValue },
      global: { provide: buildProvide() },
    }).vm.$.setupState[`${field}ValueOriginType`]

  it.each(FIELDS)('%s: keeps a plain reference string as reference', (field) => {
    expect(originOf(field, { [field]: TOKEN })).toBe('reference')
  })

  it.each(FIELDS)('%s: keeps empty values and expressions direct', (field) => {
    expect(originOf(field, { [field]: [] })).toBe('direct')
    expect(originOf(field, {})).toBe('direct')
    expect(originOf(field, { [field]: '$.ExpressionValueRest.{{1 + 1}}' })).toBe('direct')
  })

  it('lets a saved origin type win over the value shape', () => {
    expect(
      originOf('technicians', { technicians: [TOKEN], techniciansValueOriginType: 'direct' })
    ).toBe('direct')
  })
})
