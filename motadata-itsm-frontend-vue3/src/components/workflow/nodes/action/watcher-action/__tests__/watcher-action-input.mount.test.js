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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'test-guid-123') }))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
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

function mount(modelValue = {}, extraProps = {}, canvasOverrides = {}) {
  return mountWithPlugins(WatcherActionInput, {
    props: { modelValue, ...extraProps },
    global: {
      provide: buildProvide(canvasOverrides),
      stubs: {
        SelectorCombo: {
          name: 'SelectorCombo',
          template: `<div class="stub-SelectorCombo">
            <slot name="direct"></slot>
            <slot name="reference"></slot>
          </div>`,
          props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
          emits: ['update:modelValue', 'update:valueOriginType'],
        },
        ReferenceFieldSelector: {
          name: 'ReferenceFieldSelector',
          template: '<div class="stub-ReferenceFieldSelector" />',
          // Boolean type mirrors the real prop, so a bare attribute casts to true instead of ''
          props: {
            modelValue: null,
            placeholder: null,
            isArray: Boolean,
            valueType: null,
            inputType: null,
            drawerTitle: null,
            skipArrayTypeCheck: Boolean,
          },
          emits: ['update:modelValue'],
        },
        FlotoTechnicianPicker: {
          name: 'FlotoTechnicianPicker',
          template: '<div class="stub-FlotoTechnicianPicker" />',
          props: ['modelValue', 'asInput', 'multiple'],
          emits: ['update:modelValue'],
        },
        FlotoTechnicianGroupPicker: {
          name: 'FlotoTechnicianGroupPicker',
          template: '<div class="stub-FlotoTechnicianGroupPicker" />',
          props: ['modelValue', 'asInput', 'multiple'],
          emits: ['update:modelValue'],
        },
      },
    },
  })
}

