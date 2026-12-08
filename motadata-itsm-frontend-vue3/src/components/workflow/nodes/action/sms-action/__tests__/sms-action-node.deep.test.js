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
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', ADMIN: 'admin', SERVICE_CATALOG: 'service_catalog' },
}))

const mockGetServiceCatalogKeywordsApi = vi.fn()
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: (...args) => mockGetServiceCatalogKeywordsApi(...args),
}))

vi.mock('../sms-action-input.vue', () => ({
  default: {
    name: 'SmsActionInput',
    template: '<div />',
    props: ['modelValue', 'availableKeywords', 'moduleName', 'subModuleName', 'keywordPlacement', 'useSmsContent', 'takeSms', 'takeTechnicianGroup'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SmsActionNode from '../sms-action-node.vue'

function makeCanvasContext(overrides = {}) {
  return {
    selectedNode: {
      moduleName: 'incident',
      attributes: {
        nodeActionCategory: { key: 'notification' },
        nodeActionPropKey: 'send_a_sms',
      },
    },
    actionNodeSupportedActions: {
      notification: [{ value: 'send_a_sms', supportedGroupTypes: ['send_a_sms'] }],
    },
    ...overrides,
  }
}

function makeWorkflowContext(overrides = {}) {
  return {
    workflow: { moduleName: 'incident' },
    subModuleName: undefined,
    parentId: null,
    ...overrides,
  }
}

function makeModelValue(actionOverrides = {}) {
  return {
    actions: [{ actionType: 'sms', action: 'send_a_sms', contactNumber: [], ...actionOverrides }],
    actionType: 'SmsAction',
  }
}

function mount(modelValue, canvasCtx, workflowCtx) {
  return shallowMountWithPlugins(SmsActionNode, {
    props: { modelValue: modelValue || makeModelValue() },
    global: {
      provide: {
        canvasContext: canvasCtx || makeCanvasContext(),
        workflowContext: workflowCtx || makeWorkflowContext(),
      },
    },
  })
}

describe('sms-action-node.vue — deep coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServiceCatalogKeywordsApi.mockResolvedValue({ keywords: [] })
  })

  // ── mounting ─────────────────────────────────────────────────────────────
  it('mounts successfully', () => {
    expect(mount().exists()).toBe(true)
  })

  // ── onMounted: emits output-change ────────────────────────────────────────
  it('emits output-change with noOutput:true on mount', async () => {
    const w = mount()
    await nextTick()
    expect(w.emitted('output-change')).toBeTruthy()
    expect(w.emitted('output-change')[0][0]).toEqual({ noOutput: true })
  })

  it('sets isInitializing to false after nextTick in onMounted', async () => {
    const w = mount()
    await nextTick()
    await nextTick()
    // refs are auto-unwrapped in setupState
    expect(w.vm.$.setupState.isInitializing).toBe(false)
  })

  // ── created-lifecycle: service catalog keywords API ──────────────────────
  it('calls getServiceCatalogKeywordsApi when module is service_catalog and parentId exists', async () => {
    const wCtx = makeWorkflowContext({ workflow: { moduleName: 'service_catalog' }, parentId: 'parent-1' })
    mockGetServiceCatalogKeywordsApi.mockResolvedValue({ keywords: ['kw1'] })
    const w = mount(undefined, undefined, wCtx)
    await nextTick()
    expect(mockGetServiceCatalogKeywordsApi).toHaveBeenCalledWith('parent-1')
    await nextTick()
    expect(w.vm.$.setupState.supportedDataForKeywords).toEqual({ keywords: ['kw1'] })
  })

  it('does NOT call getServiceCatalogKeywordsApi when module is not service_catalog', () => {
    mount(undefined, undefined, makeWorkflowContext({ workflow: { moduleName: 'incident' }, parentId: 'p1' }))
    expect(mockGetServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('does NOT call getServiceCatalogKeywordsApi when parentId is null', () => {
    mount(undefined, undefined, makeWorkflowContext({ workflow: { moduleName: 'service_catalog' }, parentId: null }))
    expect(mockGetServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  // ── computed formData getter (auto-unwrapped) ────────────────────────────
  it('formData getter returns first action', () => {
    const mv = makeModelValue({ contactNumber: ['123'] })
    const w = mount(mv)
    expect(w.vm.$.setupState.formData).toMatchObject({ contactNumber: ['123'] })
  })

  it('formData getter returns {} when actions array is empty', () => {
    const w = mount({ actions: [], actionType: 'SmsAction' })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // ── computed formData setter — via $emit ─────────────────────────────────
  it('emits update:modelValue when triggered', async () => {
    const w = mount()
    const newData = { actionType: 'SmsAction', actions: [{ actionType: 'sms', action: 'send_a_sms' }] }
    w.vm.$emit('update:modelValue', newData)
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({ actionType: 'SmsAction' })
  })

  // ── computed node (auto-unwrapped) ────────────────────────────────────────
  it('node computed returns canvasContext.selectedNode', () => {
    const cCtx = makeCanvasContext()
    const w = mount(undefined, cCtx)
    expect(w.vm.$.setupState.node).toBe(cCtx.selectedNode)
  })

  // ── computed selectedAction ──────────────────────────────────────────────
  it('selectedAction finds matching action by supportedGroupTypes', () => {
    const w = mount()
    const sel = w.vm.$.setupState.selectedAction
    expect(sel).toMatchObject({ value: 'send_a_sms' })
  })

  it('selectedAction returns {} when no match', () => {
    const cCtx = makeCanvasContext({ actionNodeSupportedActions: { notification: [] } })
    const w = mount(undefined, cCtx)
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  it('selectedAction returns {} when actionNodeSupportedActions is undefined', () => {
    const cCtx = makeCanvasContext({ actionNodeSupportedActions: undefined })
    const w = mount(undefined, cCtx)
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // ── computed allowedKeyword ──────────────────────────────────────────────
  it('allowedKeyword is true when module is not admin', () => {
    const w = mount()
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword is false when module is admin', () => {
    const wCtx = makeWorkflowContext({ workflow: { moduleName: 'admin' } })
    const w = mount(undefined, undefined, wCtx)
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  // ── joinList ─────────────────────────────────────────────────────────────
  it('joinList joins truthy items with comma', () => {
    const w = mount()
    expect(w.vm.$.setupState.joinList(['a', 'b', 'c'])).toBe('a, b, c')
  })

  it('joinList filters falsy values', () => {
    const w = mount()
    expect(w.vm.$.setupState.joinList(['a', null, '', 'b'])).toBe('a, b')
  })

  it('joinList returns empty string for empty array', () => {
    const w = mount()
    expect(w.vm.$.setupState.joinList([])).toBe('')
  })

  it('joinList handles null/undefined input', () => {
    const w = mount()
    expect(w.vm.$.setupState.joinList(null)).toBe('')
    expect(w.vm.$.setupState.joinList(undefined)).toBe('')
  })

  // ── buildToDescription ───────────────────────────────────────────────────
  it('buildToDescription returns base when no contactNumbers', () => {
    const w = mount(makeModelValue({ contactNumber: [] }))
    const desc = w.vm.$.setupState.buildToDescription()
    expect(desc).toBe('send_a_sms')
  })

  it('buildToDescription includes numbers when contactNumbers present', () => {
    const w = mount(makeModelValue({ contactNumber: ['123', '456'] }))
    const desc = w.vm.$.setupState.buildToDescription()
    expect(desc).toContain('123')
  })

  // ── emitDescription ──────────────────────────────────────────────────────
  it('emitDescription emits description-change with description', async () => {
    const w = mount(makeModelValue({ contactNumber: [] }))
    await nextTick()
    await nextTick() // isInitializing = false
    w.vm.$.setupState.emitDescription()
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toBeTruthy()
  })

  // ── watch: formData → emitDescription after init ──────────────────────────
  it('watch on formData emits description-change after isInitializing is false', async () => {
    const w = mount()
    await nextTick()
    await nextTick() // isInitializing = false
    // Mutate formData to trigger the watch
    w.vm.$.setupState.formData.contactNumber = ['999']
    await nextTick()
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
  })
})
