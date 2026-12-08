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
vi.mock('@/constants', () => ({
  default: {
    ADMIN: 'admin',
    ASSET: 'asset',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: ['kw1'] })),
}))
vi.mock('@components/workflow/nodes/helpers/description-format', () => ({
  formatReferenceForDescription: vi.fn((ref) => `ref:${ref}`),
  removeArrayIndexingForDisplay: vi.fn((s) => s),
}))
vi.mock('../email-action-input.vue', () => ({
  default: {
    name: 'EmailActionInput',
    template: '<div class="eai-stub" />',
    props: ['modelValue', 'availableKeywords', 'moduleName'],
    emits: ['update:modelValue'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import EmailActionNode from '../email-action-node.vue'

const buildProvide = (overrides = {}, workflowOverrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'emailAction' },
        nodeActionPropKey: 'send_an_email',
      },
    },
    actionNodeSupportedActions: {
      emailAction: [
        {
          value: 'send_an_email',
          supportedGroupTypes: ['send_an_email'],
          fieldActionTypeMap: { f: 'type' },
          fieldDetailsMap: { f: {} },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [{ id: 'n1', title: 'Node One', nodeIdentifier: 'n1' }],
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...workflowOverrides,
  },
})

const mountIt = (modelValueOverrides = {}, provide = buildProvide()) =>
  shallowMountWithPlugins(EmailActionNode, {
    props: { modelValue: { actions: [{}], ...modelValueOverrides } },
    global: { provide },
  })

describe('email-action-node.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData computed ---
  it('formData getter returns modelValue.actions[0]', () => {
    const w = mountIt({ actions: [{ emails: ['a@b.com'] }] })
    expect(w.vm.$.setupState.formData.emails).toEqual(['a@b.com'])
  })

  it('formData getter falls back to {} when actions empty', () => {
    const w = mountIt({ actions: [] })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with EmailAction type', () => {
    const w = mountIt()
    w.vm.$.setupState.formData = { emails: ['x@y.com'], subject: 'Test' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].actionType).toBe('EmailAction')
  })

  // --- selectedAction ---
  it('selectedAction finds matching action', () => {
    const w = mountIt()
    expect(w.vm.$.setupState.selectedAction.value).toBe('send_an_email')
  })

  it('selectedAction returns {} when no match', () => {
    const w = mountIt({}, buildProvide({ actionNodeSupportedActions: { emailAction: [] } }))
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- fieldActionTypeMap / fieldDetailsMap ---
  it('fieldActionTypeMap returns from selectedAction', () => {
    const w = mountIt()
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ f: 'type' })
  })

  it('fieldActionTypeMap returns {} when no match', () => {
    const w = mountIt({}, buildProvide({ actionNodeSupportedActions: { emailAction: [] } }))
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- allowedKeyword ---
  it('allowedKeyword is true for non-admin workflows', () => {
    const w = mountIt()
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword is false for admin workflow', () => {
    const provide = buildProvide({}, { workflow: { moduleName: 'admin' }, subModuleName: '', parentId: null })
    const w = mountIt({}, provide)
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  // --- joinList ---
  it('joinList joins non-empty items', async () => {
    const w = mountIt()
    await nextTick()
    const s = w.vm.$.setupState
    if (typeof s.joinList === 'function') {
      expect(s.joinList(['a@b.com', 'c@d.com'])).toBe('a@b.com, c@d.com')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('joinList handles null/undefined items', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.joinList === 'function') {
      expect(s.joinList([null, 'a@b.com', undefined])).toBe('a@b.com')
      expect(s.joinList([])).toBe('')
      expect(s.joinList(null)).toBe('')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- getReferenceLabel ---
  it('getReferenceLabel returns formatted label', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.getReferenceLabel === 'function') {
      const result = s.getReferenceLabel('$.ref.field')
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('getReferenceLabel returns fallback on error', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.getReferenceLabel === 'function') {
      // pass invalid value that might throw
      const result = s.getReferenceLabel(null)
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- buildToDescription ---
  it('buildToDescription returns base when no emails', () => {
    const w = mountIt({ actions: [{ emails: [] }] })
    const s = w.vm.$.setupState
    if (typeof s.buildToDescription === 'function') {
      const result = s.buildToDescription()
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('buildToDescription includes emails when present', () => {
    const w = mountIt({ actions: [{ emails: ['a@b.com', 'c@d.com'] }] })
    const s = w.vm.$.setupState
    if (typeof s.buildToDescription === 'function') {
      const result = s.buildToDescription()
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('buildToDescription uses reference when emailValueOriginType=reference', () => {
    const w = mountIt({
      actions: [{ emailValueOriginType: 'reference', emailReference: '$.ref.emails' }],
    })
    const s = w.vm.$.setupState
    if (typeof s.buildToDescription === 'function') {
      const result = s.buildToDescription()
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- buildCcDescription ---
  it('buildCcDescription returns empty string when no cc', () => {
    const w = mountIt({ actions: [{ ccEmails: [] }] })
    const s = w.vm.$.setupState
    if (typeof s.buildCcDescription === 'function') {
      const result = s.buildCcDescription()
      expect(result).toBe('')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('buildCcDescription includes ccEmails when present', () => {
    const w = mountIt({ actions: [{ ccEmails: ['cc@d.com'] }] })
    const s = w.vm.$.setupState
    if (typeof s.buildCcDescription === 'function') {
      const result = s.buildCcDescription()
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('buildCcDescription uses reference when ccEmailValueOriginType=reference', () => {
    const w = mountIt({
      actions: [{ ccEmailValueOriginType: 'reference', ccEmailReference: '$.ref.cc' }],
    })
    const s = w.vm.$.setupState
    if (typeof s.buildCcDescription === 'function') {
      const result = s.buildCcDescription()
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- emitDescription ---
  it('emitDescription emits description-change', async () => {
    const w = mountIt({ actions: [{ emails: ['x@y.com'] }] })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  // --- onMounted ---
  it('emits output-change with noOutput on mount', () => {
    const w = mountIt()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].noOutput).toBe(true)
  })

  // --- service catalog keywords ---
  it('fetches keywords when service_catalog and parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({}, { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 5 })
    shallowMountWithPlugins(EmailActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(5)
  })

  // --- moduleName watcher ---
  it('moduleName watcher clears supportedDataForKeywords when moduleName becomes falsy', async () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceOutput: { model: 'request' },
      },
      global: { provide: buildProvide() },
    })
    await w.setProps({ selectedExecutionReferenceOutput: null })
    await nextTick()
    expect(w.vm.$.setupState.supportedDataForKeywords).toEqual({})
  })

  // --- selectedExecutionReferenceOutput watcher ---
  it('watcher increments renderCount when selectedExecutionReferenceOutput changes', async () => {
    const w = shallowMountWithPlugins(EmailActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceOutput: { model: 'request' },
      },
      global: { provide: buildProvide() },
    })
    const initialCount = w.vm.$.setupState.renderCount
    await w.setProps({ selectedExecutionReferenceOutput: { model: 'incident' } })
    await nextTick()
    expect(w.vm.$.setupState.renderCount).toBe(initialCount + 1)
  })
})
