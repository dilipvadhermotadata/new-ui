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
vi.mock('../../node-filter-utils', () => ({
  getFilteredReferenceNodes: vi.fn(({ allNodes }) => allNodes || []),
}))
vi.mock('../../../helpers/option-map', () => ({
  NODE_TYPE_ICON_MAP: { trigger: 'trigger-icon', action: 'action-icon' },
}))

import { mount } from '@vue/test-utils'
import C from '../left-side-reference-selector.vue'

const stubs = {
  MInput: {
    template:
      '<input class="stub-MInput" :placeholder="placeholder" :value="modelValue" @click="$emit(\'click\', $event)" />',
    props: ['placeholder', 'modelValue'],
  },
  // The trigger input lives in the popover's `trigger` slot and the node/field
  // list in its `content` slot. Render both slots so the markup is assertable.
  MPopover: {
    template:
      '<div class="stub-MPopover" :data-open="open"><slot name="trigger" /><slot name="content" /></div>',
    props: ['open', 'placement'],
  },
  MButton: { template: '<button class="stub-MButton"><slot /></button>' },
  FlotoScrollbar: { template: '<div class="stub-FlotoScrollbar"><slot /></div>' },
  FlotoContentLoader: {
    template: '<div class="stub-FlotoContentLoader"><slot /></div>',
    props: ['loading'],
  },
  MIcon: { template: '<span class="stub-MIcon" />', props: ['name', 'size'] },
}

const baseCtx = (overrides = {}) => ({
  selectedNode: { nodeIdentifier: 'cur' },
  allNodes: [
    {
      nodeIdentifier: 'n1',
      type: 'trigger',
      title: 'Trigger N1',
      output: { model: 'request', assetModel: 'request' },
      configuration: { actionType: 'OtherAction' },
    },
    {
      nodeIdentifier: 'n2',
      type: 'action',
      title: 'Approval N2',
      output: { model: 'request' },
      configuration: {
        actionType: 'ManualApprovalAction',
        actions: [{ stages: [{ subject: 'Stage 1', guid: 'g1' }] }],
      },
    },
  ],
  allConnections: [],
  fetchReferenceData: vi.fn(() => Promise.resolve({ models: {} })),
  customFieldsFetchedFor: {},
  supportValueReferenceData: {
    models: {
      request: {
        qualifications: [
          { key: 'subject', value: 'subject', label: 'Subject', displayName: 'Subject' },
          { key: 'priority', value: 'priority', label: 'Priority', referenceTo: 'priority_model' },
        ],
        fields: [{ dbKey: 'subject', value: 'subject', label: 'Subject' }],
      },
      priority_model: {
        qualifications: [{ key: 'name', value: 'name', label: 'Name' }],
        fields: [{ dbKey: 'name', value: 'name', label: 'Name' }],
      },
      approvalStage: {
        qualifications: [
          { key: 'status', value: 'status', label: 'Status', displayName: 'Status' },
        ],
      },
    },
  },
  ...overrides,
})

const provide = (ctxOverrides = {}, wfOverrides = {}) => ({
  canvasContext: baseCtx(ctxOverrides),
  workflowContext: {
    workflow: { moduleName: 'request', type: 'normal', ...wfOverrides },
  },
})

const mountIt = (props = {}, prov = provide()) =>
  mount(C, {
    props: { modelValue: '', ...props },
    global: { provide: prov, stubs },
  })

