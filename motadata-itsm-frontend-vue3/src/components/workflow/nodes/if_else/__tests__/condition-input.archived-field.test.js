// Improvement 50439: a workflow condition on a deleted custom field keeps its row.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
// Renders archived_field_label the way the backend locale entry does.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (k === 'archived_field_label' ? `${params.name} (Archived)` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('@utils/value', () => ({ convertValueForDescription: vi.fn((type, v) => v) }))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'id-1') }))
vi.mock('@components/qualification/resolve-field-name', () => ({
  resolveFieldName: vi.fn(() => Promise.resolve()),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import { resolveFieldName } from '@components/qualification/resolve-field-name'
import ConditionInput from '../condition-input.vue'

const liveOption = {
  value: 'status',
  label: 'Status',
  inputType: 'text',
  valueType: 'string',
  operators: [{ key: 'equal' }],
}
const archivedCondition = {
  qualification: '9001',
  operandType: 'customField',
  operator: 'equal',
  value: 'A',
  valueType: 'string',
}

const mountIt = ({ props = {}, attrs = { 'module-name': 'request' }, slots } = {}) =>
  shallowMountWithPlugins(ConditionInput, {
    props: {
      modelValue: archivedCondition,
      qualificationOptions: [liveOption],
      useDescription: false,
      showLabels: false,
      conditionSize: 3,
      operatorSize: 3,
      valueSize: 6,
      ...props,
    },
    attrs,
    slots,
    global: { provide: { canvasContext: { selectedNode: {}, allNodes: [] } } },
  })

const stateOf = (wrapper) => wrapper.vm.$.setupState

describe('condition-input.vue archived custom field', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps the saved qualification, operator, value and valueType', async () => {
    const wrapper = mountIt()
    await flushPromises()
    expect(stateOf(wrapper).internalFormData).toMatchObject(archivedCondition)
  })

  it('marks the row as archived', () => {
    expect(mountIt().find('.wf-cond-box').classes()).toContain('has-archived-field')
  })

  it('leaves a live field unmarked', () => {
    const wrapper = mountIt({
      props: { modelValue: { ...archivedCondition, qualification: 'status' } },
    })
    expect(wrapper.find('.wf-cond-box').classes()).not.toContain('has-archived-field')
    expect(stateOf(wrapper).qualificationRules).toBe('required')
    expect(stateOf(wrapper).qualificationPlaceholder).toBeUndefined()
  })

  it('blocks saving, except on a disabled row', () => {
    expect(stateOf(mountIt()).qualificationRules).toBe('required|archived_field')
    expect(stateOf(mountIt({ props: { disabled: true } })).qualificationRules).toBe('required')
  })

  it('shows the resolved name, searching the catalog item form too', async () => {
    resolveFieldName.mockResolvedValueOnce('SR - Laptop')
    const wrapper = mountIt({
      props: { catalogItemId: 3 },
      attrs: { 'module-name': 'service_catalog' },
    })
    await flushPromises()
    expect(resolveFieldName).toHaveBeenCalledWith('service_catalog', '9001', 3)
    expect(stateOf(wrapper).qualificationPlaceholder).toBe('SR - Laptop (Archived)')
  })

  it('falls back to the field id when no name is found', async () => {
    const wrapper = mountIt()
    await flushPromises()
    expect(stateOf(wrapper).qualificationPlaceholder).toBe('custom_field 9001 (Archived)')
  })

  it('skips the lookup without a module name', async () => {
    mountIt({ attrs: {} })
    await flushPromises()
    expect(resolveFieldName).not.toHaveBeenCalled()
  })

  // Wait Until stores a node reference, so the flagged option says what to look up.
  it('looks up a flagged option by its own field id, module and catalog item', async () => {
    const reference = '$.ReferenceValueRest.{{n1.request.9001}}'
    resolveFieldName.mockResolvedValueOnce('Cost centre')
    const wrapper = mountIt({
      props: {
        modelValue: { ...archivedCondition, qualification: reference, operandType: undefined },
        qualificationOptions: [
          {
            value: reference,
            isArchivedField: true,
            fieldId: '9001',
            lookupModule: 'service_catalog',
            catalogItemId: 7,
          },
        ],
      },
    })
    await flushPromises()
    expect(resolveFieldName).toHaveBeenCalledWith('service_catalog', '9001', 7)
    expect(stateOf(wrapper).qualificationPlaceholder).toBe('Cost centre (Archived)')
    expect(stateOf(wrapper).selectedQualification).toEqual({})
  })

  it('hands the archived label to a custom qualification picker', () => {
    const wrapper = mountIt({
      slots: {
        'qualification-picker': `<template #qualification-picker="{ archivedLabel }">
          <span class="slot-picker">{{ archivedLabel }}</span>
        </template>`,
      },
    })
    expect(wrapper.find('.slot-picker').text()).toBe('custom_field 9001 (Archived)')
  })

  it('resets a field that was offered and then leaves the options', async () => {
    const field = { ...liveOption, value: '9001' }
    const wrapper = mountIt({ props: { qualificationOptions: [liveOption, field] } })
    await wrapper.setProps({ qualificationOptions: [liveOption] })
    await flushPromises()
    expect(stateOf(wrapper).internalFormData.qualification).toBeUndefined()
    expect(stateOf(wrapper).isArchivedField).toBe(false)
  })

  it('still clears a missing standard field', () => {
    const wrapper = mountIt({
      props: {
        modelValue: { qualification: 'gone', operandType: 'property', operator: 'equal' },
      },
    })
    expect(stateOf(wrapper).internalFormData.qualification).toBeUndefined()
  })
})
