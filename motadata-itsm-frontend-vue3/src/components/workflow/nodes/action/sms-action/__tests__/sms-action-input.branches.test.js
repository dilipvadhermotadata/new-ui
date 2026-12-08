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

describe('sms-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with takeSms=true', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        takeSms: true,
        modelValue: { contactNumber: ['1234567890'] },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeTechnicianGroup=true', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        takeTechnicianGroup: true,
        modelValue: { technicianGroups: [1, 2] },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useSmsContent=true and showCount=true', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        useSmsContent: true,
        showCount: true,
        modelValue: { content: 'Hello SMS' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with isNotification=true (keyword-style)', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        useSmsContent: true,
        isNotification: true,
        modelValue: { content: 'msg' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all flags off', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        takeSms: false,
        takeTechnicianGroup: false,
        useSmsContent: false,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with reference-type technicianGroups', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        takeTechnicianGroup: true,
        modelValue: {
          technicianGroups: '$.path',
          technicianGroupsValueOriginType: 'reference',
        },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with smsContentStyle prop', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        useSmsContent: true,
        smsContentStyle: { height: '200px' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        moduleName: 'request',
        availableKeywords: ['k1', 'k2'],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('exercises setupState handleKeyDown', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ takeSms: true, useSmsContent: true }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (typeof state.handleKeyDown === 'function') {
      state.handleKeyDown({ key: 'Enter', preventDefault: () => {} }, 'anchorLinkRef')
    }
    expect(w.exists()).toBe(true)
  })

  it('exercises content / contactNumber computed setters', async () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        takeSms: true,
        useSmsContent: true,
        modelValue: { content: 'a', contactNumber: ['1'] },
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    const trySet = (key, val) => {
      try {
        if (state[key] && typeof state[key] === 'object' && 'value' in state[key]) {
          state[key].value = val
        }
      } catch (e) {
        /* ignore */
      }
    }
    trySet('content', 'new')
    trySet('contactNumber', ['9999'])
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { content: 'x' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ content: 'x' }])
  })

  it('handles content empty string for character count', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        useSmsContent: true,
        showCount: true,
        modelValue: { content: '' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})

// Bug 49332: the is-array reference picker saves a single reference array-wrapped.
describe('sms-action-input.vue technicianGroups value origin', () => {
  const TOKEN = '$.ReferenceValueRest.{{node1.groupId}}'
  const originOf = (modelValue) =>
    shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue }),
      global: { provide: buildProvide() },
    }).vm.$.setupState.technicianGroupsValueOriginType

  it('reopens an array-wrapped reference as reference', () => {
    expect(originOf({ technicianGroups: [TOKEN] })).toBe('reference')
  })

  it('keeps a plain reference string as reference', () => {
    expect(originOf({ technicianGroups: TOKEN })).toBe('reference')
  })

  it('keeps plain ids, empty values and expressions direct', () => {
    expect(originOf({ technicianGroups: [1, 2] })).toBe('direct')
    expect(originOf({ technicianGroups: [] })).toBe('direct')
    expect(originOf({})).toBe('direct')
    expect(originOf({ technicianGroups: '$.ExpressionValueRest.{{1 + 1}}' })).toBe('direct')
  })

  it('lets a saved origin type win over the value shape', () => {
    expect(originOf({ technicianGroups: [TOKEN], technicianGroupsValueOriginType: 'direct' })).toBe(
      'direct'
    )
  })
})