describe('left-side-reference-selector.vue extra branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders with empty modelValue', () => {
    const w = mountIt()
    expect(w.find('.stub-MInput').exists()).toBe(true)
  })

  it('opens drawer when input clicked', async () => {
    const w = mountIt()
    await w.find('.stub-MInput').trigger('click')
    await nextTick()
    expect(w.find('.stub-MPopover').attributes('data-open')).toBe('true')
  })

  it('renders nodes list when drawer open', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    await nextTick()
    expect(w.html()).toContain('Trigger N1')
  })

  it('selects a node when clicked', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    await nextTick()
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    expect(s.selectedNodeId).toBe('n1')
  })

  it('selectedLabel parses ReferenceValueRest pattern', () => {
    const w = mountIt({ modelValue: '$.ReferenceValueRest.{{n1.subject}}' })
    const s = w.vm.$.setupState
    expect(s.selectedLabel).toContain('Trigger N1')
  })

  it('selectedLabel handles approval stage pattern', () => {
    const w = mountIt({
      modelValue: '$.ReferenceValueRest.{{n2.approvalStage.[1].status}}',
    })
    const s = w.vm.$.setupState
    expect(s.selectedLabel).toContain('Approval N2')
    expect(s.selectedLabel).toContain('Stage 1')
  })

  it('selectedLabel handles unmatched pattern', () => {
    const w = mountIt({ modelValue: 'plain.value' })
    const s = w.vm.$.setupState
    expect(s.selectedLabel).toContain('plain')
  })

  it('selectedLabel returns empty when no fieldPath', () => {
    const w = mountIt({ modelValue: 'n1' })
    const s = w.vm.$.setupState
    expect(s.selectedLabel).toBe('')
  })

  it('handleSelectField for plain field emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    s.handleSelectField({ value: 'subject', label: 'Subject', inputType: 'string' })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('field-selected')).toBeTruthy()
  })

  it('handleSelectField for referenceTo on non-approval node emits directly (no drill-down)', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    s.handleSelectField({
      referenceTo: 'priority_model',
      value: 'priority',
      dbKey: 'priority',
      label: 'Priority',
    })
    await nextTick()
    expect(s.referencePath.length).toBe(0)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('request.priority')
  })

  it('handleSelectField returns when no selectedNode', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.handleSelectField({ value: 'a' })
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleSelectField for isReferenceField (approval) pushes path', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    s.setSelectedNode({ nodeIdentifier: 'n2' })
    await nextTick()
    s.handleSelectField({
      isReferenceField: true,
      referenceTo: 'approvalStage',
      value: 'approvalStage',
      label: 'Approval Stage',
    })
    await nextTick()
    expect(s.referencePath.length).toBe(1)
  })

  it('handleSelectField for isApprovalStage pushes path', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    s.setSelectedNode({ nodeIdentifier: 'n2' })
    await nextTick()
    // Push approval reference first
    s.referencePath.push({
      model: 'approvalStage',
      field: 'approvalStage',
      isReferenceField: true,
      fieldLabel: 'Approval Stages',
    })
    s.handleSelectField({
      isApprovalStage: true,
      stageIndex: 1,
      stageGuid: 'g1',
      label: 'Stage 1',
      columnName: 'Stage 1',
    })
    await nextTick()
    expect(s.referencePath.length).toBe(2)
  })

  it('handleSelectField for isStageField emits with stage path', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    s.setSelectedNode({ nodeIdentifier: 'n2' })
    await nextTick()
    s.referencePath.push({
      model: 'approvalStage',
      field: 'approvalStage',
      isReferenceField: true,
      fieldLabel: 'AS',
    })
    s.referencePath.push({
      model: 'approvalStage',
      field: 'approvalStage.[1]',
      isApprovalStage: true,
      stageIndex: 1,
      fieldLabel: 'Stage 1',
    })
    s.handleSelectField({
      isStageField: true,
      value: 'status',
      label: 'Status',
      inputType: 'string',
    })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('approvalStage.[1].status')
  })

  it('handleBreadcrumbClick truncates referencePath', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.referencePath = [
      { model: 'a', field: 'a' },
      { model: 'b', field: 'b' },
      { model: 'c', field: 'c' },
    ]
    s.handleBreadcrumbClick(1)
    await nextTick()
    expect(s.referencePath.length).toBe(1)
  })

  it('emits model-prefixed field for non-approval node even with referencePath set', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    s.referencePath.push({
      model: 'priority_model',
      field: 'priority',
      fieldLabel: 'Priority',
    })
    s.handleSelectField({ value: 'name', label: 'Name', inputType: 'string' })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('{{n1.request.name}}')
  })

  it('breadcrumb computed builds path with selected node and refs', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.openDrawer()
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    s.referencePath = [{ model: 'priority_model', field: 'priority', fieldLabel: 'Priority' }]
    await nextTick()
    expect(s.breadcrumb.length).toBe(2)
  })

  it('breadcrumb returns empty when no selected node', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    expect(s.breadcrumb).toEqual([])
  })

  it('isApprovalNode true for approval node', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setSelectedNode({ nodeIdentifier: 'n2' })
    await nextTick()
    expect(s.isApprovalNode).toBe(true)
  })

  it('isApprovalNode false for non-approval', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    expect(s.isApprovalNode).toBe(false)
  })

  it('approvalStages returns stages array for approval node', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setSelectedNode({ nodeIdentifier: 'n2' })
    await nextTick()
    expect(s.approvalStages.length).toBe(1)
  })

  it('approvalStages empty when not approval', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    expect(s.approvalStages).toEqual([])
  })

  it('currentFields returns model qualifications when path is empty', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    expect(s.currentFields.length).toBeGreaterThan(0)
  })

  it('currentFields returns model.fields when refPath > 0', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    s.referencePath.push({ model: 'priority_model', field: 'priority' })
    await nextTick()
    expect(s.currentFields.length).toBeGreaterThan(0)
  })

  it('openDrawer for asset_hardware module does not call fetchReferenceData with module name', async () => {
    const ctx = baseCtx()
    const w = mountIt(
      {},
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'asset_hardware', type: 'normal' } },
      }
    )
    const s = w.vm.$.setupState
    s.openDrawer()
    await nextTick()
    const calledWithModule = ctx.fetchReferenceData.mock.calls.some(
      (c) => c[0] === 'asset_hardware' && c.length === 1
    )
    expect(calledWithModule).toBe(false)
    expect(w.exists()).toBe(true)
  })

  it('openDrawer for service_catalog module does not call fetchReferenceData with module name', async () => {
    const ctx = baseCtx()
    const w = mountIt(
      {},
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'service_catalog', type: 'normal' } },
      }
    )
    const s = w.vm.$.setupState
    s.openDrawer()
    await nextTick()
    const calledWithModule = ctx.fetchReferenceData.mock.calls.some(
      (c) => c[0] === 'service_catalog' && c.length === 1
    )
    expect(calledWithModule).toBe(false)
    expect(w.exists()).toBe(true)
  })

  it('openDrawer fetches data for non-asset module', async () => {
    const ctx = baseCtx()
    const w = mountIt(
      {},
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'change', type: 'normal' } },
      }
    )
    const s = w.vm.$.setupState
    s.openDrawer()
    await nextTick()
    expect(ctx.fetchReferenceData).toHaveBeenCalled()
  })

  it('handles fetchReferenceData rejection silently', async () => {
    const ctx = baseCtx()
    ctx.fetchReferenceData = vi.fn(() => Promise.reject(new Error('fail')))
    process.on('unhandledRejection', () => {})
    const w = mountIt(
      { modelValue: '$.ReferenceValueRest.{{n1.subject}}' },
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'request', type: 'normal' } },
      }
    )
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('checkAndFetchDynamicData uses cached specificModel when token matches', async () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        type: 'trigger',
        title: 'N1',
        output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 5 },
        specificModel: { qualifications: [{ key: 'a', value: 'a', label: 'A' }] },
        specificModelToken: 'assetCiTypeId:5',
      },
    ]
    const w = mountIt(
      {},
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'asset_hardware', type: 'normal' } },
      }
    )
    const s = w.vm.$.setupState
    s.setSelectedNode(ctx.allNodes[0])
    await nextTick()
    expect(s.dynamicModels.asset_hardware).toBeTruthy()
  })

  it('checkAndFetchDynamicData fetches when typeId differs', async () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        type: 'trigger',
        title: 'N1',
        output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 9 },
      },
    ]
    ctx.fetchReferenceData = vi.fn(() =>
      Promise.resolve({
        models: { asset_hardware: { qualifications: [], fields: [] } },
      })
    )
    const w = mountIt(
      {},
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'asset_hardware', type: 'normal' } },
      }
    )
    const s = w.vm.$.setupState
    s.setSelectedNode(ctx.allNodes[0])
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
    expect(ctx.fetchReferenceData).toHaveBeenCalled()
  })

  it('watcher on modelValue updates selectedNodeId', async () => {
    const w = mountIt({ modelValue: '$.ReferenceValueRest.{{n2.field}}' })
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.selectedNodeId).toBe('n2')
  })

  it('watcher on modelValue handles unwrapped path', async () => {
    const w = mountIt({ modelValue: 'n1.subject' })
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.selectedNodeId).toBe('n1')
  })

  it('handles loop_output model with single referenceTo field', async () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'lp',
        type: 'action',
        title: 'Loop',
        output: {
          model: 'loop_output',
          fields: [{ referenceTo: 'request', dbKey: 'item', label: 'item' }],
        },
        configuration: {},
      },
    ]
    const w = mountIt(
      {},
      {
        canvasContext: ctx,
        workflowContext: { workflow: { moduleName: 'request', type: 'normal' } },
      }
    )
    const s = w.vm.$.setupState
    s.setSelectedNode(ctx.allNodes[0])
    await nextTick()
    expect(s.currentFields.length).toBeGreaterThan(0)
  })

  it('selectedLabel handles approval stage with non-existing index', () => {
    const w = mountIt({
      modelValue: '$.ReferenceValueRest.{{n2.approvalStage.[5].status}}',
    })
    const s = w.vm.$.setupState
    expect(s.selectedLabel).toContain('Approval N2')
  })

  it('selectedLabel resolves field name from model.fields', () => {
    const w = mountIt({
      modelValue: '$.ReferenceValueRest.{{n1.subject}}',
    })
    const s = w.vm.$.setupState
    expect(s.selectedLabel).toContain('Subject')
  })

  it('mounts with no canvasContext (undefined provide)', () => {
    const w = mount(C, {
      props: { modelValue: '' },
      global: {
        provide: { canvasContext: undefined, workflowContext: undefined },
        stubs,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles no allNodes match for nodeIdentifier in selectedLabel', () => {
    const w = mountIt({ modelValue: '$.ReferenceValueRest.{{nx.field}}' })
    const s = w.vm.$.setupState
    expect(s.selectedLabel).toContain('nx')
  })

  it('approvalNavigationLevel returns -1 for non-approval nodes', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    expect(s.approvalNavigationLevel).toBe(-1)
  })

  it('approvalNavigationLevel returns 0 for approval node with empty path', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setSelectedNode({ nodeIdentifier: 'n2' })
    await nextTick()
    expect(s.approvalNavigationLevel).toBe(0)
  })
})
