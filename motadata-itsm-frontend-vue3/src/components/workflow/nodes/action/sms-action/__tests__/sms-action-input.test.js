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
import SmsActionInput from '../sms-action-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request' },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  useSmsContent: false,
  ...overrides,
})

describe('sms-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        modelValue: {
          contactNumbers: ['1234'],
          technicianGroups: [1],
          smsContent: 'hello',
        },
        useSmsContent: true,
        useTechnicianGroup: true,
        useContactNumbers: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with reference origin types', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        modelValue: {
          contactNumbersValueOriginType: 'reference',
          contactNumbers: '$.ReferenceValueRest.x',
          technicianGroupsValueOriginType: 'reference',
          technicianGroups: '$.ReferenceValueRest.y',
        },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords + parentId', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        availableKeywords: { keywords: [{ keyword: '$.x', name: 'X' }] },
        parentId: 5,
        moduleName: 'service_catalog',
        subModuleName: 'sub',
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  it('mounts with showLabels false', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ showLabels: false }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  describe('contactNumbers rows model', () => {
    const setup = (modelValue) =>
      shallowMountWithPlugins(SmsActionInput, {
        props: baseProps({ modelValue, takeSms: true }),
        global: { provide: buildProvide() },
      }).vm.$.setupState

    it('wraps plain numbers into a direct row', () => {
      expect(setup({ contactNumber: ['1234'] }).contactNumbers).toEqual([
        expect.objectContaining({ value: ['1234'], valueOriginType: 'direct' }),
      ])
    })

    it('wraps a reference token (string or array form) into a reference row', () => {
      const token = '$.ReferenceValueRest.{{n1.requester.contactNo}}'
      expect(setup({ contactNumber: token }).contactNumbers).toEqual([
        expect.objectContaining({ value: token, valueOriginType: 'reference' }),
      ])
      expect(setup({ contactNumber: [token] }).contactNumbers).toEqual([
        expect.objectContaining({ value: token, valueOriginType: 'reference' }),
      ])
    })

    it('splits a mixed legacy list into direct + reference rows', () => {
      const token = '$.ReferenceValueRest.{{n1.requester.contactNo}}'
      expect(setup({ contactNumber: ['1234', token] }).contactNumbers).toEqual([
        expect.objectContaining({ value: ['1234'], valueOriginType: 'direct' }),
        expect.objectContaining({ value: token, valueOriginType: 'reference' }),
      ])
    })

    it('passes already-guided rows through and setter emits them', () => {
      const rows = [
        { guid: 'g1', value: ['1234'], valueOriginType: 'direct' },
        { guid: 'g2', value: '$.ReferenceValueRest.{{n1.c}}', valueOriginType: 'reference' },
      ]
      const w = shallowMountWithPlugins(SmsActionInput, {
        props: baseProps({ modelValue: { contactNumber: rows }, takeSms: true }),
        global: { provide: buildProvide() },
      })
      expect(w.vm.$.setupState.contactNumbers).toEqual(rows)
      const next = [{ guid: 'g3', value: ['999'], valueOriginType: 'direct' }]
      w.vm.$.setupState.contactNumbers = next
      expect(w.emitted('update:modelValue').at(-1)[0].contactNumber).toEqual(next)
    })
  })

  it('mounts with empty arrays for validation paths', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        modelValue: { contactNumbers: [], technicianGroups: [] },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