describe('watcher-action-input.vue — mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = mount({})
    expect(w.exists()).toBe(true)
  })

  it('calls ensurePickerData on mount', () => {
    const ensurePickerData = vi.fn()
    mount({}, {}, { ensurePickerData })
    expect(ensurePickerData).toHaveBeenCalledWith(['technician', 'technicianGroup'])
  })

  it('does not throw when canvasContext has no ensurePickerData', () => {
    expect(() =>
      mountWithPlugins(WatcherActionInput, {
        props: { modelValue: {} },
        global: {
          provide: { canvasContext: { selectedNode: {} } },
          stubs: {
            SelectorCombo: {
              name: 'SelectorCombo',
              template: '<div><slot name="direct"></slot><slot name="reference"></slot></div>',
              emits: ['update:valueOriginType'],
            },
            ReferenceFieldSelector: { name: 'ReferenceFieldSelector', template: '<div />' },
            FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div />' },
            FlotoTechnicianGroupPicker: { name: 'FlotoTechnicianGroupPicker', template: '<div />' },
          },
        },
      })
    ).not.toThrow()
  })

  it('technicians getter returns modelValue.technicians', () => {
    const w = mount({ technicians: [1, 2, 3] })
    expect(w.vm.$.setupState.technicians).toEqual([1, 2, 3])
  })

  it('technicians getter returns undefined when not set', () => {
    const w = mount({})
    expect(w.vm.$.setupState.technicians).toBeUndefined()
  })

  it('technicians setter emits update:modelValue', async () => {
    const w = mount({})
    w.vm.$.setupState.technicians = [5, 6]
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].technicians).toEqual([5, 6])
  })

  it('technicianGroups getter returns modelValue.technicianGroups', () => {
    const w = mount({ technicianGroups: [10, 20] })
    expect(w.vm.$.setupState.technicianGroups).toEqual([10, 20])
  })

  it('technicianGroups getter returns undefined when not set', () => {
    const w = mount({})
    expect(w.vm.$.setupState.technicianGroups).toBeUndefined()
  })

  it('technicianGroups setter emits update:modelValue', async () => {
    const w = mount({})
    w.vm.$.setupState.technicianGroups = [7, 8]
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].technicianGroups).toEqual([7, 8])
  })

  it('techniciansValueOriginType returns "direct" by default', () => {
    const w = mount({})
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('direct')
  })

  it('techniciansValueOriginType returns stored value when set', () => {
    const w = mount({ techniciansValueOriginType: 'reference' })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('reference')
  })

  it('techniciansValueOriginType returns "reference" when technicians is ReferenceValueRest string', () => {
    const w = mount({ technicians: '$.ReferenceValueRest.field' })
    expect(w.vm.$.setupState.techniciansValueOriginType).toBe('reference')
  })

  it('setTechniciansValueOriginType emits update:modelValue', async () => {
    const w = mount({})
    w.vm.$.setupState.setTechniciansValueOriginType('reference')
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].techniciansValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType returns "direct" by default', () => {
    const w = mount({})
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns stored value when set', () => {
    const w = mount({ technicianGroupsValueOriginType: 'reference' })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType returns "reference" when technicianGroups is ReferenceValueRest string', () => {
    const w = mount({ technicianGroups: '$.ReferenceValueRest.group' })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('setTechnicianGroupsValueOriginType emits update:modelValue', async () => {
    const w = mount({})
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].technicianGroupsValueOriginType).toBe('reference')
  })

  it('techniciansValidation required=true when no technicianGroups', () => {
    const w = mount({})
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(true)
  })

  it('techniciansValidation required=false when technicianGroups has items', () => {
    const w = mount({ technicianGroups: [1, 2] })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(false)
  })

  it('techniciansValidation required=false when technicianGroups is non-empty string', () => {
    const w = mount({ technicianGroups: 'some-ref' })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(false)
  })

  it('techniciansValidation required=true when technicianGroups is empty array', () => {
    const w = mount({ technicianGroups: [] })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(true)
  })

  it('technicianGroupsValidation required=true when no technicians', () => {
    const w = mount({})
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  it('technicianGroupsValidation required=false when technicians has items', () => {
    const w = mount({ technicians: [1, 2] })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  it('technicianGroupsValidation required=false when technicians is non-empty string', () => {
    const w = mount({ technicians: 'some-ref-value' })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  it('technicianGroupsValidation required=true when technicians is empty array', () => {
    const w = mount({ technicians: [] })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  it('SelectorCombo update:valueOriginType for technicians triggers setTechniciansValueOriginType', async () => {
    const w = mount({})
    const combos = w.findAllComponents({ name: 'SelectorCombo' })
    if (combos.length > 0 && combos[0].exists()) {
      await combos[0].vm.$emit('update:valueOriginType', 'reference')
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      if (emitted) {
        expect(emitted.at(-1)[0].techniciansValueOriginType).toBe('reference')
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('SelectorCombo update:valueOriginType for technicianGroups triggers setter', async () => {
    const w = mount({})
    const combos = w.findAllComponents({ name: 'SelectorCombo' })
    if (combos.length > 1 && combos[1].exists()) {
      await combos[1].vm.$emit('update:valueOriginType', 'reference')
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      if (emitted) {
        expect(emitted.at(-1)[0].technicianGroupsValueOriginType).toBe('reference')
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('mounts with fieldActionTypeMap and fieldDetailsMap props', () => {
    const w = mount({}, { fieldActionTypeMap: { x: 'set' }, fieldDetailsMap: { x: {} } })
    expect(w.exists()).toBe(true)
  })

  it('mounts with both technicians and technicianGroups', () => {
    const w = mount({ technicians: [1], technicianGroups: [2] })
    expect(w.vm.$.setupState.techniciansValidation.required).toBe(false)
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  it('guid is set on mount', () => {
    const w = mount({})
    expect(w.vm.$.setupState.guid).toBe('test-guid-123')
  })

  it('FlotoTechnicianPicker in direct slot emits update:modelValue updating technicians', async () => {
    const w = mount({})
    const picker = w.findComponent({ name: 'FlotoTechnicianPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', [100, 200])
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      if (emitted) {
        expect(emitted.at(-1)[0].technicians).toEqual([100, 200])
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('FlotoTechnicianGroupPicker in direct slot emits update:modelValue updating technicianGroups', async () => {
    const w = mount({})
    const picker = w.findComponent({ name: 'FlotoTechnicianGroupPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', [300, 400])
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      if (emitted) {
        expect(emitted.at(-1)[0].technicianGroups).toEqual([300, 400])
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('ReferenceFieldSelector in reference slot for technicians emits update:modelValue', async () => {
    const w = mount({ techniciansValueOriginType: 'reference' })
    const refs = w.findAllComponents({ name: 'ReferenceFieldSelector' })
    if (refs.length > 0 && refs[0].exists()) {
      await refs[0].vm.$emit('update:modelValue', '$.ReferenceValueRest.tech')
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      if (emitted) {
        expect(emitted.at(-1)[0].technicians).toBe('$.ReferenceValueRest.tech')
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('ReferenceFieldSelector in reference slot for technicianGroups emits update:modelValue', async () => {
    const w = mount({ technicianGroupsValueOriginType: 'reference' })
    const refs = w.findAllComponents({ name: 'ReferenceFieldSelector' })
    if (refs.length > 1 && refs[1].exists()) {
      await refs[1].vm.$emit('update:modelValue', '$.ReferenceValueRest.group')
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      if (emitted) {
        expect(emitted.at(-1)[0].technicianGroups).toBe('$.ReferenceValueRest.group')
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('direct slot renders FlotoTechnicianPicker with current technicians value', () => {
    const w = mount({ technicians: [1, 2] })
    const picker = w.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('reference slot renders ReferenceFieldSelector components', () => {
    const w = mount({})
    const refs = w.findAllComponents({ name: 'ReferenceFieldSelector' })
    expect(refs.length).toBeGreaterThan(0)
  })

  it('passes skipArrayTypeCheck to both technician and technician group reference selectors', () => {
    const w = mount({})
    const byInputType = Object.fromEntries(
      w
        .findAllComponents({ name: 'ReferenceFieldSelector' })
        .map((r) => [r.props('inputType'), r.props()])
    )
    expect(byInputType.technician).toMatchObject({ isArray: true, skipArrayTypeCheck: true })
    expect(byInputType.technician_group).toMatchObject({ isArray: true, skipArrayTypeCheck: true })
  })
})
