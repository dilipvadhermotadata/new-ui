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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'watcher-guid') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WatcherActionInput from '../watcher-action-input.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  ...overrides,
})

describe('watcher-action-input.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- technicians computed ---

  it('technicians getter reads from modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicians: [1, 2] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicians).toEqual([1, 2])
  })

  it('technicians getter returns undefined when not set', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicians).toBeUndefined()
  })

  it('technicians setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.technicians = [5, 6]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ technicians: [5, 6] })
  })

  // --- technicianGroups computed ---

  it('technicianGroups getter reads from modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicianGroups: [10, 11] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroups).toEqual([10, 11])
  })

  it('technicianGroups setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.technicianGroups = [3]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ technicianGroups: [3] })
  })

  // --- techniciansValueOriginType ---

  it('techniciansValueOriginType returns explicit value', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { techniciansValueOriginType: 'reference' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('reference')
  })

  it('techniciansValueOriginType detects reference from string', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicians: '$.ReferenceValueRest.tech' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('reference')
  })

  it('techniciansValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('direct')
  })

  // --- setTechniciansValueOriginType ---

  it('setTechniciansValueOriginType emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicians: [1] } }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.setTechniciansValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ techniciansValueOriginType: 'reference' })
  })

  // --- technicianGroupsValueOriginType ---

  it('technicianGroupsValueOriginType returns explicit value', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicianGroupsValueOriginType: 'reference' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType detects reference from string', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicianGroups: '$.ReferenceValueRest.group' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  // --- setTechnicianGroupsValueOriginType ---

  it('setTechnicianGroupsValueOriginType emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ technicianGroupsValueOriginType: 'reference' })
  })

  // --- techniciansValidation ---

  it('techniciansValidation required=true when no technicianGroups', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(true)
  })

  it('techniciansValidation required=false when technicianGroups has items (array)', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicianGroups: [1] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(false)
  })

  it('techniciansValidation required=false when technicianGroups is truthy non-array', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicianGroups: '$.ReferenceValueRest.group' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(false)
  })

  it('techniciansValidation required=true when technicianGroups is empty array', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicianGroups: [] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(true)
  })

  // --- technicianGroupsValidation ---

  it('technicianGroupsValidation required=true when no technicians', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  it('technicianGroupsValidation required=false when technicians has items (array)', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicians: [1, 2] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  it('technicianGroupsValidation required=false when technicians is truthy non-array', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicians: '$.ReferenceValueRest.tech' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  it('technicianGroupsValidation required=true when technicians is empty array', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: { technicians: [] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  // --- onMounted ---

  it('onMounted calls ensurePickerData with technician and technicianGroup', () => {
    const provide = buildProvide()
    shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps(),
      global: { provide },
    })
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith(['technician', 'technicianGroup'])
  })

  it('does not throw when ensurePickerData absent', () => {
    const provide = {
      canvasContext: { selectedNode: { moduleName: 'request', attributes: {} } },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    expect(() =>
      shallowMountWithPlugins(WatcherActionInput, {
        props: baseProps(),
        global: { provide },
      })
    ).not.toThrow()
  })

  // --- null modelValue ---

  it('handles null modelValue', () => {
    const w = shallowMountWithPlugins(WatcherActionInput, {
      props: baseProps({ modelValue: null }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicians).toBeUndefined()
    expect(w.vm.$.setupState.technicianGroups).toBeUndefined()
  })
})
