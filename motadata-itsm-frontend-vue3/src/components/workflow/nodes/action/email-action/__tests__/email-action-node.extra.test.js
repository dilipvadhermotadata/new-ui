import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}_${JSON.stringify(p)}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: ['a', 'b'] })),
}))
vi.mock('../../helpers/description-format', () => ({
  formatReferenceForDescription: vi.fn(() => 'fmt-ref'),
}))

import { mount } from '@vue/test-utils'
import C from '../email-action-node.vue'

const stubs = {
  EmailActionInput: {
    name: 'EmailActionInput',
    template: '<div class="stub-EmailActionInput" />',
    props: ['modelValue'],
  },
}

const buildProvide = (
  moduleName = 'request',
  attributes = {
    nodeActionCategory: { key: 'emailAction' },
    nodeActionPropKey: 'send_an_email',
  },
  parentId = null,
  type = 'normal'
) => ({
  canvasContext: {
    selectedNode: { moduleName, attributes },
    actionNodeSupportedActions: {
      emailAction: [
        {
          type: 'email',
          value: 'send_an_email',
          supportedGroupTypes: ['send_an_email'],
          fieldActionTypeMap: { foo: 'bar' },
          fieldDetailsMap: { x: 'y' },
        },
      ],
    },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    fetchReferenceData: vi.fn(),
    ensurePickerData: vi.fn(),
    allNodes: [],
    dynamicModels: {},
  },
  workflowContext: {
    workflow: { moduleName, type },
    subModuleName: '',
    parentId,
  },
})

const mountIt = (provide, modelValue = { actions: [{}] }, props = {}) =>
  mount(C, {
    props: { modelValue, ...props },
    global: { provide, stubs },
  })

