import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => `tc_${k}`,
  }),
}))
vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: () => ({
    isPinned: () => false,
    togglePin: vi.fn(),
    pinnedCustomFieldKeys: ref([]),
  }),
}))
vi.mock('@/composables/useCustomizableLayout', () => ({
  useCustomizableLayout: (_m, sections) => ({
    order: ref(sections.map((s) => ({ key: s.key, label: s.label }))),
    setOrder: vi.fn(),
    orderIndex: (key) => sections.findIndex((s) => s.key === key),
  }),
}))

let mockFormFields = []
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ demoFields: () => mockFormFields }),
}))
let splitInput
vi.mock('@data/form', () => ({
  sidebarCustomFieldSplit: (fields) => {
    splitInput = fields
    return { pinnedKeys: [], unpinnedCount: fields.length }
  },
}))

const stubs = {
  MCollapse: { template: '<div><slot /></div>' },
  MCollapsePanel: {
    props: ['stableKey'],
    template:
      '<section class="panel" :data-key="stableKey"><slot name="header" /><slot /></section>',
  },
  MTooltip: { template: '<span><slot name="trigger" /><slot /></span>' },
  PanelLayoutFooter: { template: '<div />' },
  FieldValuePreviewProvider: { template: '<div><slot /></div>' },
  CustomFieldPinProvider: { template: '<div><slot /></div>' },
  AdditionalInfo: { template: '<div />' },
}

import PanelPropertiesBase from '../panel-properties-base.vue'

let capturedOpts
const useFields = (_props, opts) => {
  capturedOpts = opts
  return {
    pinnedFieldKeys: ref([]),
    unpinnedFieldKeysBySection: ref({ key: [], more: [], system: [] }),
    fieldLabel: (k) => k,
    fieldComponent: () => 'div',
    fieldProps: () => ({}),
  }
}

const mountBase = (props = {}) =>
  mount(PanelPropertiesBase, {
    props: {
      resource: { id: 3 },
      moduleName: 'demo',
      updateApi: vi.fn(),
      useFields,
      moduleTerm: 'demo',
      ...props,
    },
    global: { stubs },
  })

beforeEach(() => {
  mockFormFields = [
    { id: 1, paramName: 'a' },
    { id: 2, paramName: 'b' },
  ]
})

describe('PanelPropertiesBase', () => {
  it('titles the custom-field card with the module term', () => {
    expect(mountBase().text()).toContain('module_information:{"module":"tc_demo"}')
  })

  it('shows every custom field when no portal field list is given', () => {
    mountBase()
    expect(splitInput.map((f) => f.paramName)).toEqual(['a', 'b'])
  })

  it('narrows custom fields to the portal field list', () => {
    mountBase({ availableFields: ['b'] })
    expect(splitInput.map((f) => f.paramName)).toEqual(['b'])
  })

  it('hands the portal field lists to the field composable as refs', () => {
    mountBase({ availableFields: ['x'], disabledFields: ['y'] })
    expect(capturedOpts.availableFields.value).toEqual(['x'])
    expect(capturedOpts.disabledFields.value).toEqual(['y'])
  })

  it('relays both spellings of the model event from the composable', () => {
    const wrapper = mountBase()
    capturedOpts.emit('update:model-value', { a: 1 })
    capturedOpts.emit('update:modelValue', { b: 2 })
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ a: 1 }])
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ b: 2 }])
  })
})
