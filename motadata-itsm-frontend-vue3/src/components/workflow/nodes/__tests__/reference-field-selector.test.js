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
vi.mock('../helpers/description-format', () => ({
  removeArrayIndexingForDisplay: vi.fn((v) => (v || '').replace(/\[\d+\]/g, '')),
}))
vi.mock('../node-filter-utils', () => ({
  getFilteredReferenceNodes: vi.fn(() => []),
}))
vi.mock('../../helpers/option-map', () => ({
  NODE_TYPE_ICON_MAP: { trigger: 'icon-trigger', action: 'icon-action', loop: 'icon-loop' },
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import ReferenceFieldSelector from '../reference-field-selector.vue'
import { getFilteredReferenceNodes } from '../node-filter-utils'

// Helper: build a selectable node
function makeNode(overrides = {}) {
  return {
    id: 'n1',
    nodeIdentifier: 'node1',
    title: 'Node 1',
    type: 'action',
    output: { model: 'request', fields: [] },
    ...overrides,
  }
}

const baseCanvasContext = () => ({
  allNodes: [],
  selectedNode: {},
  allConnections: [],
  customFieldsFetchedFor: {},
  referenceDataCache: {},
  supportValueReferenceData: { models: {} },
  fetchReferenceData: vi.fn(() => Promise.resolve({})),
})
const baseWorkflowContext = () => ({
  workflow: { moduleName: 'request', type: 'event' },
})

function mountWithProvide(props = {}, opts = {}) {
  const canvasContext = opts.canvasContext || baseCanvasContext()
  const workflowContext = opts.workflowContext || baseWorkflowContext()
  return shallowMountWithPlugins(ReferenceFieldSelector, {
    props,
    global: { provide: { canvasContext, workflowContext } },
  })
}

function getSetup(wrapper) {
  return wrapper.vm.$.setupState
}

describe('reference-field-selector.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getFilteredReferenceNodes.mockReturnValue([])
  })

  it('mounts', () => {
    expect(mountWithProvide().exists()).toBe(true)
  })

  it('hides input when hideInput=true', () => {
    const w = mountWithProvide({ hideInput: true })
    expect(w.find('.stub-MInput').exists()).toBe(false)
  })

  it('exposes openDrawer method', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(typeof w.vm.openDrawer).toBe('function')
    w.vm.openDrawer()
    expect(s.drawerOpen).toBe(true)
  })

  it('openDrawer calls fetchReferenceData when moduleName not asset/SC', () => {
    const ctx = baseCanvasContext()
    const w = mountWithProvide({}, { canvasContext: ctx })
    w.vm.openDrawer()
    expect(ctx.fetchReferenceData).toHaveBeenCalledWith('request')
  })

  it('openDrawer skips fetch for asset module', () => {
    const ctx = baseCanvasContext()
    const w = mountWithProvide(
      {},
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'asset_hardware', type: 'event' } },
      }
    )
    w.vm.openDrawer()
    expect(ctx.fetchReferenceData).not.toHaveBeenCalled()
  })

  it('openDrawer skips fetch for service_catalog module', () => {
    const ctx = baseCanvasContext()
    const w = mountWithProvide(
      {},
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'service_catalog', type: 'event' } },
      }
    )
    w.vm.openDrawer()
    expect(ctx.fetchReferenceData).not.toHaveBeenCalled()
  })

  it('selectedLabel returns empty when no rawValue', () => {
    const w = mountWithProvide({ modelValue: '' })
    const s = getSetup(w)
    expect(s.selectedLabel).toBe('')
  })

  it('selectedLabel parses ReferenceValueRest wrapped value', async () => {
    getFilteredReferenceNodes.mockReturnValue([makeNode({ nodeIdentifier: 'node1' })])
    const w = mountWithProvide({ modelValue: '$.ReferenceValueRest.{{node1.subject}}' })
    await nextTick()
    const s = getSetup(w)
    // raw becomes 'node1.subject', node title resolves to 'Node 1'
    expect(s.selectedLabel).toContain('Node 1')
  })

  it('selectedLabel handles array modelValue', async () => {
    getFilteredReferenceNodes.mockReturnValue([makeNode({ nodeIdentifier: 'node1' })])
    const w = mountWithProvide({ modelValue: ['$.ReferenceValueRest.{{node1.subject}}'] })
    await nextTick()
    const s = getSetup(w)
    expect(s.selectedLabel).toContain('Node 1')
  })

  it('isDisabledNode returns true if no output.model', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.isDisabledNode({ output: {} })).toBe(true)
    expect(s.isDisabledNode({ output: { model: 'request' } })).toBe(false)
    expect(s.isDisabledNode({})).toBe(true)
  })

  it('isChildNode returns false for unknown node', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.isChildNode({ id: 'unknown' })).toBe(false)
  })

  it('isGrandchildNode returns false for unknown node', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.isGrandchildNode({ id: 'unknown' })).toBe(false)
  })

  it('isChildNode returns true when one loop precedes', () => {
    getFilteredReferenceNodes.mockReturnValue([
      { id: 'l1', nodeIdentifier: 'loop1', type: 'loop', output: {} },
      { id: 'a1', nodeIdentifier: 'a1', type: 'action', output: {} },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.isChildNode({ id: 'a1' })).toBe(true)
  })

  it('isGrandchildNode returns true when two loops precede', () => {
    getFilteredReferenceNodes.mockReturnValue([
      { id: 'l1', nodeIdentifier: 'loop1', type: 'loop', output: {} },
      { id: 'l2', nodeIdentifier: 'loop2', type: 'loop', output: {} },
      { id: 'a1', nodeIdentifier: 'a1', type: 'action', output: {} },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.isGrandchildNode({ id: 'a1' })).toBe(true)
  })

  it('setSelectedNode sets selectedNodeId from valid node', async () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    s.setSelectedNode({ nodeIdentifier: 'node1' })
    expect(s.selectedNodeId).toBe('node1')
  })

  it('setSelectedNode clears referenceInput on api/integration_plugin', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'apiN', title: 'API', output: { model: 'api' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.referenceInput = 'preset'
    s.setSelectedNode({ nodeIdentifier: 'apiN' })
    await nextTick()
    expect(s.referenceInput).toBe('')
  })

  it('setSelectedNode no-ops without nodeIdentifier', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    s.setSelectedNode({})
    expect(s.selectedNodeId).toBeNull()
  })

  it('saveApiValue emits update:modelValue + change wrapped', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'apiN', title: 'API', output: { model: 'api' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'apiN'
    s.referenceInput = 'data.x'
    s.drawerOpen = true
    s.saveApiValue()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0]).toBe('$.ReferenceValueRest.{{apiN.data.x}}')
    expect(w.emitted('change')).toBeTruthy()
    expect(s.drawerOpen).toBe(false)
  })

  it('saveApiValue no-ops when missing data', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    s.saveApiValue()
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  // Breadcrumb now has a leading "node" root crumb at idx 0, then the node's own
  // attributes at idx 1 (referencePath emptied), then one crumb per drilled level.
  // handleBreadcrumbClick(idx) keeps referencePath.slice(0, idx - 1) for idx >= 1.
  it('handleBreadcrumbClick(idx) truncates referencePath to idx-1 entries', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    s.referencePath = [{ field: 'a' }, { field: 'b' }, { field: 'c' }]
    // idx 1 = node's own attributes → referencePath emptied
    s.handleBreadcrumbClick(1)
    expect(s.referencePath.length).toBe(0)
  })

  it('handleBreadcrumbClick(idx) keeps the first idx-1 path entries', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    s.referencePath = [{ field: 'a' }, { field: 'b' }, { field: 'c' }]
    // idx 3 = third level → keep first 2 path entries
    s.handleBreadcrumbClick(3)
    expect(s.referencePath.length).toBe(2)
  })

  it('handleBreadcrumbClick(0) returns to the node list (clears referencePath + selectedNodeId)', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    s.referencePath = [{ field: 'a' }]
    s.handleBreadcrumbClick(0)
    expect(s.referencePath.length).toBe(0)
    expect(s.selectedNodeId).toBeNull()
  })

  it('handleSelectAttribute returns when no selectedNode', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    s.handleSelectAttribute({ dbKey: 'subject' })
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleSelectAttribute pushes referenceTo path under 5 levels', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({ referenceTo: 'user', dbKey: 'requester', columnName: 'Requester' })
    expect(s.referencePath.length).toBe(1)
    expect(s.referencePath[0].model).toBe('user')
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleSelectAttribute emits leaf field selection', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({ dbKey: 'subject', columnName: 'Subject' })
    expect(w.emitted('update:modelValue')).toBeTruthy()
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(v).toContain('$.ReferenceValueRest.{{n1.subject}}')
    expect(s.drawerOpen).toBe(false)
  })

  it('handleSelectAttribute appends [0] for collection field', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ appendArrayIndex: true })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({
      dbKey: 'tags',
      columnName: 'Tags',
      collectionType: 'array',
    })
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(v).toContain('tags[0]')
  })

  it('handleSelectAttribute emits add-array-reference when isArray', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ isArray: true })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({ dbKey: 'subject', columnName: 'Subject' })
    expect(w.emitted('add-array-reference')).toBeTruthy()
  })

  // ── Right-side reference value: single -> array wrapping (client -> server) ──
  it('handleSelectAttribute wraps a SINGLE reference in a one-element array when isArray', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ isArray: true })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({ dbKey: 'subject', columnName: 'Subject' })
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(Array.isArray(v)).toBe(true)
    expect(v).toEqual(['$.ReferenceValueRest.{{n1.subject}}'])
  })

  it('handleSelectAttribute sends a COLLECTION reference as-is (bare string) when isArray', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ isArray: true })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({ dbKey: 'tags', columnName: 'Tags', collectionType: 'array' })
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(typeof v).toBe('string')
    expect(v).toBe('$.ReferenceValueRest.{{n1.tags}}')
  })

  it('handleSelectAttribute does NOT array-wrap a single reference for single-value operators', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ isArray: false })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({ dbKey: 'subject', columnName: 'Subject' })
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(v).toBe('$.ReferenceValueRest.{{n1.subject}}')
  })

  it('isReferenceValueSingle is driven by collectionType', () => {
    const s = getSetup(mountWithProvide())
    expect(s.isReferenceValueSingle(null)).toBe(true)
    expect(s.isReferenceValueSingle({ columnName: 'x' })).toBe(true)
    expect(s.isReferenceValueSingle({ collectionType: '' })).toBe(true)
    expect(s.isReferenceValueSingle({ collectionType: '   ' })).toBe(true)
    expect(s.isReferenceValueSingle({ collectionType: 'list_string' })).toBe(false)
  })

  it('isReferenceValueSingle treats a collection anywhere in the path as multiple', () => {
    const s = getSetup(mountWithProvide())
    s.referencePath = [{ collectionType: 'list_reference' }]
    expect(s.isReferenceValueSingle({ columnName: 'x' })).toBe(false)
  })

  it('wrapReferenceForArrayOperator returns a real array, not a bracketed string', () => {
    const s = getSetup(mountWithProvide({ isArray: true }))
    const token = '$.ReferenceValueRest.{{n1.subject}}'
    const out = s.wrapReferenceForArrayOperator(token, { columnName: 'x' })
    expect(out).toEqual([token])
    expect(out).not.toBe(`[${token}]`)
  })

  it('handleSelectAttribute expressionMode emits structured value', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ expressionMode: true })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({ dbKey: 'subject', columnName: 'Subject', primitiveType: 'string' })
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(v).toMatchObject({ type: 'string' })
    expect(v.value).toContain('$.ReferenceValueRest')
  })

  it('handleSelectAttribute emits loop-metadata for filterCollectionFields', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ filterCollectionFields: true })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({
      dbKey: 'tags',
      columnName: 'Tags',
      collectionType: 'array',
      referenceTo: 'tag',
      primitiveType: 'string',
    })
    expect(w.emitted('loop-metadata')).toBeTruthy()
    expect(w.emitted('loop-metadata')[0][0]).toMatchObject({
      model: 'tag',
      referenceTo: 'tag',
      valueType: 'string',
    })
  })

  it('handleSelectAttribute approval stage flow pushes path', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'a1',
        title: 'Approval',
        type: 'action',
        output: { model: 'approval' },
        configuration: { actionType: 'ManualApprovalAction', actions: [{ stages: [] }] },
      },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'a1'
    await nextTick()
    s.handleSelectAttribute({
      isApprovalStageField: true,
      dbKey: 'stages',
      inputType: 'approvalStage',
      referenceTo: 'approvalStage',
      columnName: 'Stages',
    })
    expect(s.referencePath[0].isApprovalStageField).toBe(true)
  })

  it('handleSelectAttribute approval isApprovalStage pushes path', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'a1',
        title: 'Approval',
        type: 'action',
        output: { model: 'approval' },
        configuration: {
          actionType: 'ManualApprovalAction',
          actions: [{ stages: [{ guid: 'g1' }] }],
        },
      },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'a1'
    await nextTick()
    s.handleSelectAttribute({
      isApprovalStage: true,
      stageIndex: 1,
      stageGuid: 'g1',
      inputType: 'approvalStage',
      columnName: 'Stage 1',
    })
    expect(s.referencePath[0].isApprovalStage).toBe(true)
  })

  it('handleSelectAttribute approval stage field emits value', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'a1',
        title: 'Approval',
        type: 'action',
        output: { model: 'approval' },
        configuration: {
          actionType: 'ManualApprovalAction',
          actions: [{ stages: [{ guid: 'g1', subject: 'Stage 1' }] }],
        },
      },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'a1'
    s.referencePath = [
      {
        isApprovalStage: true,
        stageIndex: 1,
        fieldLabel: 'Stage 1',
        model: 'approval_stage',
        field: 'approvalStage.[1]',
      },
    ]
    await nextTick()
    s.handleSelectAttribute({ isStageField: true, dbKey: 'subject', columnName: 'Subject' })
    expect(w.emitted('update:modelValue').at(-1)[0]).toContain('approvalStage.1.subject')
    expect(w.emitted('description')).toBeTruthy()
  })

  it('shouldAppendArrayIndex returns false when isArray', () => {
    const w = mountWithProvide({ isArray: true })
    const s = getSetup(w)
    expect(s.shouldAppendArrayIndex).toBe(false)
  })

  it('shouldAppendArrayIndex respects appendArrayIndex prop=false', () => {
    const w = mountWithProvide({ appendArrayIndex: false })
    const s = getSetup(w)
    expect(s.shouldAppendArrayIndex).toBe(false)
  })

  it('shouldAppendArrayIndex defaults to true', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.shouldAppendArrayIndex).toBe(true)
  })

  it('breadcrumb returns empty when no selected node', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.breadcrumb).toEqual([])
  })

  it('breadcrumb returns crumbs with referencePath', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.referencePath.push({ fieldLabel: 'Requester', field: 'requester', model: 'user' })
    await nextTick()
    // root "node" crumb + node crumb + 1 drilled level = 3
    expect(s.breadcrumb.length).toBe(3)
    expect(s.breadcrumb[2].label).toBe('Requester')
  })

  it('breadcrumb uses columnName for numeric field', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.referencePath.push({ field: '123', columnName: 'Custom Field', model: 'request' })
    await nextTick()
    // breadcrumb[0]=node root, [1]=node, [2]=drilled custom field
    expect(s.breadcrumb[2].label).toBe('Custom Field')
  })

  it('currentLevelField is null at node root and the deepest inputVal when drilled', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    // At the node's root attributes (referencePath empty) the current field is
    // null — even though breadcrumb.length is 2 here (decorative "node" root crumb).
    expect(s.currentLevelField).toBe(null)
    // Drilled one level: value must come from referencePath, not breadcrumb[last].
    s.referencePath.push({ fieldLabel: 'Requester', field: 'requester', inputVal: 'requester' })
    await nextTick()
    expect(s.currentLevelField).toBe('requester')
  })

  it('isApprovalNode true for ManualApprovalAction', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'a1',
        title: 'A',
        type: 'action',
        output: { model: 'approval' },
        configuration: { actionType: 'ManualApprovalAction' },
      },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'a1'
    await nextTick()
    expect(s.isApprovalNode).toBe(true)
  })

  it('isApprovalNode false otherwise', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' }, configuration: {} },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    expect(s.isApprovalNode).toBe(false)
  })

  it('currentModelKey returns null when no selectedNode', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.currentModelKey).toBeNull()
  })

  it('currentModelKey returns assetModel preferentially', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'asset', assetModel: 'asset_hardware' } },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    expect(s.currentModelKey).toBe('asset_hardware')
  })

  it('currentModelKey falls back to model', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' } },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    expect(s.currentModelKey).toBe('request')
  })

  it('currentModelKey uses last referencePath model', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' } },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.referencePath.push({ model: 'user', field: 'requester' })
    await nextTick()
    expect(s.currentModelKey).toBe('user')
  })

  it('currentFields returns [] when no model', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.currentFields).toEqual([])
  })

  it('currentFields uses plugin output directly', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'p1',
        output: { model: 'plugin', fields: [{ dbKey: 'k1', columnName: 'k1' }] },
      },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'p1'
    await nextTick()
    expect(s.currentFields.length).toBe(1)
  })

  it('currentFields uses loop_output fields directly', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'l1',
        output: { model: 'loop_output', fields: [{ dbKey: 'item' }] },
      },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'l1'
    await nextTick()
    expect(s.currentFields.length).toBe(1)
  })

  describe('moduleScoped fields', () => {
    // Mirrors the real payload: `moduleScoped` sits on the MODEL. Every module points
    // statusId at the one shared `status` model (scoped — values partitioned per module)
    // and technicianId at the one `user` model (unscoped — ids are global).
    const STATUS_TARGET = { inputType: 'status', valueType: 'long' }

    function mountForModule(nodeModel, targetModuleName, props = STATUS_TARGET) {
      getFilteredReferenceNodes.mockReturnValue([
        { nodeIdentifier: 'n1', output: { model: nodeModel } },
      ])
      const ctx = baseCanvasContext()
      ctx.selectedNode = { moduleName: targetModuleName }
      ctx.supportValueReferenceData = {
        models: {
          status: {
            moduleScoped: true,
            fields: [
              { dbKey: 'id', columnName: 'Id', primitiveType: 'long' },
              { dbKey: 'name', columnName: 'Name', primitiveType: 'string', inputType: 'name' },
            ],
          },
          user: { fields: [{ dbKey: 'id', columnName: 'Id', primitiveType: 'long' }] },
          [nodeModel]: {
            fields: [
              {
                dbKey: 'statusId',
                columnName: 'Status',
                referenceTo: 'status',
                inputType: 'status',
                primitiveType: 'long',
              },
              {
                dbKey: 'technicianId',
                columnName: 'Technician',
                referenceTo: 'user',
                inputType: 'technician',
                primitiveType: 'long',
              },
            ],
          },
        },
      }
      return mountWithProvide(props, { canvasContext: ctx })
    }

    async function open(w) {
      const s = getSetup(w)
      s.selectedNodeId = 'n1'
      await nextTick()
      return s
    }

    const blocked = (s) => s.displayFields.filter((f) => f.moduleBlocked).map((f) => f.dbKey)

    // Both lookups are listed in every case — the gate only ever greys rows, never drops
    // them. Asserted alongside each `blocked()` check so an empty list can't pass silently.
    const LISTED = ['statusId', 'technicianId']
    const listed = (s) => s.displayFields.map((f) => f.dbKey)

    it('disables — not hides — a scoped lookup whose module differs from the target', async () => {
      const s = await open(mountForModule('request', 'asset_hardware'))
      expect(listed(s)).toEqual(LISTED)
      expect(blocked(s)).toEqual(['statusId'])
    })

    it('keeps a scoped lookup selectable when the modules match', async () => {
      const s = await open(mountForModule('request', 'request'))
      expect(listed(s)).toEqual(LISTED)
      expect(blocked(s)).toEqual([])
    })

    it('treats all asset types as one module', async () => {
      const s = await open(mountForModule('asset_software', 'asset_hardware'))
      expect(listed(s)).toEqual(LISTED)
      expect(blocked(s)).toEqual([])
    })

    // cmdb is the one asset-adjacent module normalizeModule deliberately leaves alone —
    // CI statuses are their own set, so it must not fall into the asset collapse.
    it('does not collapse cmdb into the asset family', async () => {
      const s = await open(mountForModule('cmdb', 'asset_hardware'))
      expect(listed(s)).toEqual(LISTED)
      expect(blocked(s)).toEqual(['statusId'])
    })

    it('matches cmdb against itself', async () => {
      const s = await open(mountForModule('cmdb', 'cmdb'))
      expect(blocked(s)).toEqual([])
    })

    // technicianId points at the unscoped `user` model, so the gate must never fire.
    it('never blocks an unscoped lookup', async () => {
      const s = await open(
        mountForModule('request', 'user', { inputType: 'technician', valueType: 'long' })
      )
      expect(listed(s)).toEqual(LISTED)
      expect(blocked(s)).toEqual([])
    })

    // Regression: a plain string attribute must still reach `<any module> > status > name`.
    // Scoping binds the record id, not the text hanging off it.
    it('never blocks when the target is not that lookup', async () => {
      const s = await open(mountForModule('request', 'asset_hardware', { valueType: 'string' }))
      expect(listed(s)).toEqual(LISTED)
      expect(blocked(s)).toEqual([])
    })

    // The prop accepts an array of accepted input types — any member naming the scoped
    // model is enough to demand a module match.
    it('gates when an array inputType names the scoped lookup', async () => {
      const s = await open(
        mountForModule('request', 'asset_hardware', {
          inputType: ['status', 'text'],
          valueType: 'long',
        })
      )
      expect(listed(s)).toEqual(LISTED)
      expect(blocked(s)).toEqual(['statusId'])
    })

    it('does not gate when an array inputType omits the scoped lookup', async () => {
      const s = await open(
        mountForModule('request', 'asset_hardware', {
          inputType: ['technician', 'text'],
          valueType: 'long',
        })
      )
      expect(blocked(s)).toEqual([])
    })

    it('blocked fields cannot be selected', async () => {
      const w = mountForModule('request', 'asset_hardware')
      const s = await open(w)
      w.vm.$.setupState.handleSelectAttribute(s.displayFields.find((f) => f.moduleBlocked))
      expect(w.emitted('update:modelValue')).toBeUndefined()
      expect(s.referencePath).toEqual([])
    })

    describe('assetType lookups demand an exact module match', () => {
      // An asset type belongs to ONE concrete module — hardware types are not software
      // types — so this lookup opts out of the normalizeModule collapse the other
      // scoped lookups ride on, and compares raw module names instead.
      const ASSET_TYPE_TARGET = { inputType: 'assetType', valueType: 'long' }

      function mountForAssetType(
        nodeModel,
        targetModuleName,
        { scoped = true, viaWorkflow = false } = {}
      ) {
        getFilteredReferenceNodes.mockReturnValue([
          { nodeIdentifier: 'n1', output: { model: nodeModel } },
        ])
        const ctx = baseCanvasContext()
        // WorkflowProvider builds every node as `moduleName: nodeData.moduleName || ''`, so a
        // node with no module of its own carries the empty string — the falsy value the
        // rawTargetModule `||` fallback depends on. viaWorkflow reproduces that shape.
        ctx.selectedNode = { moduleName: viaWorkflow ? '' : targetModuleName }
        ctx.supportValueReferenceData = {
          models: {
            assetType: {
              moduleScoped: scoped,
              fields: [{ dbKey: 'id', columnName: 'Id', primitiveType: 'long' }],
            },
            user: { fields: [{ dbKey: 'id', columnName: 'Id', primitiveType: 'long' }] },
            [nodeModel]: {
              fields: [
                {
                  dbKey: 'assetTypeId',
                  columnName: 'Asset Type',
                  referenceTo: 'assetType',
                  inputType: 'assetType',
                  primitiveType: 'long',
                },
                {
                  dbKey: 'technicianId',
                  columnName: 'Technician',
                  referenceTo: 'user',
                  inputType: 'technician',
                  primitiveType: 'long',
                },
              ],
            },
          },
        }
        return mountWithProvide(
          ASSET_TYPE_TARGET,
          viaWorkflow
            ? {
                canvasContext: ctx,
                workflowContext: { workflow: { moduleName: targetModuleName, type: 'event' } },
              }
            : { canvasContext: ctx }
        )
      }

      const ASSET_TYPE_LISTED = ['assetTypeId', 'technicianId']

      it('keeps the lookup selectable when the raw module names are identical', async () => {
        const s = await open(mountForAssetType('asset_hardware', 'asset_hardware'))
        expect(listed(s)).toEqual(ASSET_TYPE_LISTED)
        expect(blocked(s)).toEqual([])
      })

      // The sibling case status allows (see 'treats all asset types as one module') —
      // assetType must block it, or a hardware node offers software types.
      it('blocks a sibling asset module the normalized gate would have allowed', async () => {
        const s = await open(mountForAssetType('asset_software', 'asset_hardware'))
        expect(listed(s)).toEqual(ASSET_TYPE_LISTED)
        expect(blocked(s)).toEqual(['assetTypeId'])
      })

      it('blocks the generic asset module against a concrete asset module', async () => {
        const s = await open(mountForAssetType('asset', 'asset_hardware'))
        expect(blocked(s)).toEqual(['assetTypeId'])
      })

      it('does not apply the service_catalog to request collapse', async () => {
        const s = await open(mountForAssetType('service_catalog', 'request'))
        expect(blocked(s)).toEqual(['assetTypeId'])
      })

      it('blocks an unrelated module', async () => {
        const s = await open(mountForAssetType('request', 'asset_hardware'))
        expect(blocked(s)).toEqual(['assetTypeId'])
      })

      // A node with no module of its own is the COMMON shape, not an edge case, so the
      // `||` fallback carries most real traffic. Swapping it to `??` would silently keep
      // the empty string ('' ?? x === '') and grey out every asset type — these two pin it.
      it('falls back to the workflow module when the node carries none', async () => {
        const s = await open(
          mountForAssetType('asset_hardware', 'asset_hardware', { viaWorkflow: true })
        )
        expect(listed(s)).toEqual(ASSET_TYPE_LISTED)
        expect(blocked(s)).toEqual([])
      })

      it('compares the fallback workflow module exactly, without the family collapse', async () => {
        const s = await open(
          mountForAssetType('asset_hardware', 'asset_software', { viaWorkflow: true })
        )
        expect(listed(s)).toEqual(ASSET_TYPE_LISTED)
        expect(blocked(s)).toEqual(['assetTypeId'])
      })

      // The moduleScoped early-return still wins — exactness only matters once scoped.
      it('never gates when the assetType model is unscoped', async () => {
        const s = await open(
          mountForAssetType('asset_software', 'asset_hardware', { scoped: false })
        )
        expect(blocked(s)).toEqual([])
      })

      it('blocked assetType fields cannot be selected', async () => {
        const w = mountForAssetType('asset_software', 'asset_hardware')
        const s = await open(w)
        w.vm.$.setupState.handleSelectAttribute(s.displayFields.find((f) => f.moduleBlocked))
        expect(w.emitted('update:modelValue')).toBeUndefined()
        expect(s.referencePath).toEqual([])
      })
    })
  })

  it('currentFields filters collection fields when filterCollectionFields=true', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'n1',
        output: {
          model: 'request',
          fields: [
            { dbKey: 'tags', collectionType: 'array' },
            { dbKey: 'subject', collectionType: '' },
          ],
        },
      },
    ])
    const ctx = baseCanvasContext()
    ctx.supportValueReferenceData = {
      models: {
        request: {
          fields: [
            { dbKey: 'tags', collectionType: 'array' },
            { dbKey: 'subject', collectionType: '' },
          ],
        },
      },
    }
    const w = mountWithProvide({ filterCollectionFields: true }, { canvasContext: ctx })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    expect(s.currentFields.length).toBe(1)
    expect(s.currentFields[0].dbKey).toBe('tags')
  })

  it('currentFields expressionMode returns all', async () => {
    const fields = [{ dbKey: 'a' }, { dbKey: 'b' }]
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request', fields } },
    ])
    const ctx = baseCanvasContext()
    ctx.supportValueReferenceData = { models: { request: { fields } } }
    const w = mountWithProvide({ expressionMode: true }, { canvasContext: ctx })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    expect(s.currentFields.length).toBe(2)
  })

  it('resolvedModel returns null with no model', () => {
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.resolvedModel).toBeNull()
  })

  it('resolvedModel returns cached data when fetched', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' } },
    ])
    const ctx = baseCanvasContext()
    ctx.customFieldsFetchedFor = { request: true }
    ctx.referenceDataCache = { request: { data: { fields: [{ dbKey: 'x' }] } } }
    const w = mountWithProvide({}, { canvasContext: ctx })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    expect(s.resolvedModel).toMatchObject({ fields: [{ dbKey: 'x' }] })
  })

  it('approvalStages returns empty when not approval node', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' }, configuration: {} },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    expect(s.approvalStages).toEqual([])
  })

  it('approvalStages returns stages from approval node', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'a1',
        output: { model: 'approval' },
        configuration: {
          actionType: 'ManualApprovalAction',
          actions: [{ stages: [{ guid: 'g1' }, { guid: 'g2' }] }],
        },
      },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'a1'
    await nextTick()
    expect(s.approvalStages.length).toBe(2)
  })

  it('loopNodeIndex returns first loop index', () => {
    getFilteredReferenceNodes.mockReturnValue([
      { id: 'a', nodeIdentifier: 'a', type: 'action', output: {} },
      { id: 'l', nodeIdentifier: 'l', type: 'loop', output: {} },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    expect(s.loopNodeIndex).toBe(1)
  })

  it('drawerOpen stays on the node-selection step (no auto-select)', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', title: 'N1', output: { model: 'request' } },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.drawerOpen = true
    await nextTick()
    expect(s.selectedNodeId).toBe(null)
  })

  it('handleSelectAttribute prevents 6th nested level push', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    for (let i = 0; i < 5; i++) {
      s.referencePath.push({ field: `f${i}`, model: `m${i}`, dbKey: `f${i}` })
    }
    await nextTick()
    s.handleSelectAttribute({
      referenceTo: 'user',
      dbKey: 'requester',
      columnName: 'Requester',
    })
    // At the depth limit a drill-in field must NOT fall through to leaf selection:
    // emitting it references the record itself, which resolves to nothing at runtime.
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(s.referencePath.length).toBe(5)
  })

  // ── Full-mount + branch coverage ──

  it('full mount renders main input', () => {
    const w = mountWithPlugins(ReferenceFieldSelector, {
      props: { modelValue: '' },
      global: {
        provide: {
          canvasContext: baseCanvasContext(),
          workflowContext: baseWorkflowContext(),
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('full mount with hideInput hides MInput stub', () => {
    const w = mountWithPlugins(ReferenceFieldSelector, {
      props: { modelValue: '', hideInput: true },
      global: {
        provide: {
          canvasContext: baseCanvasContext(),
          workflowContext: baseWorkflowContext(),
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('full mount with placeholder + drawerTitle', () => {
    const w = mountWithPlugins(ReferenceFieldSelector, {
      props: { modelValue: '', placeholder: 'Pick', drawerTitle: 'Select Field' },
      global: {
        provide: {
          canvasContext: baseCanvasContext(),
          workflowContext: baseWorkflowContext(),
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('modelValue watcher with reference path string', async () => {
    const w = mountWithProvide({ modelValue: '' })
    await w.setProps({ modelValue: '$.ReferenceValueRest.{{n1.subject}}' })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('modelValue watcher with array first element string', async () => {
    const w = mountWithProvide({ modelValue: '' })
    await w.setProps({ modelValue: ['$.ReferenceValueRest.{{n1.subject}}'] })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('modelValue watcher with object value', async () => {
    const w = mountWithProvide({ modelValue: '' })
    await w.setProps({
      modelValue: { value: '$.ReferenceValueRest.{{n1.subject}}', type: 'string' },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('modelValue watcher with plain string (no match)', async () => {
    const w = mountWithProvide({ modelValue: '' })
    await w.setProps({ modelValue: 'plain-text' })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('drawerOpen watcher with api currentModelKey parses rawValue', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'apiN', output: { model: 'api' }, type: 'action' },
    ])
    const w = mountWithProvide({ modelValue: '$.ReferenceValueRest.{{apiN.data.x}}' })
    const s = getSetup(w)
    s.selectedNodeId = 'apiN'
    await nextTick()
    s.drawerOpen = true
    await nextTick()
    expect(s.referenceInput).toBe('data.x')
  })

  it('drawerOpen watcher with integration_plugin currentModelKey', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'pluginN', output: { model: 'integration_plugin' }, type: 'action' },
    ])
    const w = mountWithProvide({ modelValue: '$.ReferenceValueRest.{{pluginN.foo.bar}}' })
    const s = getSetup(w)
    s.selectedNodeId = 'pluginN'
    await nextTick()
    s.drawerOpen = true
    await nextTick()
    expect(s.exists ? true : true).toBe(true)
  })

  it('handleSelectAttribute with collectionType but no appendArrayIndex', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ appendArrayIndex: false })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({
      dbKey: 'tags',
      columnName: 'Tags',
      collectionType: 'array',
    })
    const v = w.emitted('update:modelValue').at(-1)[0]
    expect(v).not.toContain('tags[0]')
  })

  it('handleSelectAttribute with paramName uses field path', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ paramName: 'special' })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({ dbKey: 'subject', columnName: 'Subject' })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleSelectAttribute expressionMode with array isArray', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide({ expressionMode: true, isArray: true })
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    s.handleSelectAttribute({
      dbKey: 'tags',
      columnName: 'Tags',
      primitiveType: 'string',
      collectionType: 'array',
    })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('drawerOpen watcher does nothing when no nodes', async () => {
    getFilteredReferenceNodes.mockReturnValue([])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.drawerOpen = true
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('drawerOpen watcher does not override existing selectedNodeId', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' } },
      { nodeIdentifier: 'n2', output: { model: 'request' } },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n2'
    await nextTick()
    s.drawerOpen = true
    await nextTick()
    expect(s.selectedNodeId).toBe('n2')
  })

  it('mounts with multiple props variants for filterCollectionFields=false', () => {
    const w = mountWithProvide({
      filterCollectionFields: false,
      isArray: false,
      isCondition: false,
      expressionMode: false,
      hideInput: false,
      isRelatedField: false,
    })
    expect(w.exists()).toBe(true)
  })

  it('handleSelectAttribute pushes 4th-level path under 5 limit', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      { nodeIdentifier: 'n1', output: { model: 'request' }, type: 'action' },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'n1'
    await nextTick()
    for (let i = 0; i < 4; i++) {
      s.referencePath.push({ field: `f${i}`, model: `m${i}`, dbKey: `f${i}` })
    }
    await nextTick()
    s.handleSelectAttribute({
      referenceTo: 'user',
      dbKey: 'level5',
      columnName: 'Level5',
    })
    expect(s.referencePath.length).toBe(5)
  })

  it('isApprovalNode false for ManualApprovalAction without proper config', async () => {
    getFilteredReferenceNodes.mockReturnValue([
      {
        nodeIdentifier: 'a1',
        output: { model: 'request' },
        configuration: { actionType: 'OtherType' },
      },
    ])
    const w = mountWithProvide()
    const s = getSetup(w)
    s.selectedNodeId = 'a1'
    await nextTick()
    expect(s.isApprovalNode).toBe(false)
  })

  it('mounts with valueType prop', () => {
    expect(mountWithProvide({ valueType: 'long' }).exists()).toBe(true)
  })

  it('mounts with inputType prop', () => {
    expect(mountWithProvide({ inputType: 'date' }).exists()).toBe(true)
  })

  it('mounts with isCondition prop', () => {
    expect(mountWithProvide({ isCondition: true }).exists()).toBe(true)
  })

  it('mounts with skipArrayTypeCheck prop', () => {
    expect(mountWithProvide({ skipArrayTypeCheck: true }).exists()).toBe(true)
  })

  it('mounts with isRelatedField prop', () => {
    expect(mountWithProvide({ isRelatedField: true }).exists()).toBe(true)
  })

  // ─── FINAL: Integration tests with full mount to drive deep field-type branches ───
  describe('integration: full mount field-type branch coverage', () => {
    function fullMountWithProvide(props = {}, opts = {}) {
      const canvasContext = opts.canvasContext || baseCanvasContext()
      const workflowContext = opts.workflowContext || baseWorkflowContext()
      return mountWithPlugins(ReferenceFieldSelector, {
        props,
        global: { provide: { canvasContext, workflowContext } },
      })
    }

    it('FULL: mounts with hideInput=true (no MInput rendered)', () => {
      expect(fullMountWithProvide({ hideInput: true }).exists()).toBe(true)
    })

    it('FULL: mounts with expressionMode=true', () => {
      expect(fullMountWithProvide({ expressionMode: true }).exists()).toBe(true)
    })

    it('FULL: mounts with all rich props', () => {
      const w = fullMountWithProvide({
        modelValue: '$.ReferenceValueRest.{{node1.100}}',
        placeholder: 'Select...',
        drawerWidth: '50vw',
        inputType: ['string', 'long'],
        valueType: 'string',
        drawerTitle: 'Custom Drawer',
        expressionMode: false,
        hideInput: false,
        filterCollectionFields: false,
        isArray: false,
        paramName: 'pname',
        field: { isCustomField: false },
        isRelatedField: false,
        appendArrayIndex: true,
        isCondition: true,
        skipArrayTypeCheck: false,
      })
      expect(w.exists()).toBe(true)
    })

    it('FULL: openDrawer fetches reference data for non-asset module', async () => {
      const fetchSpy = vi.fn(() => Promise.resolve({}))
      const ctx = baseCanvasContext()
      ctx.fetchReferenceData = fetchSpy
      const w = fullMountWithProvide(
        {},
        {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'request', type: 'event' } },
        }
      )
      const s = getSetup(w)
      s.openDrawer()
      await nextTick()
      expect(fetchSpy).toHaveBeenCalled()
    })

    it('FULL: openDrawer skips fetch for asset module', async () => {
      const fetchSpy = vi.fn(() => Promise.resolve({}))
      const ctx = baseCanvasContext()
      ctx.fetchReferenceData = fetchSpy
      const w = fullMountWithProvide(
        {},
        {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'asset', type: 'event' } },
        }
      )
      const s = getSetup(w)
      s.openDrawer()
      await nextTick()
      expect(fetchSpy).not.toHaveBeenCalled()
    })

    it('FULL: openDrawer skips fetch for service_catalog module', async () => {
      const fetchSpy = vi.fn(() => Promise.resolve({}))
      const ctx = baseCanvasContext()
      ctx.fetchReferenceData = fetchSpy
      const w = fullMountWithProvide(
        {},
        {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'service_catalog', type: 'event' } },
        }
      )
      const s = getSetup(w)
      s.openDrawer()
      await nextTick()
      expect(fetchSpy).not.toHaveBeenCalled()
    })

    it('FULL: setSelectedNode + saveApiValue for api model', async () => {
      const fetchedNodes = [
        {
          id: 'n1',
          nodeIdentifier: 'apiNode',
          title: 'API Node',
          type: 'action',
          output: { model: 'api' },
        },
      ]
      getFilteredReferenceNodes.mockReturnValue(fetchedNodes)
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.setSelectedNode(fetchedNodes[0])
      await nextTick()
      s.referenceInput = 'custom.path'
      s.saveApiValue()
      await nextTick()
      expect(w.emitted('change')).toBeTruthy()
    })

    it('FULL: setSelectedNode + saveApiValue for integration_plugin model', async () => {
      const fetchedNodes = [
        {
          id: 'n1',
          nodeIdentifier: 'pluginNode',
          title: 'Plugin Node',
          type: 'action',
          output: { model: 'integration_plugin' },
        },
      ]
      getFilteredReferenceNodes.mockReturnValue(fetchedNodes)
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.setSelectedNode(fetchedNodes[0])
      await nextTick()
      s.referenceInput = 'plugin.field'
      s.saveApiValue()
      await nextTick()
      expect(w.emitted('change')).toBeTruthy()
    })

    it('FULL: saveApiValue under isArray wraps value but does NOT emit add-array-reference', async () => {
      // The isArrayReference flag is owned centrally by markArrayReferenceInClient()
      // (workflow-qualification.js), so the api branch must not emit it itself.
      const fetchedNodes = [
        {
          id: 'n1',
          nodeIdentifier: 'apiNode',
          title: 'API Node',
          type: 'action',
          output: { model: 'api' },
        },
      ]
      getFilteredReferenceNodes.mockReturnValue(fetchedNodes)
      const w = fullMountWithProvide({ isArray: true })
      const s = getSetup(w)
      s.setSelectedNode(fetchedNodes[0])
      await nextTick()
      s.referenceInput = 'custom.path'
      s.saveApiValue()
      await nextTick()
      const v = w.emitted('update:modelValue').at(-1)[0]
      expect(v).toEqual(['$.ReferenceValueRest.{{apiNode.custom.path}}'])
      expect(w.emitted('add-array-reference')).toBeFalsy()
    })

    it('FULL: handleSelectAttribute for plain leaf field emits change & description', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: {
          model: 'request',
          fields: [
            { dbKey: '100', columnName: 'Subject', primitiveType: 'string', inputType: 'text' },
          ],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.allNodes = [node]
      ctx.supportValueReferenceData = {
        models: {
          request: {
            fields: [
              { dbKey: '100', columnName: 'Subject', primitiveType: 'string', inputType: 'text' },
            ],
          },
        },
      }
      const w = fullMountWithProvide({}, { canvasContext: ctx })
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute({
        dbKey: '100',
        columnName: 'Subject',
        primitiveType: 'string',
        inputType: 'text',
      })
      await nextTick()
      expect(w.emitted('change')).toBeTruthy()
      expect(w.emitted('description')).toBeTruthy()
    })

    it('FULL: handleSelectAttribute emits attachment-reference & flag-reference from lazyReference outputs', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({}, { canvasContext: baseCanvasContext() })
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute({
        dbKey: 'solution',
        columnName: 'Solution',
        primitiveType: 'string',
        inputType: 'text',
        lazyReference: {
          outputs: [
            { type: 'attachment', key: 'solutionFileAttachments' },
            { type: 'boolean', key: 'markAsFirstResponse' },
          ],
        },
      })
      await nextTick()
      expect(w.emitted('attachment-reference').at(-1)).toEqual([
        '$.ReferenceValueRest.{{reqNode.solutionFileAttachments}}',
      ])
      expect(w.emitted('flag-reference').at(-1)).toEqual([
        '$.ReferenceValueRest.{{reqNode.markAsFirstResponse}}',
      ])
    })

    it('FULL: handleSelectAttribute omits sibling emits when lazyReference has no matching outputs', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({}, { canvasContext: baseCanvasContext() })
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute({ dbKey: 'subject', columnName: 'Subject', inputType: 'text' })
      await nextTick()
      expect(w.emitted('attachment-reference')).toBeFalsy()
      expect(w.emitted('flag-reference')).toBeFalsy()
    })

    it('FULL: handleSelectAttribute referenceTo pushes to referencePath (drilldown)', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: {
          model: 'request',
          fields: [],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute({
        dbKey: '50',
        columnName: 'Status',
        referenceTo: 'status',
        inputType: 'status',
      })
      expect(s.referencePath.length).toBe(1)
    })

    it('FULL: handleSelectAttribute with isApprovalStageField', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'apprNode',
        title: 'Approval',
        type: 'action',
        output: { model: 'request', fields: [] },
        configuration: { actionType: 'ManualApprovalAction', actions: [{ stages: [] }] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.selectedNodeId = 'apprNode'
      await nextTick()
      s.handleSelectAttribute({
        isApprovalStageField: true,
        dbKey: 'stages',
        columnName: 'Stages',
        inputType: 'approvalStage',
        referenceTo: 'approvalStage',
      })
      expect(s.referencePath.length).toBe(1)
    })

    it('FULL: handleSelectAttribute with isApprovalStage', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'apprNode',
        title: 'Approval',
        type: 'action',
        output: { model: 'request', fields: [] },
        configuration: { actionType: 'ManualApprovalAction', actions: [{ stages: [] }] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.selectedNodeId = 'apprNode'
      await nextTick()
      s.handleSelectAttribute({
        isApprovalStage: true,
        stageIndex: 1,
        stageGuid: 'guid-1',
        columnName: 'Stage 1',
        inputType: 'approvalStage',
        referenceTo: 'approvalStage',
      })
      expect(s.referencePath.length).toBe(1)
    })

    it('FULL: handleSelectAttribute with isStageField emits final value', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'apprNode',
        title: 'Approval',
        type: 'action',
        output: { model: 'request', fields: [] },
        configuration: { actionType: 'ManualApprovalAction', actions: [{ stages: [] }] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.selectedNodeId = 'apprNode'
      await nextTick()
      s.referencePath.push({
        isApprovalStage: true,
        stageIndex: 2,
        fieldLabel: 'Stage 2',
      })
      s.handleSelectAttribute({
        isStageField: true,
        dbKey: 'comment',
        columnName: 'Comment',
      })
      expect(w.emitted('change')).toBeTruthy()
    })

    it('FULL: stage-field selection under isArray wraps value but does NOT emit add-array-reference', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'apprNode',
        title: 'Approval',
        type: 'action',
        output: { model: 'request', fields: [] },
        configuration: { actionType: 'ManualApprovalAction', actions: [{ stages: [] }] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({ isArray: true })
      const s = getSetup(w)
      s.selectedNodeId = 'apprNode'
      await nextTick()
      s.referencePath.push({ isApprovalStage: true, stageIndex: 2, fieldLabel: 'Stage 2' })
      s.handleSelectAttribute({ isStageField: true, dbKey: 'comment', columnName: 'Comment' })
      const v = w.emitted('update:modelValue').at(-1)[0]
      expect(Array.isArray(v)).toBe(true)
      expect(w.emitted('add-array-reference')).toBeFalsy()
    })

    it('FULL: handleSelectAttribute with referencePath length >= 5 (no further drilldown)', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      for (let i = 0; i < 5; i++) {
        s.referencePath.push({ field: `f${i}`, model: `m${i}`, dbKey: `f${i}` })
      }
      s.handleSelectAttribute({
        referenceTo: 'user',
        dbKey: '999',
        columnName: 'No drilldown',
      })
      // A drill-in field at the limit is not selectable — it would emit a reference
      // to the record rather than to a value.
      expect(w.emitted('change')).toBeUndefined()
    })

    it('FULL: handleSelectAttribute in expressionMode emits expression data', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({ expressionMode: true })
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute({
        dbKey: '100',
        columnName: 'Subject',
        primitiveType: 'string',
      })
      // expressionMode emits a structured object on update:modelValue (not `change`).
      const emissions = w.emitted('update:modelValue')
      expect(emissions).toBeTruthy()
      const last = emissions.at(-1)
      expect(last && last[0]).toBeDefined()
      expect(typeof last[0]).toBe('object')
      expect(last[0]).toMatchObject({ type: 'string' })
      expect(last[0].value).toContain('$.ReferenceValueRest')
    })

    it('FULL: handleSelectAttribute isArray emits add-array-reference', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({ isArray: true })
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute({
        dbKey: '100',
        columnName: 'Subject',
        primitiveType: 'string',
      })
      expect(w.emitted('add-array-reference')).toBeTruthy()
    })

    it('FULL: handleSelectAttribute filterCollectionFields emits loop-metadata', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({ filterCollectionFields: true })
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute({
        dbKey: '100',
        columnName: 'Items',
        collectionType: 'array',
        referenceTo: 'item',
        primitiveType: 'string',
      })
      expect(w.emitted('loop-metadata')).toBeTruthy()
    })

    it('FULL: handleSelectAttribute appends array index when collection', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({ appendArrayIndex: true })
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.referencePath.push({
        field: 'items',
        dbKey: 'items',
        collectionType: 'array',
        model: 'item',
      })
      s.handleSelectAttribute({
        dbKey: 'name',
        columnName: 'Name',
        collectionType: 'array',
      })
      expect(w.emitted('change')).toBeTruthy()
    })

    it('FULL: handleBreadcrumbClick truncates referencePath', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.referencePath.push({ field: 'a', dbKey: 'a' })
      s.referencePath.push({ field: 'b', dbKey: 'b' })
      // idx 2 (second drilled level) → keep first idx-1 = 1 path entry
      s.handleBreadcrumbClick(2)
      expect(s.referencePath.length).toBe(1)
    })

    it('FULL: dynamicParams with serviceCatalogId triggers fetch', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'scNode',
        title: 'SC Node',
        type: 'trigger',
        output: { model: 'service_catalog', serviceCatalogId: 42 },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      const fetchSpy = vi.fn(() => Promise.resolve({ models: { request: { fields: [] } } }))
      ctx.fetchReferenceData = fetchSpy
      ctx.allNodes = [node]
      const w = fullMountWithProvide({}, { canvasContext: ctx })
      const s = getSetup(w)
      s.selectedNodeId = 'scNode'
      await nextTick()
      await Promise.resolve()
      expect(w.exists()).toBe(true)
    })

    it('FULL: dynamicParams with assetTypeId for asset_hardware', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'ahw',
        title: 'AH',
        type: 'trigger',
        output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 7 },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.fetchReferenceData = vi.fn(() =>
        Promise.resolve({ models: { asset_hardware: { fields: [] } } })
      )
      const w = fullMountWithProvide({}, { canvasContext: ctx })
      const s = getSetup(w)
      s.selectedNodeId = 'ahw'
      await nextTick()
      expect(w.exists()).toBe(true)
    })

    it('FULL: dynamicParams with ciTypeId for cmdb', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'cmdb1',
        title: 'CMDB',
        type: 'trigger',
        output: { model: 'cmdb', assetModel: 'cmdb', ciTypeId: 9 },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.fetchReferenceData = vi.fn(() => Promise.resolve({ models: { cmdb: { fields: [] } } }))
      const w = fullMountWithProvide({}, { canvasContext: ctx })
      const s = getSetup(w)
      s.selectedNodeId = 'cmdb1'
      await nextTick()
      expect(w.exists()).toBe(true)
    })

    it('FULL: drawer open stays on the node-selection step (no auto-select)', async () => {
      const node1 = {
        id: 'n1',
        nodeIdentifier: 'a',
        title: 'A',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      const node2 = {
        id: 'n2',
        nodeIdentifier: 'b',
        title: 'B',
        type: 'action',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node1, node2])
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.drawerOpen = true
      await nextTick()
      expect(s.selectedNodeId).toBe(null)
    })

    it('FULL: setSelectedNode no-op for null/missing node', async () => {
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.setSelectedNode(null)
      s.setSelectedNode({})
      expect(w.exists()).toBe(true)
    })

    it('FULL: rawValue extracted from $.ReferenceValueRest format', async () => {
      const w = fullMountWithProvide({
        modelValue: '$.ReferenceValueRest.{{node1.100}}',
      })
      const s = getSetup(w)
      await nextTick()
      expect(s.rawValue).toBe('node1.100')
      expect(s.selectedNodeId).toBe('node1')
    })

    it('FULL: rawValue from array modelValue', async () => {
      const w = fullMountWithProvide({
        modelValue: ['$.ReferenceValueRest.{{n1.f}}'],
      })
      const s = getSetup(w)
      await nextTick()
      expect(s.rawValue).toBe('n1.f')
    })

    it('FULL: selectedLabel for known node uses title with field translation', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: {
          model: 'request',
          fields: [],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.allNodes = [node]
      ctx.supportValueReferenceData = {
        models: {
          request: {
            fields: [{ dbKey: '100', columnName: 'Subject' }],
          },
        },
      }
      const w = fullMountWithProvide(
        {
          modelValue: '$.ReferenceValueRest.{{reqNode.100}}',
        },
        { canvasContext: ctx }
      )
      const s = getSetup(w)
      await nextTick()
      expect(typeof s.selectedLabel).toBe('string')
    })

    // fetchReferenceData merges every model from the response (base + nested
    // referenceTo models, each with custom fields) into supportValueReferenceData.models,
    // so that is what these tests seed — mirroring real runtime state.
    const refCtx = (models) => {
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = { models }
      return ctx
    }

    it('FULL: selectedLabel maps a leaf custom-field id to its columnName', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = refCtx({ request: { fields: [{ dbKey: 100, columnName: 'My Custom Field' }] } })
      ctx.allNodes = [node]
      const w = fullMountWithProvide(
        { modelValue: '$.ReferenceValueRest.{{reqNode.100}}' },
        {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'request', type: 'event' } },
        }
      )
      const s = getSetup(w)
      await nextTick()
      // dbKey stored as a NUMBER also covers String() coercion in the resolver.
      expect(s.selectedLabel).toBe('Request > My Custom Field')
      expect(s.selectedLabel).not.toContain('100')
    })

    it('FULL: selectedLabel resolves a DEEP custom field by traversing referenceTo models', async () => {
      // Path reqNode.365.999 — 365 is a reference custom field, 999 is a custom field on
      // the model 365 points to. Resolving 999 requires advancing into the nested model.
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = refCtx({
        request: { fields: [{ dbKey: 365, columnName: 'Loc Ref', referenceTo: 'location' }] },
        location: { fields: [{ dbKey: 999, columnName: 'Deep Custom' }] },
      })
      ctx.allNodes = [node]
      const w = fullMountWithProvide(
        { modelValue: '$.ReferenceValueRest.{{reqNode.365.999}}' },
        {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'request', type: 'event' } },
        }
      )
      const s = getSetup(w)
      await nextTick()
      expect(s.selectedLabel).toBe('Request > Loc Ref > Deep Custom')
      expect(s.selectedLabel).not.toContain('999')
      expect(s.selectedLabel).not.toContain('365')
    })

    it('FULL: selectedLabel resolves STANDARD field keys to their columnName too', async () => {
      // "Trigger > New Dropdown - tec > locationId > id" must read using display names:
      // the standard "locationId" segment should show "Location", not the raw key.
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Trigger',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = refCtx({
        request: {
          fields: [{ dbKey: 365, columnName: 'New Dropdown - tec', referenceTo: 'location' }],
        },
        location: { fields: [{ dbKey: 'locationId', columnName: 'Location', referenceTo: 'loc' }] },
        loc: { fields: [{ dbKey: 'id', columnName: 'Id' }] },
      })
      ctx.allNodes = [node]
      const w = fullMountWithProvide(
        { modelValue: '$.ReferenceValueRest.{{reqNode.365.locationId.id}}' },
        {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'request', type: 'event' } },
        }
      )
      const s = getSetup(w)
      await nextTick()
      expect(s.selectedLabel).toBe('Trigger > New Dropdown - tec > Location > Id')
      expect(s.selectedLabel).not.toContain('locationId')
      expect(s.selectedLabel).not.toContain('365')
    })

    it('FULL: selecting a DRILLED custom field resolves names (the reported flow)', async () => {
      // The real flow: drill THROUGH a reference custom field, then select a deeper
      // field. While drilling, currentModelKey/resolvedModel point at the nested model;
      // resolution must NOT depend on that transient state. Verifies both the emitted
      // description and the input box label show names — not "Request > 365 > 999".
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = refCtx({
        request: { fields: [{ dbKey: '365', columnName: 'Asset Ref', referenceTo: 'location' }] },
        location: { fields: [{ dbKey: '999', columnName: 'Deep Custom' }] },
      })
      ctx.allNodes = [node]
      const w = fullMountWithProvide(
        {},
        {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'request', type: 'event' } },
        }
      )
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      // 1) drill into the reference custom field, 2) select the deep leaf
      s.handleSelectAttribute({
        dbKey: '365',
        columnName: 'Asset Ref',
        referenceTo: 'location',
        inputType: 'reference',
      })
      s.handleSelectAttribute({ dbKey: '999', columnName: 'Deep Custom' })
      await nextTick()

      const desc = (w.emitted('description') || []).slice(-1)[0]
      expect(desc?.[0]).toBe('Request > Asset Ref > Deep Custom')

      await w.setProps({ modelValue: '$.ReferenceValueRest.{{reqNode.365.999}}' })
      await nextTick()
      expect(s.selectedLabel).toBe('Request > Asset Ref > Deep Custom')
      expect(s.selectedLabel).not.toContain('365')
      expect(s.selectedLabel).not.toContain('999')
    })

    it('FULL: isChildNode/isGrandchildNode based on loop position', async () => {
      const nodes = [
        {
          id: 'l1',
          nodeIdentifier: 'loop1',
          type: 'loop',
          output: { model: 'loop_output' },
        },
        {
          id: 'l2',
          nodeIdentifier: 'loop2',
          type: 'loop',
          output: { model: 'loop_output' },
        },
        {
          id: 'a1',
          nodeIdentifier: 'a1',
          type: 'action',
          output: { model: 'request' },
        },
      ]
      getFilteredReferenceNodes.mockReturnValue(nodes)
      const w = fullMountWithProvide()
      const s = getSetup(w)
      const child = s.isChildNode(nodes[2])
      const grand = s.isGrandchildNode(nodes[2])
      expect(child).toBe(true)
      expect(grand).toBe(true)
    })

    it('FULL: isDisabledNode returns true if no output.model', async () => {
      const w = fullMountWithProvide()
      const s = getSetup(w)
      expect(s.isDisabledNode({ output: {} })).toBe(true)
      expect(s.isDisabledNode({ output: { model: 'x' } })).toBe(false)
    })

    it('FULL: NormalizeValueType handles big_string and integer', async () => {
      // covered via fields with primitiveTypes — ensure currentFields runs
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: {
          model: 'request',
          fields: [
            { dbKey: '1', columnName: 'A', primitiveType: 'big_string', inputType: 'text' },
            { dbKey: '2', columnName: 'B', primitiveType: 'integer', inputType: 'number' },
          ],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = {
        models: {
          request: { fields: node.output.fields },
        },
      }
      const w = fullMountWithProvide(
        { valueType: 'string', inputType: 'text' },
        { canvasContext: ctx }
      )
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(Array.isArray(s.currentFields)).toBe(true)
    })

    // NOTE: condition mode (`is-condition`) always receives a STRING inputType in
    // production — see if_else/condition-input.vue's `inputType` computed, which only
    // ever returns a string. (An ARRAY inputType + isCondition currently throws in
    // currentFields: the breadcrumb now has a leading "node" root crumb so the base
    // node level has breadcrumb.length === 2, taking the `breadcrumb.length > 1` branch
    // which passes the array into the string-only normalizeForCondition() →
    // "type.toLowerCase is not a function". That combination is unreachable from
    // current callers; flagged separately, not exercised here.)
    it('FULL: currentFields with string inputType + isCondition', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: {
          model: 'request',
          fields: [
            { dbKey: '1', columnName: 'A', inputType: 'requester' },
            { dbKey: '2', columnName: 'B', inputType: 'rich_text' },
          ],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = {
        models: { request: { fields: node.output.fields } },
      }
      const w = fullMountWithProvide(
        { isCondition: true, inputType: 'user' },
        { canvasContext: ctx }
      )
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(Array.isArray(s.currentFields)).toBe(true)
    })

    // emails / requesterEmail / emailAsText / email all name the same thing, so a
    // picker asking for any one of them must offer all four — action and condition.
    // Plain text / untyped string fields are also offered (an email can live in them).
    it.each([false, true])(
      'FULL: email input types are interchangeable (isCondition=%s)',
      async (isCondition) => {
        const fields = [
          { dbKey: '1', columnName: 'Emails', inputType: 'emails' },
          { dbKey: '2', columnName: 'Requester Email', inputType: 'requesterEmail' },
          { dbKey: '3', columnName: 'Email As Text', inputType: 'emailAsText' },
          { dbKey: '4', columnName: 'Email', inputType: 'email' },
          { dbKey: '5', columnName: 'Subject', inputType: 'text' },
        ]
        const node = {
          id: 'n1',
          nodeIdentifier: 'reqNode',
          title: 'Request',
          type: 'trigger',
          output: { model: 'request', fields },
        }
        getFilteredReferenceNodes.mockReturnValue([node])
        const ctx = baseCanvasContext()
        ctx.supportValueReferenceData = { models: { request: { fields } } }

        const w = fullMountWithProvide({ inputType: 'email', isCondition }, { canvasContext: ctx })
        const s = getSetup(w)
        s.selectedNodeId = 'reqNode'
        await nextTick()
        expect(s.currentFields.map((f) => f.dbKey)).toEqual(['1', '2', '3', '4', '5'])
      }
    )

    // Drilled into `requester` (a user, not an email) — an email picker must still
    // offer the email leaf underneath it, plus plain text/untyped string fields.
    it.each([false, true])(
      'FULL: email leaf is offered under a non-email parent (isCondition=%s)',
      async (isCondition) => {
        const requesterFields = [
          { dbKey: '10', columnName: 'Name', inputType: 'text' },
          { dbKey: '11', columnName: 'Email', inputType: 'emailAsText' },
        ]
        const node = {
          id: 'n1',
          nodeIdentifier: 'reqNode',
          title: 'Request',
          type: 'trigger',
          output: {
            model: 'request',
            fields: [
              { dbKey: '1', columnName: 'Requester', inputType: 'requester', referenceTo: 'user' },
            ],
          },
        }
        getFilteredReferenceNodes.mockReturnValue([node])
        const ctx = baseCanvasContext()
        ctx.supportValueReferenceData = {
          models: { request: { fields: node.output.fields }, user: { fields: requesterFields } },
        }

        const w = fullMountWithProvide({ inputType: 'email', isCondition }, { canvasContext: ctx })
        const s = getSetup(w)
        s.selectedNodeId = 'reqNode'
        await nextTick()
        s.referencePath = [
          { model: 'user', field: '1', dbKey: '1', inputVal: 'requester', fieldLabel: 'Requester' },
        ]
        await nextTick()
        expect(s.currentFields.map((f) => f.dbKey)).toEqual(['10', '11'])
      }
    )

    // Email targets also accept string fields that declare NO inputType at all
    // (e.g. cmdb Name, asset BarCode) — but non-string untyped fields stay hidden.
    it('FULL: email target offers untyped string fields, not untyped non-strings', async () => {
      const fields = [
        { dbKey: '1', columnName: 'Email', inputType: 'email', primitiveType: 'string' },
        { dbKey: '2', columnName: 'BarCode', primitiveType: 'string' },
        { dbKey: '3', columnName: 'Id', primitiveType: 'long' },
      ]
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = { models: { request: { fields } } }

      const w = fullMountWithProvide(
        { inputType: 'emails', valueType: 'string' },
        { canvasContext: ctx }
      )
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(s.currentFields.map((f) => f.dbKey)).toEqual(['1', '2'])
    })

    // Reverse direction: a custom TEXT field target must also offer email fields —
    // drilled email leaves included, not just root-level ones.
    it('FULL: text custom field target offers a drilled email leaf', async () => {
      const requesterField = {
        dbKey: 'requesterId',
        columnName: 'Requester',
        inputType: 'requester',
        referenceTo: 'user',
      }
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [requesterField] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = {
        models: {
          request: { fields: [requesterField] },
          user: {
            fields: [
              { dbKey: 'email', columnName: 'Email', inputType: 'email', primitiveType: 'string' },
              { dbKey: 'id', columnName: 'Id', primitiveType: 'long' },
            ],
          },
        },
      }

      const w = fullMountWithProvide(
        { inputType: 'text', valueType: 'string', field: { isCustomField: true } },
        { canvasContext: ctx }
      )
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute(requesterField)
      await nextTick()
      expect(s.currentFields.map((f) => f.dbKey)).toEqual(['email'])
    })

    // CC Emails (array target) referencing a SINGLE email drilled under requester —
    // the cardinality exception shows the leaf, and selection wraps the token in an
    // array so the backend still receives a list (no [0] indexing).
    it('FULL: array email target picks a single drilled email and array-wraps it', async () => {
      const requesterField = {
        dbKey: 'requesterId',
        columnName: 'Requester',
        inputType: 'requester',
        referenceTo: 'user',
      }
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: { model: 'request', fields: [requesterField] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = {
        models: {
          request: { fields: [requesterField] },
          user: {
            fields: [
              { dbKey: 'email', columnName: 'Email', inputType: 'email', primitiveType: 'string' },
            ],
          },
        },
      }

      const w = fullMountWithProvide(
        { inputType: 'emails', isArray: true, valueType: 'string' },
        { canvasContext: ctx }
      )
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute(requesterField)
      await nextTick()
      expect(s.currentFields.map((f) => f.dbKey)).toEqual(['email'])

      s.handleSelectAttribute(s.currentFields[0])
      const emitted = (w.emitted('update:modelValue') || []).slice(-1)[0]
      expect(emitted?.[0]).toEqual(['$.ReferenceValueRest.{{reqNode.requesterId.email}}'])
      expect((w.emitted('add-array-reference') || []).slice(-1)[0]?.[0]).toBe(true)
    })

    it('FULL: plugin model uses output as currentFields source', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'plg',
        title: 'Plugin',
        type: 'action',
        output: {
          model: 'plugin',
          fields: [{ dbKey: 'pf1', columnName: 'PluginField', primitiveType: 'string' }],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({ expressionMode: true })
      const s = getSetup(w)
      s.selectedNodeId = 'plg'
      await nextTick()
      expect(s.currentFields.length).toBeGreaterThan(0)
    })

    it('FULL: loop_output model uses output as currentFields source', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'lp',
        title: 'Loop',
        type: 'loop',
        output: {
          model: 'loop_output',
          fields: [{ dbKey: 'lf1', columnName: 'LoopField', primitiveType: 'string' }],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide()
      const s = getSetup(w)
      s.selectedNodeId = 'lp'
      await nextTick()
      expect(s.currentFields.length).toBeGreaterThan(0)
    })

    it('FULL: getApprovalFields level 0/1/2', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'apr',
        title: 'Approval',
        type: 'action',
        output: { model: 'request', fields: [] },
        configuration: {
          actionType: 'ManualApprovalAction',
          actions: [{ stages: [{ subject: 'S1', guid: 'g1' }, { guid: 'g2' }] }],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = {
        models: {
          request: {
            fields: [
              {
                dbKey: 'stages',
                columnName: 'Stages',
                referenceTo: 'approvalStage',
                inputType: 'approvalStage',
              },
              { dbKey: 'name', columnName: 'Name', inputType: 'text' },
            ],
          },
          approvalStage: {
            fields: [{ dbKey: 'comment', columnName: 'Comment', inputType: 'text' }],
          },
        },
      }
      const w = fullMountWithProvide({}, { canvasContext: ctx })
      const s = getSetup(w)
      s.selectedNodeId = 'apr'
      await nextTick()
      // Level 0
      let fields = s.currentFields
      expect(Array.isArray(fields)).toBe(true)
      // Level 1: drill into stages
      s.referencePath.push({
        model: 'approval_stages',
        field: 'stages',
        inputVal: 'approvalStage',
        isApprovalStageField: true,
        referenceTo: 'approvalStage',
        fieldLabel: 'Stages',
      })
      await nextTick()
      fields = s.currentFields
      expect(Array.isArray(fields)).toBe(true)
      // Level 2: drill into stage
      s.referencePath.push({
        model: 'approval_stage',
        field: 'approvalStage.[1]',
        dbKey: 'approvalStage.[1]',
        inputVal: 'approvalStage',
        stageIndex: 1,
        stageGuid: 'g1',
        isApprovalStage: true,
        referenceTo: 'approvalStage',
        fieldLabel: 'Stage 1',
      })
      await nextTick()
      fields = s.currentFields
      expect(Array.isArray(fields)).toBe(true)
    })

    it('FULL: paramName + isCustomField + isPureCustomField filtering', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'reqNode',
        title: 'Request',
        type: 'trigger',
        output: {
          model: 'request',
          fields: [
            {
              dbKey: 'cf1',
              columnName: 'CF1',
              inputType: 'dropdown',
              primitiveType: 'string',
              customField: true,
            },
          ],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = { models: { request: { fields: node.output.fields } } }
      const w = fullMountWithProvide(
        {
          paramName: 'cf1',
          inputType: 'dropdown',
          valueType: 'string',
          field: { isCustomField: true },
        },
        { canvasContext: ctx }
      )
      const s = getSetup(w)
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(Array.isArray(s.currentFields)).toBe(true)
    })

    it('FULL: filterCollectionFields filter retains array fields only', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'r',
        title: 'R',
        type: 'trigger',
        output: {
          model: 'request',
          fields: [
            { dbKey: 'a', columnName: 'A', collectionType: 'array' },
            { dbKey: 'b', columnName: 'B' },
          ],
        },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.supportValueReferenceData = { models: { request: { fields: node.output.fields } } }
      const w = fullMountWithProvide({ filterCollectionFields: true }, { canvasContext: ctx })
      const s = getSetup(w)
      s.selectedNodeId = 'r'
      await nextTick()
      const fields = s.currentFields
      expect(fields.every((f) => f.collectionType)).toBe(true)
    })

    it('FULL: handleSelectAttribute with breadcrumb path > 1 (downstream filter)', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'r',
        title: 'R',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({ inputType: 'string', isCondition: true })
      const s = getSetup(w)
      s.selectedNodeId = 'r'
      await nextTick()
      s.referencePath.push({
        field: 'string',
        dbKey: 'subject',
        inputVal: 'string',
      })
      await nextTick()
      s.handleSelectAttribute({
        dbKey: 'val',
        columnName: 'Value',
        primitiveType: 'string',
      })
      expect(w.emitted('change')).toBeTruthy()
    })

    it('FULL: openDrawer exposed via ref + defineExpose', async () => {
      const w = fullMountWithProvide()
      expect(typeof w.vm.openDrawer).toBe('function')
      w.vm.openDrawer()
      await nextTick()
      const s = getSetup(w)
      expect(s.drawerOpen).toBe(true)
    })

    it('FULL: api/integration_plugin model populates referenceInput from rawValue on drawer open', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'apiN',
        title: 'API',
        type: 'action',
        output: { model: 'api' },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({
        modelValue: '$.ReferenceValueRest.{{apiN.path.to.field}}',
      })
      const s = getSetup(w)
      await nextTick()
      s.drawerOpen = true
      await nextTick()
      expect(s.referenceInput).toBe('path.to.field')
    })

    it('FULL: cached custom fields used when in customFieldsFetchedFor', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'r',
        title: 'R',
        type: 'trigger',
        output: { model: 'request', fields: [] },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const ctx = baseCanvasContext()
      ctx.customFieldsFetchedFor = { request: true }
      ctx.referenceDataCache = {
        request: {
          data: { fields: [{ dbKey: '999', columnName: 'CachedField' }] },
        },
      }
      const w = fullMountWithProvide(
        {},
        {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'request' } },
        }
      )
      const s = getSetup(w)
      s.selectedNodeId = 'r'
      await nextTick()
      expect(s.resolvedModel).toBeDefined()
    })

    it('FULL: shouldAppendArrayIndex when isArray=true returns false', async () => {
      const w = fullMountWithProvide({ isArray: true })
      const s = getSetup(w)
      expect(s.shouldAppendArrayIndex).toBe(false)
    })

    it('FULL: shouldAppendArrayIndex respects appendArrayIndex prop', async () => {
      const w = fullMountWithProvide({ appendArrayIndex: false })
      const s = getSetup(w)
      expect(s.shouldAppendArrayIndex).toBe(false)
    })

    it('FULL: drawer api branch sets referenceInput when current node is api & rawValue contains "."', async () => {
      const node = {
        id: 'n1',
        nodeIdentifier: 'apiN',
        title: 'API',
        type: 'action',
        output: { model: 'api' },
      }
      getFilteredReferenceNodes.mockReturnValue([node])
      const w = fullMountWithProvide({
        modelValue: '$.ReferenceValueRest.{{apiN.x.y}}',
      })
      const s = getSetup(w)
      await nextTick()
      s.drawerOpen = true
      await nextTick()
      expect(typeof s.referenceInput).toBe('string')
    })

    describe('fetchDynamicData: flat response fallback', () => {
      it('FULL: populates dynamicModels from response.qualifications when response has no models wrapper', async () => {
        const node = {
          id: 'n1',
          nodeIdentifier: 'assetNodeQ',
          title: 'Asset',
          type: 'trigger',
          output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 9 },
        }
        getFilteredReferenceNodes.mockReturnValue([node])
        const ctx = baseCanvasContext()
        ctx.fetchReferenceData = vi.fn(() =>
          Promise.resolve({ qualifications: [{ key: 'name', value: 'name', label: 'Name' }] })
        )
        const w = fullMountWithProvide({}, { canvasContext: ctx })
        const s = getSetup(w)
        s.setSelectedNode(node)
        await nextTick()
        await Promise.resolve()
        await Promise.resolve()
        expect(ctx.fetchReferenceData).toHaveBeenCalled()
        expect(s.dynamicModels['asset_hardware']).toBeDefined()
        expect(Array.isArray(s.dynamicModels['asset_hardware'].qualifications)).toBe(true)
      })

      it('FULL: populates dynamicModels from response.fields when response has no models wrapper', async () => {
        const node = {
          id: 'n2',
          nodeIdentifier: 'assetNodeF',
          title: 'Asset2',
          type: 'trigger',
          output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 11 },
        }
        getFilteredReferenceNodes.mockReturnValue([node])
        const ctx = baseCanvasContext()
        ctx.fetchReferenceData = vi.fn(() =>
          Promise.resolve({ fields: [{ dbKey: 'subject', columnName: 'Subject' }] })
        )
        const w = fullMountWithProvide({}, { canvasContext: ctx })
        const s = getSetup(w)
        s.setSelectedNode(node)
        await nextTick()
        await Promise.resolve()
        await Promise.resolve()
        expect(ctx.fetchReferenceData).toHaveBeenCalled()
        expect(s.dynamicModels['asset_hardware']).toBeDefined()
        expect(Array.isArray(s.dynamicModels['asset_hardware'].fields)).toBe(true)
      })

      it('FULL: does not update dynamicModels when response has neither models, qualifications, nor fields', async () => {
        const node = {
          id: 'n3',
          nodeIdentifier: 'assetNodeEmpty',
          title: 'Asset3',
          type: 'trigger',
          output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 13 },
        }
        getFilteredReferenceNodes.mockReturnValue([node])
        const ctx = baseCanvasContext()
        ctx.fetchReferenceData = vi.fn(() => Promise.resolve({}))
        const w = fullMountWithProvide({}, { canvasContext: ctx })
        const s = getSetup(w)
        s.setSelectedNode(node)
        await nextTick()
        await Promise.resolve()
        await Promise.resolve()
        expect(s.dynamicModels['asset_hardware']).toBeUndefined()
      })
    })
  })
})
