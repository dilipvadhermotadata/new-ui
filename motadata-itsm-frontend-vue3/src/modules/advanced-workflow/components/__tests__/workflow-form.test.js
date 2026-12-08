import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
    successNotification: vi.fn(),
    infoNotification: vi.fn(),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: () => ({}) }),
}))
vi.mock('../../advanced-workflow-api', () => ({
  publishWorkflowApi: vi.fn(() => Promise.resolve({})),
  restoreWorkflowVersionApi: vi.fn(() => Promise.resolve({})),
  deleteWorkflowApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({ getAssetTypeSystemName: vi.fn(() => '') }))
vi.mock('../../helper/workflow-available-modules', () => ({ workflowAvailableModules: [] }))

import WorkflowForm from '../workflow-form.vue'

function makeCanvas(over = {}) {
  return {
    validateAllNodesConfigured: vi.fn(() => ({ isValid: true })),
    setSupportData: vi.fn(),
    setSupportNodeActionData: vi.fn(),
    setWorkflow: vi.fn(),
    nodes: [],
    connections: [],
    setSelectedNode: vi.fn(),
    openEditPanel: vi.fn(),
    resetChangeFlags: vi.fn(),
    scrollNodeIntoView: vi.fn(),
    applySmartLayoutOnCurrent: vi.fn(),
    saveToHistory: vi.fn(),
    focusTrigger: vi.fn(),
    enableChangeTracking: vi.fn(),
    ...over,
  }
}

function mountForm({ defaultValue = {}, canvas = {} } = {}) {
  return mount(WorkflowForm, {
    props: {
      supportData: {},
      supportNodeActionData: [],
      defaultValue,
      backRoute: {},
      processing: false,
      periodicSupported: false,
    },
    global: {
      provide: { canvasContext: makeCanvas(canvas) },
      stubs: { WorkflowBuilder: true, VersionHistoryDrawer: true, InlineEdit: true },
    },
  })
}

const setup = (w) => w.vm.$.setupState

describe('workflow-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('header computeds (create vs edit)', () => {
    it('isCreatePage is true for a new workflow (no id, not a version)', () => {
      expect(setup(mountForm({ defaultValue: {} })).isCreatePage).toBe(true)
    })

    it('isCreatePage is false once the workflow has an id (edit page)', () => {
      expect(setup(mountForm({ defaultValue: { id: 'wf-1' } })).isCreatePage).toBe(false)
    })

    it('headerTitle shows the name on the edit page, falling back to Untitled', () => {
      expect(setup(mountForm({ defaultValue: { id: 'wf-1', name: 'My Flow' } })).headerTitle).toBe(
        'My Flow'
      )
      expect(setup(mountForm({ defaultValue: { id: 'wf-2' } })).headerTitle).toBe(
        'untitled_workflow'
      )
    })

    it('workflowNameProxy reads and writes workflow.name (bound to the inline title)', () => {
      const s = setup(mountForm({ defaultValue: { name: 'A' } }))
      expect(s.workflowNameProxy).toBe('A')
      s.workflowNameProxy = 'B'
      expect(s.workflow.name).toBe('B')
    })
  })

  // The Save/Update gate: name set → save immediately; empty → surface the inline error
  // WITHOUT saving (no auto-save when the name is committed).
  describe('handleUpdateClick save gate', () => {
    it('emits save immediately when the name is set', async () => {
      const w = mountForm({ defaultValue: { name: 'Named' } })
      await setup(w).handleUpdateClick()
      await flushPromises()
      expect(w.emitted('save')).toBeTruthy()
    })

    it('does NOT save when the name is empty (no auto-save; user fixes the name inline)', async () => {
      const w = mountForm({ defaultValue: {} })
      await setup(w).handleUpdateClick()
      await flushPromises()
      expect(w.emitted('save')).toBeFalsy()
    })

    it('does NOT save when node validation fails', async () => {
      const w = mountForm({
        defaultValue: { name: 'Named' },
        canvas: {
          validateAllNodesConfigured: vi.fn(() => ({ isValid: false, unconfiguredNodes: [] })),
        },
      })
      await setup(w).handleUpdateClick()
      await flushPromises()
      expect(w.emitted('save')).toBeFalsy()
    })
  })

  describe('asset type change (TFS_43169)', () => {
    const triggerNode = () => ({
      id: 't1',
      type: 'trigger',
      configuration: { assetModel: 'asset_hardware', assetTypeId: 5, triggers: [{ guid: 'g' }] },
    })

    it('resets the canvas to a fresh trigger when the asset type actually changes', () => {
      const setWorkflow = vi.fn()
      const w = mountForm({
        defaultValue: { moduleName: 'asset', assetTypeModuleName: 'asset_hardware' },
        canvas: { nodes: [triggerNode(), { id: 'a1', type: 'action' }], setWorkflow },
      })
      setWorkflow.mockClear() // ignore the buildCanvasData call on mount

      setup(w).handleAssetTypeChange('asset_software')

      expect(setWorkflow).toHaveBeenCalledTimes(1)
      const arg = setWorkflow.mock.calls[0][0]
      expect(arg.nodes).toHaveLength(1) // only the trigger survives — action removed
      expect(arg.nodes[0].type).toBe('trigger')
      expect(arg.connections).toEqual([])
      expect(arg.nodes[0].configuration.assetModel).toBe('asset_software') // carries the NEW type
      expect(arg.nodes[0].configuration.assetTypeId).toBeUndefined() // cleared
      expect(arg.nodes[0].isConfigured).toBe(false) // unconfigured → blocks Save
    })

    it('does NOT reset when the asset type is unchanged', () => {
      const setWorkflow = vi.fn()
      const w = mountForm({
        defaultValue: { moduleName: 'asset', assetTypeModuleName: 'asset_hardware' },
        canvas: { nodes: [triggerNode()], setWorkflow },
      })
      setWorkflow.mockClear()
      setup(w).handleAssetTypeChange('asset_hardware')
      expect(setWorkflow).not.toHaveBeenCalled()
    })

    it('re-emits asset-type-module-change so the parent reloads support data', () => {
      const w = mountForm({
        defaultValue: { moduleName: 'asset', assetTypeModuleName: 'asset_hardware' },
        canvas: { nodes: [triggerNode()] },
      })
      setup(w).handleAssetTypeChange('asset_software')
      expect(w.emitted('asset-type-module-change')?.[0]).toEqual(['asset_software'])
    })

    // The reset above only sticks if replacing defaultValue with the SAME moduleName does
    // NOT rebuild the canvas. On an asset-type change the parent (create.vue) reassigns
    // defaultWorkflow to a new object with the same moduleName; a deep moduleName watcher
    // used to re-fire buildCanvasData on that reassignment and re-inject the stale cloned
    // nodes, silently undoing the reset (the duplicate-flow bug).
    it('does NOT rebuild the canvas when defaultValue is replaced with the same moduleName', async () => {
      const setWorkflow = vi.fn()
      const w = mountForm({
        defaultValue: { moduleName: 'asset', assetTypeModuleName: 'asset_hardware', nodes: [] },
        canvas: { nodes: [triggerNode()], setWorkflow },
      })
      setWorkflow.mockClear() // ignore the buildCanvasData call on mount

      await w.setProps({
        defaultValue: {
          moduleName: 'asset',
          assetTypeModuleName: 'asset_software',
          nodes: [triggerNode(), { id: 'a1', type: 'action' }],
        },
      })

      expect(setWorkflow).not.toHaveBeenCalled()
    })

    it('DOES rebuild the canvas when the moduleName actually changes', async () => {
      const setWorkflow = vi.fn()
      const w = mountForm({
        defaultValue: { moduleName: 'asset', nodes: [triggerNode()] },
        canvas: { nodes: [triggerNode()], setWorkflow },
      })
      setWorkflow.mockClear()

      await w.setProps({ defaultValue: { moduleName: 'request', nodes: [triggerNode()] } })

      expect(setWorkflow).toHaveBeenCalledTimes(1)
    })
  })

  // Version view/restore: smart layout re-runs ONLY for old-UI versions (no newUiLayout
  // flag). A new-UI version (newUiLayout === true) keeps its saved node positions.
  // Either way the trigger is re-focused, and the flag is passed through to setWorkflow.
  describe('version view/restore newUiLayout gating', () => {
    const oldUiVersion = { version: '2.0', nodes: [], connections: [] } // no flag
    const newUiVersion = { version: '3.0', nodes: [], connections: [], newUiLayout: true }

    it('view: OLD-UI version (no flag) re-runs smart layout + focuses the trigger', async () => {
      const applySmartLayoutOnCurrent = vi.fn()
      const saveToHistory = vi.fn()
      const focusTrigger = vi.fn()
      const w = mountForm({ canvas: { applySmartLayoutOnCurrent, saveToHistory, focusTrigger } })
      setup(w).handleViewingVersion(oldUiVersion)
      await flushPromises()
      expect(applySmartLayoutOnCurrent).toHaveBeenCalledTimes(1)
      expect(saveToHistory).toHaveBeenCalledTimes(1)
      expect(focusTrigger).toHaveBeenCalledTimes(1)
    })

    it('view: NEW-UI version (flag true) keeps positions — no smart layout — but still focuses', async () => {
      const applySmartLayoutOnCurrent = vi.fn()
      const saveToHistory = vi.fn()
      const focusTrigger = vi.fn()
      const w = mountForm({ canvas: { applySmartLayoutOnCurrent, saveToHistory, focusTrigger } })
      setup(w).handleViewingVersion(newUiVersion)
      await flushPromises()
      expect(applySmartLayoutOnCurrent).not.toHaveBeenCalled()
      expect(saveToHistory).not.toHaveBeenCalled()
      expect(focusTrigger).toHaveBeenCalledTimes(1)
    })

    it('view: passes the newUiLayout flag through to setWorkflow', () => {
      const setWorkflow = vi.fn()
      const w = mountForm({ canvas: { setWorkflow } })
      setWorkflow.mockClear() // ignore the buildCanvasData call on mount
      setup(w).handleViewingVersion(newUiVersion)
      expect(setWorkflow).toHaveBeenCalledWith(expect.objectContaining({ newUiLayout: true }))
    })

    it('restore: OLD-UI version re-runs smart layout, focuses, and enables change tracking', async () => {
      const applySmartLayoutOnCurrent = vi.fn()
      const saveToHistory = vi.fn()
      const focusTrigger = vi.fn()
      const enableChangeTracking = vi.fn()
      const w = mountForm({
        canvas: { applySmartLayoutOnCurrent, saveToHistory, focusTrigger, enableChangeTracking },
      })
      setup(w).handleRestoringVersionData(oldUiVersion)
      await flushPromises()
      expect(applySmartLayoutOnCurrent).toHaveBeenCalledTimes(1)
      expect(saveToHistory).toHaveBeenCalledTimes(1)
      expect(focusTrigger).toHaveBeenCalledTimes(1)
      expect(enableChangeTracking).toHaveBeenCalledTimes(1)
    })

    it('restore: NEW-UI version skips smart layout but still focuses + enables change tracking', async () => {
      const applySmartLayoutOnCurrent = vi.fn()
      const saveToHistory = vi.fn()
      const focusTrigger = vi.fn()
      const enableChangeTracking = vi.fn()
      const w = mountForm({
        canvas: { applySmartLayoutOnCurrent, saveToHistory, focusTrigger, enableChangeTracking },
      })
      setup(w).handleRestoringVersionData(newUiVersion)
      await flushPromises()
      expect(applySmartLayoutOnCurrent).not.toHaveBeenCalled()
      expect(saveToHistory).not.toHaveBeenCalled()
      expect(focusTrigger).toHaveBeenCalledTimes(1)
      expect(enableChangeTracking).toHaveBeenCalledTimes(1)
    })
  })
})
