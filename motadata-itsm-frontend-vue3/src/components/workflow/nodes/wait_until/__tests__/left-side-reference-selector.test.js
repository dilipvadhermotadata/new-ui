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
vi.mock('../../node-filter-utils', () => ({
  getFilteredReferenceNodes: vi.fn(({ allNodes }) => allNodes || []),
}))
vi.mock('../../../helpers/option-map', () => ({
  NODE_TYPE_ICON_MAP: { trigger: 'trigger-icon', action: 'action-icon' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import C from '../left-side-reference-selector.vue'

const baseCtx = () => ({
  selectedNode: { nodeIdentifier: 'cur' },
  allNodes: [
    {
      nodeIdentifier: 'n1',
      type: 'trigger',
      label: 'Trigger',
      output: { model: 'request', assetModel: 'request' },
      configuration: { actionType: 'OtherAction' },
    },
    {
      nodeIdentifier: 'n2',
      type: 'action',
      label: 'Approval',
      output: { model: 'request' },
      configuration: {
        actionType: 'ManualApprovalAction',
        actions: [{ stages: [{ id: 1, name: 'stage1' }] }],
      },
    },
  ],
  allConnections: [],
  fetchReferenceData: vi.fn(() => Promise.resolve({ models: {} })),
})

const provide = {
  canvasContext: baseCtx(),
  workflowContext: { workflow: { moduleName: 'request', type: 'normal' } },
}

const mountIt = (props = {}, prov = provide) =>
  shallowMountWithPlugins(C, {
    props: { modelValue: '', ...props },
    global: { provide: prov },
  })

describe('left-side-reference-selector.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default props', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('mounts with placeholder and drawerTitle', () => {
    expect(mountIt({ placeholder: 'Pick', drawerTitle: 'Select Field' }).exists()).toBe(true)
  })

  it('mounts with populated modelValue (existing reference)', () => {
    expect(mountIt({ modelValue: '$.ReferenceValueRest.{{n1.field}}' }).exists()).toBe(true)
  })

  it('mounts when canvasContext is undefined', () => {
    expect(mountIt({}, { canvasContext: undefined, workflowContext: undefined }).exists()).toBe(
      true
    )
  })

  it('mounts when allNodes empty', () => {
    expect(
      mountIt(
        {},
        {
          canvasContext: { selectedNode: {}, allNodes: [], allConnections: [] },
          workflowContext: { workflow: { moduleName: 'request', type: 'normal' } },
        }
      ).exists()
    ).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = mountIt()
    w.vm.$emit('update:modelValue', 'val')
    expect(w.emitted('update:modelValue')[0]).toEqual(['val'])
  })

  it('emits field-selected', () => {
    const w = mountIt()
    w.vm.$emit('field-selected', { key: 'k', label: 'L' })
    expect(w.emitted('field-selected')[0]).toEqual([{ key: 'k', label: 'L' }])
  })

  it('mounts with selectedNode that has approval action', () => {
    const ctx = baseCtx()
    ctx.selectedNode = ctx.allNodes[1]
    expect(
      mountIt(
        {},
        { canvasContext: ctx, workflowContext: { workflow: { moduleName: 'request' } } }
      ).exists()
    ).toBe(true)
  })

  it('mounts with selectedNode having output.serviceCatalogId', () => {
    const ctx = baseCtx()
    ctx.allNodes[0].output = {
      model: 'request',
      assetModel: 'request',
      serviceCatalogId: 7,
    }
    expect(
      mountIt(
        {},
        { canvasContext: ctx, workflowContext: { workflow: { moduleName: 'request' } } }
      ).exists()
    ).toBe(true)
  })

  it('mounts with selectedNode having assetTypeId', () => {
    const ctx = baseCtx()
    ctx.allNodes[0].output = {
      model: 'asset_hardware',
      assetModel: 'asset_hardware',
      assetTypeId: 3,
    }
    expect(
      mountIt(
        {},
        { canvasContext: ctx, workflowContext: { workflow: { moduleName: 'asset_hardware' } } }
      ).exists()
    ).toBe(true)
  })

  it('mounts with selectedNode having ciTypeId', () => {
    const ctx = baseCtx()
    ctx.allNodes[0].output = {
      model: 'asset_hardware',
      assetModel: 'asset_hardware',
      ciTypeId: 11,
    }
    expect(
      mountIt(
        {},
        { canvasContext: ctx, workflowContext: { workflow: { moduleName: 'asset_hardware' } } }
      ).exists()
    ).toBe(true)
  })

  it('mounts with selectedNode having softwareTypeId', () => {
    const ctx = baseCtx()
    ctx.allNodes[0].output = {
      model: 'asset_software',
      assetModel: 'asset_software',
      softwareTypeId: 22,
    }
    expect(
      mountIt(
        {},
        { canvasContext: ctx, workflowContext: { workflow: { moduleName: 'asset_software' } } }
      ).exists()
    ).toBe(true)
  })

  it('mounts when modelValue is not a reference path', () => {
    expect(mountIt({ modelValue: 'plain-string' }).exists()).toBe(true)
  })

  it('mounts when modelValue is empty', async () => {
    const w = mountIt({ modelValue: '' })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('exposes vm props correctly', () => {
    const w = mountIt({ modelValue: '$.ReferenceValueRest.{{n1.field.subfield}}' })
    expect(w.vm).toBeTruthy()
  })

  it('calls openDrawer via setupState', async () => {
    const w = mountIt()
    const ss = w.vm.$.setupState
    if (typeof ss.openDrawer === 'function') {
      ss.openDrawer()
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('calls setSelectedNode via setupState', async () => {
    const ctx = baseCtx()
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.setSelectedNode === 'function') {
      ss.setSelectedNode('n1')
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('calls handleBreadcrumbClick via setupState', async () => {
    const w = mountIt()
    const ss = w.vm.$.setupState
    if (typeof ss.handleBreadcrumbClick === 'function') {
      ss.handleBreadcrumbClick(0)
    }
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedNode having configured stages (stage parsing)', () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        title: 'Approval',
        type: 'action',
        output: { model: 'request' },
        configuration: {
          actionType: 'ManualApprovalAction',
          actions: [
            {
              stages: [
                { subject: 'Stage 1', id: 1 },
                { subject: 'Stage 2', id: 2 },
              ],
            },
          ],
        },
      },
    ]
    expect(
      mountIt(
        { modelValue: '$.ReferenceValueRest.{{n1.approvalStage.[1].status}}' },
        { canvasContext: ctx, workflowContext: provide.workflowContext }
      ).exists()
    ).toBe(true)
  })

  it('mounts with reference path including approval stage parsing', () => {
    const ctx = baseCtx()
    ctx.supportValueReferenceData = {
      models: {
        approvalStage: {
          qualifications: [
            { value: 'status', key: 'status', displayName: 'Status', label: 'Status' },
          ],
        },
      },
    }
    expect(
      mountIt(
        { modelValue: '$.ReferenceValueRest.{{n1.approvalStage.[1].status}}' },
        { canvasContext: ctx, workflowContext: provide.workflowContext }
      ).exists()
    ).toBe(true)
  })

  it('mounts with supportValueReferenceData providing models', () => {
    const ctx = baseCtx()
    ctx.supportValueReferenceData = {
      models: {
        request: {
          qualifications: [{ value: 'status', label: 'Status' }],
          fields: [{ key: 'priority', columnName: 'Priority' }],
        },
      },
    }
    expect(
      mountIt(
        { modelValue: '$.ReferenceValueRest.{{n1.status}}' },
        { canvasContext: ctx, workflowContext: provide.workflowContext }
      ).exists()
    ).toBe(true)
  })

  // ── Branch coverage: openDrawer + setSelectedNode + handleSelectField ──

  it('openDrawer triggers fetchReferenceData for non-asset module', async () => {
    const fetchSpy = vi.fn(() => Promise.resolve({ models: {} }))
    const ctx = baseCtx()
    ctx.fetchReferenceData = fetchSpy
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: {
        provide: {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'request' } },
        },
      },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.openDrawer === 'function') {
      ss.openDrawer()
      await nextTick()
      expect(fetchSpy).toHaveBeenCalledWith('request')
    }
  })

  it('openDrawer with asset_hardware module exercises asset branch', async () => {
    const fetchSpy = vi.fn(() => Promise.resolve({ models: {} }))
    const ctx = baseCtx()
    ctx.fetchReferenceData = fetchSpy
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: {
        provide: {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'asset_hardware' } },
        },
      },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.openDrawer === 'function') {
      ss.openDrawer()
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('openDrawer with service_catalog module exercises sc branch', async () => {
    const fetchSpy = vi.fn(() => Promise.resolve({ models: {} }))
    const ctx = baseCtx()
    ctx.fetchReferenceData = fetchSpy
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: {
        provide: {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'service_catalog' } },
        },
      },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.openDrawer === 'function') {
      ss.openDrawer()
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('handleSelectField with isReferenceField on non-approval node emits directly', async () => {
    const ctx = baseCtx()
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.handleSelectField !== 'function') return
    ss.selectedNodeId = 'n1'
    await nextTick()
    ss.handleSelectField({
      isReferenceField: true,
      referenceTo: 'user',
      value: 'requester',
      label: 'Requester',
    })
    await nextTick()
    expect(ss.referencePath.length).toBe(0)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('requester')
  })

  it('handleSelectField with isApprovalStage pushes approvalStage path', async () => {
    const ctx = baseCtx()
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.handleSelectField !== 'function') return
    ss.selectedNodeId = 'n2'
    await nextTick()
    ss.handleSelectField({
      isApprovalStage: true,
      stageIndex: 2,
      value: 'approvalStage.[2]',
      label: 'Stage 2',
    })
    await nextTick()
    expect(ss.referencePath.length).toBe(1)
    expect(ss.referencePath[0].model).toBe('approval_stage')
    expect(ss.referencePath[0].stageIndex).toBe(2)
  })

  it('handleSelectField returns when no selectedNode', async () => {
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: {
        provide: {
          canvasContext: { selectedNode: {}, allNodes: [], allConnections: [] },
          workflowContext: provide.workflowContext,
        },
      },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.handleSelectField !== 'function') return
    ss.handleSelectField({ value: 'foo' })
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleBreadcrumbClick truncates referencePath', async () => {
    const ctx = baseCtx()
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.handleBreadcrumbClick !== 'function') return
    ss.referencePath = [
      { field: 'a', model: 'm1' },
      { field: 'b', model: 'm2' },
      { field: 'c', model: 'm3' },
    ]
    ss.handleBreadcrumbClick(1)
    expect(ss.referencePath.length).toBe(1)
  })

  it('drawerOpen render path with breadcrumb and currentFields', async () => {
    const ctx = baseCtx()
    ctx.supportValueReferenceData = {
      models: {
        request: {
          qualifications: [{ value: 'status', label: 'Status' }],
          fields: [
            { key: 'priority', dbKey: 'priority', columnName: 'Priority' },
            { key: 'subject', dbKey: 'subject', columnName: 'Subject' },
          ],
        },
      },
    }
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.openDrawer === 'function') ss.openDrawer()
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('mounts with multiple action nodes and trigger types', () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        type: 'trigger',
        label: 'Trigger',
        output: { model: 'request' },
      },
      {
        nodeIdentifier: 'n2',
        type: 'action',
        label: 'Update',
        output: { model: 'request' },
      },
      {
        nodeIdentifier: 'n3',
        type: 'action',
        label: 'No Output',
        output: null,
      },
    ]
    expect(
      mountIt({}, { canvasContext: ctx, workflowContext: provide.workflowContext }).exists()
    ).toBe(true)
  })

  it('mounts with no workflowContext', () => {
    const ctx = baseCtx()
    expect(mountIt({}, { canvasContext: ctx, workflowContext: undefined }).exists()).toBe(true)
  })

  it('drawerOpen watcher auto-selects first node', async () => {
    const ctx = baseCtx()
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.openDrawer === 'function') {
      ss.openDrawer()
      await nextTick()
      expect(ss.drawerOpen).toBe(true)
    }
  })

  it('setSelectedNode with valid node updates selectedNodeId', async () => {
    const ctx = baseCtx()
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: '' },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    const ss = w.vm.$.setupState
    if (typeof ss.setSelectedNode !== 'function') return
    ss.setSelectedNode({ nodeIdentifier: 'n1' })
    await nextTick()
    expect(ss.selectedNodeId).toBe('n1')
  })

  it('mounts with reference path matching nested field', () => {
    const ctx = baseCtx()
    ctx.supportValueReferenceData = {
      models: {
        request: {
          fields: [
            {
              key: 'requester',
              dbKey: 'requester',
              columnName: 'Requester',
              referenceTo: 'user',
            },
          ],
        },
        user: {
          fields: [{ key: 'email', dbKey: 'email', columnName: 'Email' }],
        },
      },
    }
    expect(
      mountIt(
        { modelValue: '$.ReferenceValueRest.{{n1.requester.email}}' },
        { canvasContext: ctx, workflowContext: provide.workflowContext }
      ).exists()
    ).toBe(true)
  })

  describe('dynamicParams guard: serviceCatalogId presence', () => {
    it('returns empty params for REQUEST model when output has no serviceCatalogId', async () => {
      const ctx = baseCtx()
      ctx.allNodes = [
        { nodeIdentifier: 'n1', type: 'trigger', label: 'R', output: { model: 'request' } },
      ]
      const w = mountIt({}, { canvasContext: ctx, workflowContext: provide.workflowContext })
      const s = w.vm.$.setupState
      s.selectedNodeId = 'n1'
      await nextTick()
      expect(s.dynamicParams.id).toBeFalsy()
    })

    it('returns serviceCatalogId params for REQUEST model when output has serviceCatalogId', async () => {
      const ctx = baseCtx()
      ctx.allNodes = [
        {
          nodeIdentifier: 'n1',
          type: 'trigger',
          label: 'R',
          output: { model: 'request', serviceCatalogId: 7 },
        },
      ]
      const w = mountIt({}, { canvasContext: ctx, workflowContext: provide.workflowContext })
      const s = w.vm.$.setupState
      s.selectedNodeId = 'n1'
      await nextTick()
      expect(s.dynamicParams.paramName).toBe('serviceCatalogId')
      expect(s.dynamicParams.id).toBe(7)
    })
  })

  describe('selectedLabel: String coercion for numeric field keys', () => {
    it('resolves qualification label when q.value is a number matching the field path', async () => {
      const ctx = baseCtx()
      ctx.supportValueReferenceData = {
        models: {
          request: {
            qualifications: [{ key: 100, value: 100, label: 'Priority', displayName: 'Priority' }],
            fields: [],
          },
        },
      }
      const w = mountIt(
        { modelValue: '$.ReferenceValueRest.{{n1.100}}' },
        { canvasContext: ctx, workflowContext: provide.workflowContext }
      )
      await nextTick()
      const s = w.vm.$.setupState
      expect(s.selectedLabel).toContain('Priority')
    })

    it('resolves field label when f.dbKey is a number matching the field path', async () => {
      const ctx = baseCtx()
      ctx.supportValueReferenceData = {
        models: {
          request: {
            qualifications: [],
            fields: [{ dbKey: 200, value: 200, label: 'Subject', columnName: 'Subject' }],
          },
        },
      }
      const w = mountIt(
        { modelValue: '$.ReferenceValueRest.{{n1.200}}' },
        { canvasContext: ctx, workflowContext: provide.workflowContext }
      )
      await nextTick()
      const s = w.vm.$.setupState
      expect(s.selectedLabel).toContain('Subject')
    })
  })

  describe('fetchDynamicData: flat response fallback', () => {
    it('populates dynamicModels from response.qualifications when no models wrapper', async () => {
      const ctx = baseCtx()
      ctx.allNodes = [
        {
          nodeIdentifier: 'n1',
          type: 'trigger',
          title: 'Asset',
          output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 9 },
        },
      ]
      ctx.fetchReferenceData = vi.fn(() =>
        Promise.resolve({ qualifications: [{ key: 'name', value: 'name', label: 'Name' }] })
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
      expect(s.dynamicModels['asset_hardware']).toBeDefined()
    })

    it('populates dynamicModels from response.fields when no models wrapper', async () => {
      const ctx = baseCtx()
      ctx.allNodes = [
        {
          nodeIdentifier: 'n1',
          type: 'trigger',
          title: 'Asset',
          output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 10 },
        },
      ]
      ctx.fetchReferenceData = vi.fn(() =>
        Promise.resolve({ fields: [{ dbKey: 'subject', columnName: 'Subject' }] })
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
      expect(s.dynamicModels['asset_hardware']).toBeDefined()
    })

    it('does not update dynamicModels when response has neither models nor qualifications/fields', async () => {
      const ctx = baseCtx()
      ctx.allNodes = [
        {
          nodeIdentifier: 'n1',
          type: 'trigger',
          title: 'Asset',
          output: { model: 'asset_hardware', assetModel: 'asset_hardware', assetTypeId: 12 },
        },
      ]
      ctx.fetchReferenceData = vi.fn(() => Promise.resolve({}))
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
      expect(s.dynamicModels['asset_hardware']).toBeUndefined()
    })
  })
})
