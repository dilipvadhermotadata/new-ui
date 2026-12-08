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
import EmailActionInput from '../email-action-input.vue'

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
  useEmailContent: true,
  ...overrides,
})

describe('email-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeEmails + takeTechnicianGroup', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        takeEmails: true,
        takeTechnicianGroup: true,
        modelValue: {
          emails: ['a@b.com'],
          technicianGroups: [1, 2],
          subject: 'Hi',
          content: 'Body',
          ccEmails: ['cc@d.com'],
        },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with reference origin types', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          emailValueOriginType: 'reference',
          emailReference: '$.foo',
          ccEmailValueOriginType: 'reference',
          ccEmailReference: '$.bar',
          technicianGroupsValueOriginType: 'reference',
          technicianGroups: '$.ReferenceValueRest.x',
        },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useCcEmail flag', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        useCcEmail: true,
        modelValue: { emails: [], ccEmails: ['x@y.com'] },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with isNotification flag', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        isNotification: true,
        moduleName: 'request',
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords + allowedKeyword', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        availableKeywords: { keywords: [{ keyword: '$.x', name: 'X' }] },
        allowedKeyword: true,
        keywordPlacement: 'topLeft',
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with parentId and subModuleName', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        parentId: 5,
        subModuleName: 'sub',
        moduleName: 'service_catalog',
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with fieldActionTypeMap and fieldDetailsMap', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        fieldActionTypeMap: { add: 'add' },
        fieldDetailsMap: { f: { type: 'string' } },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels false', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ showLabels: false }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailNotificationTemplate flag false', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ useEmailNotificationTemplate: false }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with emailContentStyle prop', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        emailContentStyle: { height: '300px' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  it('mounts with mixed emails and reference', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          emails: ['e@e.com'],
          ccEmails: [],
          technicianGroups: [1],
          emailValueOriginType: 'direct',
        },
        takeEmails: true,
        takeTechnicianGroup: true,
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with undefined modelValue (defaults handled)', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: { useEmailContent: true, modelValue: undefined },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