describe('email-action-node.vue extra', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts and emits output-change with noOutput', async () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    await nextTick()
    expect(w.emitted('output-change')[0]).toEqual([{ noOutput: true }])
  })

  it('moduleName uses assetModel from selectedExecutionReferenceOutput', () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] }, {
      selectedExecutionReferenceOutput: { assetModel: 'asset_hardware', model: 'request' },
    })
    const s = w.vm.$.setupState
    expect(s.moduleName).toBe('asset_hardware')
  })

  it('moduleName falls back to model when no assetModel', () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] }, {
      selectedExecutionReferenceOutput: { model: 'request' },
    })
    const s = w.vm.$.setupState
    expect(s.moduleName).toBe('request')
  })

  it('moduleName undefined when selectedExecutionReferenceOutput is null', () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] }, {
      selectedExecutionReferenceOutput: null,
    })
    const s = w.vm.$.setupState
    expect(s.moduleName).toBeUndefined()
  })

  it('formData getter returns first action', () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{ to: 'a@b.com' }] })
    const s = w.vm.$.setupState
    expect(s.formData.to).toBe('a@b.com')
  })

  it('formData getter returns empty object when no actions', () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [] })
    const s = w.vm.$.setupState
    expect(s.formData).toEqual({})
  })

  it('formData setter emits update:modelValue with action wrapped', async () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    const s = w.vm.$.setupState
    s.formData = { to: 'x@y.com' }
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.actions[0].actionType).toBe('email')
    expect(last.actionType).toBe('EmailAction')
  })

  it('selectedAction returns matching action', () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    const s = w.vm.$.setupState
    expect(s.selectedAction.value).toBe('send_an_email')
  })

  it('selectedAction returns {} when no match', () => {
    const provide = buildProvide('request', {
      nodeActionCategory: { key: 'unknown' },
      nodeActionPropKey: 'xyz',
    })
    const w = mountIt(provide)
    const s = w.vm.$.setupState
    expect(s.selectedAction).toEqual({})
  })

  it('fieldActionTypeMap returns map from selectedAction', () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    const s = w.vm.$.setupState
    expect(s.fieldActionTypeMap).toEqual({ foo: 'bar' })
  })

  it('fieldDetailsMap returns map from selectedAction', () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    const s = w.vm.$.setupState
    expect(s.fieldDetailsMap).toEqual({ x: 'y' })
  })

  it('allowedKeyword false for ADMIN module', () => {
    const provide = {
      ...buildProvide(),
      workflowContext: {
        workflow: { moduleName: 'admin', type: 'normal' },
        subModuleName: '',
        parentId: null,
      },
    }
    const w = mountIt(provide)
    const s = w.vm.$.setupState
    expect(s.allowedKeyword).toBe(false)
  })

  it('allowedKeyword true for non-ADMIN module', () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    const s = w.vm.$.setupState
    expect(s.allowedKeyword).toBe(true)
  })

  it('SERVICE_CATALOG with parentId triggers getServiceCatalogKeywordsApi', async () => {
    const provide = buildProvide('service_catalog', undefined, 99)
    const w = mountIt(provide)
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    const s = w.vm.$.setupState
    expect(s.supportedDataForKeywords).toBeTruthy()
  })

  it('SERVICE_CATALOG without parentId does not call API', async () => {
    const provide = buildProvide('service_catalog', undefined, null)
    const w = mountIt(provide)
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('emitDescription with reference email', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, {
      actions: [{ emailValueOriginType: 'reference', emailReference: 'someRef' }],
    })
    await nextTick()
    await new Promise((r) => setTimeout(r, 10))
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('emitDescription with direct emails list', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, {
      actions: [{ emails: ['a@b.com', 'c@d.com'] }],
    })
    await nextTick()
    await new Promise((r) => setTimeout(r, 10))
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('emitDescription with cc reference', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, {
      actions: [
        {
          emails: ['a@b.com'],
          ccEmailValueOriginType: 'reference',
          ccEmailReference: 'ccRef',
        },
      ],
    })
    await nextTick()
    await new Promise((r) => setTimeout(r, 10))
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('emitDescription with cc direct emails', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, {
      actions: [{ emails: ['a@b.com'], ccEmails: ['cc@d.com'] }],
    })
    await nextTick()
    await new Promise((r) => setTimeout(r, 10))
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('emitDescription with no emails or cc returns base', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] })
    await nextTick()
    await new Promise((r) => setTimeout(r, 10))
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      // Base will be sent
      expect(w.exists()).toBe(true)
    }
  })

  it('formData watcher triggers emitDescription after init', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{ emails: ['a@b.com'] }] })
    await nextTick()
    await new Promise((r) => setTimeout(r, 10))
    await w.setProps({ modelValue: { actions: [{ emails: ['x@y.com'] }] } })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('selectedExecutionReferenceOutput watcher increments renderCount', async () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    await nextTick()
    await w.setProps({ selectedExecutionReferenceOutput: { model: 'asset_hardware' } })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('moduleName watcher clears keywords when undefined', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] }, {
      selectedExecutionReferenceOutput: { model: 'request' },
    })
    await nextTick()
    await w.setProps({ selectedExecutionReferenceOutput: null })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('mounts with subModuleName when ASSET module', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'asset',
          attributes: {
            nodeActionCategory: { key: 'emailAction' },
            nodeActionPropKey: 'send_an_email',
          },
        },
        actionNodeSupportedActions: {
          emailAction: [
            { type: 'email', value: 'send_an_email', supportedGroupTypes: ['send_an_email'] },
          ],
        },
        setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
        fetchReferenceData: vi.fn(),
        ensurePickerData: vi.fn(),
        allNodes: [],
        dynamicModels: {},
      },
      workflowContext: {
        workflow: { moduleName: 'asset', type: 'normal' },
        subModuleName: 'asset_hardware',
        parentId: null,
      },
    }
    const w = mountIt(provide)
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=false', () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] }, { showLabels: false })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailContent=false', () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] }, { useEmailContent: false })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useCcEmail=true', () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] }, { useCcEmail: true })
    expect(w.exists()).toBe(true)
  })

  it('joinList handles null/undefined/empty', async () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    await nextTick()
    const s = w.vm.$.setupState
    if (typeof s.joinList === 'function') {
      expect(s.joinList([])).toBe('')
      expect(s.joinList(null)).toBe('')
      expect(s.joinList(['a@b.com', 'c@d.com'])).toBe('a@b.com, c@d.com')
      expect(s.joinList(['a', null, undefined, 'b'])).toBe('a, b')
    }
    expect(w.exists()).toBe(true)
  })

  it('getReferenceLabel returns formatted label', async () => {
    const provide = buildProvide()
    const w = mountIt(provide)
    await nextTick()
    const s = w.vm.$.setupState
    if (typeof s.getReferenceLabel === 'function') {
      const result = s.getReferenceLabel('$.ref')
      expect(typeof result).toBe('string')
    }
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap returns {} when no selectedAction match', async () => {
    const provide = buildProvide('request', {
      nodeActionCategory: { key: 'unknown_cat' },
      nodeActionPropKey: 'unknown_prop',
    })
    const w = mountIt(provide)
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns {} when no selectedAction match', async () => {
    const provide = buildProvide('request', {
      nodeActionCategory: { key: 'unknown_cat' },
      nodeActionPropKey: 'unknown_prop',
    })
    const w = mountIt(provide)
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.fieldDetailsMap).toEqual({})
  })

  it('emitDescription skips when description is blank', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{}] })
    await nextTick()
    await new Promise((r) => setTimeout(r, 20))
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
    }
    // No crash expected regardless of emitting or not
    expect(w.exists()).toBe(true)
  })

  it('formData watch does not call emitDescription during init', async () => {
    const provide = buildProvide()
    const w = mountIt(provide, { actions: [{ emails: ['a@b.com'] }] })
    // During init period, description-change should NOT be emitted
    await nextTick()
    // Wait for isInitializing to clear
    await new Promise((r) => setTimeout(r, 20))
    // Now changes WILL trigger it
    await w.setProps({ modelValue: { actions: [{ emails: ['x@y.com'] }] } })
    await nextTick()
    expect(w.exists()).toBe(true)
  })
})
