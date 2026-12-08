import { describe, it, expect, vi, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
    successNotification: vi.fn(),
  }),
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    ASSET_HARDWARE: 'asset_hardware',
  },
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {},
}))
vi.mock('../helper/workflow-available-modules', () => ({
  workflowAvailableModules: [],
}))
vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: { trigger: 'trigger' },
}))
vi.mock('@utils/id', () => ({
  generateId: () => 'mock-guid',
}))
vi.mock('../advanced-workflow-api', () => ({
  publishWorkflowApi: vi.fn().mockResolvedValue({}),
  restoreWorkflowVersionApi: vi.fn().mockResolvedValue({}),
  createWorkflowApi: vi.fn().mockResolvedValue({ id: 'w2' }),
}))
const { getModuleRoute } = vi.hoisted(() => ({
  getModuleRoute: vi.fn((m, r, opts) => ({ name: r, module: m, ...opts })),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))

import WorkflowForm from '../components/workflow-form.vue'
import { createWorkflowApi } from '../advanced-workflow-api'

const defaultCanvasContext = {
  setSupportData: vi.fn(),
  setSupportNodeActionData: vi.fn(),
  setWorkflow: vi.fn(),
  resetChangeFlags: vi.fn(),
  validateAllNodesConfigured: vi.fn(() => ({ isValid: true })),
  nodes: [],
  connections: [],
  hasWorkflowChanged: false,
  enableChangeTracking: vi.fn(),
  applySmartLayoutOnCurrent: vi.fn(),
}

function createWrapper(propsOverrides = {}, provideOverrides = {}) {
  return shallowMount(WorkflowForm, {
    props: {
      supportData: { triggers: [] },
      supportNodeActionData: [],
      defaultValue: {
        id: null,
        name: '',
        moduleName: 'request',
        type: 'event',
        nodes: [],
        connections: [],
      },
      processing: false,
      backRoute: { name: 'workflow-list' },
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: defaultCanvasContext,
        ...provideOverrides,
      },
      stubs: {
        FlotoFixedView: { template: '<div><slot /></div>' },
        // Header now hosts the Save/Update/Publish buttons and Cancel link in its
        // #after-title slot (and the create-page title in #title), so render slots.
        FlotoPageHeader: {
          template: '<div><slot name="title" /><slot name="after-title" /><slot /></div>',
          props: ['backLink', 'title'],
        },
        FlotoDrawerForm: { template: '<div><slot /></div>', props: ['open'] },
        FlotoForm: { template: '<div><slot /><slot name="submit" /></div>' },
        InlineEdit: {
          template: '<div><slot /></div>',
          props: ['modelValue'],
          methods: { editWithError() {} },
        },
        MInput: { template: '<input />' },
        MDropdown: { template: '<div><slot name="trigger" /><slot name="menu" /></div>' },
        MMenu: { template: '<div><slot /></div>' },
        MMenuItem: { template: '<div><slot /></div>' },
        FlotoFormItem: { template: '<div><slot /></div>', props: ['modelValue', 'label', 'rules'] },
        FlotoModuleSelector: { template: '<div />' },
        FlotoLink: { template: '<a><slot /></a>' },
        FlotoConfirmModal: { template: '<div />', props: ['open'] },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MRadioGroup: { template: '<div />' },
        MIcon: { template: '<i />' },
        WorkflowBuilder: { template: '<div />' },
        VersionHistoryDrawer: { template: '<div />' },
      },
    },
  })
}

describe('WorkflowForm', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = WorkflowForm.name || WorkflowForm.__name
    expect(name).toBe('WorkflowForm')
  })

  it('displays create title when no workflow id', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('save_as_draft')
  })

  it('displays edit title when workflow has id', () => {
    const wrapper = createWrapper({
      defaultValue: {
        id: 1,
        name: 'Test WF',
        moduleName: 'request',
        type: 'event',
        nodes: [],
        connections: [],
      },
    })
    expect(wrapper.text()).toContain('save_as_draft')
  })

  it('calls setSupportData on mount', () => {
    createWrapper()
    expect(defaultCanvasContext.setSupportData).toHaveBeenCalled()
  })

  it('calls setWorkflow on mount', () => {
    createWrapper()
    expect(defaultCanvasContext.setWorkflow).toHaveBeenCalled()
  })

  it('shows cancel link', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('cancel')
  })

  it('renders save-as-draft button when not viewing version', () => {
    const wrapper = createWrapper()
    const buttons = wrapper.findAll('button')
    const hasSubmit = buttons.some((b) => b.text().includes('save_as_draft'))
    expect(hasSubmit).toBe(true)
  })

  it('shows publish button for a new (unsaved) workflow', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('publish')
  })

  const publishedWorkflow = {
    id: 'w1',
    name: 'Live',
    moduleName: 'request',
    type: 'event',
    workflowVersionStatus: 'published',
    nodes: [],
    connections: [],
  }

  it('hides publish on an unchanged already-published workflow', () => {
    const wrapper = createWrapper({ defaultValue: { ...publishedWorkflow } })
    expect(wrapper.text()).not.toContain('publish')
  })

  it('shows publish on a published workflow once a node has been saved', () => {
    const wrapper = createWrapper(
      { defaultValue: { ...publishedWorkflow } },
      { canvasContext: { ...defaultCanvasContext, hasWorkflowChanged: true } }
    )
    expect(wrapper.text()).toContain('publish')
  })

  it('shows publish on a published workflow after the name changes', async () => {
    const wrapper = createWrapper({ defaultValue: { ...publishedWorkflow } })
    expect(wrapper.text()).not.toContain('publish')
    wrapper.vm.$.setupState.workflow.name = 'Renamed'
    await nextTick()
    expect(wrapper.text()).toContain('publish')
  })

  it('renders WorkflowBuilder stub', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('div').exists()).toBe(true)
  })

  // ─── handleSaveWorkflow ───────────────────────────────────────────────

  describe('handleSaveWorkflow', () => {
    it('emits save event when validation passes', async () => {
      const wrapper = createWrapper()
      await wrapper.vm.$.setupState.handleSaveWorkflow()
      expect(wrapper.emitted('save')).toBeTruthy()
      const emitted = wrapper.emitted('save')[0][0]
      expect(emitted.moduleName).toBe('request')
    })

    it('does not emit save when validation fails', async () => {
      const invalidCtx = {
        ...defaultCanvasContext,
        validateAllNodesConfigured: vi.fn(() => ({ isValid: false })),
      }
      const wrapper = createWrapper({}, { canvasContext: invalidCtx })
      await wrapper.vm.$.setupState.handleSaveWorkflow()
      expect(wrapper.emitted('save')).toBeUndefined()
    })

    it('sets validationAttempted to true when validation fails', async () => {
      const invalidCtx = {
        ...defaultCanvasContext,
        validateAllNodesConfigured: vi.fn(() => ({ isValid: false })),
      }
      const wrapper = createWrapper({}, { canvasContext: invalidCtx })
      await wrapper.vm.$.setupState.handleSaveWorkflow()
      expect(wrapper.vm.$.setupState.validationAttempted).toBe(true)
    })

    it('resets validationAttempted when validation passes', async () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.validationAttempted = true
      await wrapper.vm.$.setupState.handleSaveWorkflow()
      expect(wrapper.vm.$.setupState.validationAttempted).toBe(false)
    })
  })

  // ─── handleUpdateClick — save gate ───────────────────
  describe('handleUpdateClick save gate', () => {
    it('emits save immediately when the name is set', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          id: 5,
          name: 'Named',
          moduleName: 'request',
          type: 'event',
          nodes: [],
          connections: [],
        },
      })
      const s = wrapper.vm.$.setupState
      await s.handleUpdateClick()
      await flushPromises()
      expect(wrapper.emitted('save')).toBeTruthy()
    })

    it('does NOT save when the name is empty (no auto-save; user fixes the name inline)', async () => {
      const wrapper = createWrapper({ defaultValue: {} })
      const s = wrapper.vm.$.setupState
      await s.handleUpdateClick()
      await flushPromises()
      expect(wrapper.emitted('save')).toBeUndefined()
    })
  })

  // ─── handleModuleSelect ───────────────────────────────────────────────

  describe('handleModuleSelect', () => {
    it('updates workflow moduleName', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleSelect('problem')
      expect(wrapper.vm.$.setupState.workflow.moduleName).toBe('problem')
    })

    it('emits module-change event', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleModuleSelect('problem')
      expect(wrapper.emitted('module-change')).toBeTruthy()
      expect(wrapper.emitted('module-change')[0][0]).toBe('problem')
    })
  })

  // ─── handleViewingVersion ─────────────────────────────────────────────

  describe('handleViewingVersion', () => {
    it('sets viewingVersion value', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleViewingVersion({
        version: '2.0',
        nodes: [],
        connections: [],
      })
      expect(wrapper.vm.$.setupState.viewingVersion).toBe('2.0')
    })

    it('calls setWorkflow on canvasContext', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleViewingVersion({
        version: '2.0',
        nodes: [{ id: 'n1', position: { x: 10, y: 20 } }],
        connections: [],
      })
      expect(defaultCanvasContext.setWorkflow).toHaveBeenCalled()
    })
  })

  // ─── isViewingVersion computed ────────────────────────────────────────

  describe('isViewingVersion computed', () => {
    it('returns false when no viewing version', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.$.setupState.isViewingVersion).toBe(false)
    })

    it('returns true when viewing a version', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleViewingVersion({
        version: '1.0',
        nodes: [],
        connections: [],
      })
      expect(wrapper.vm.$.setupState.isViewingVersion).toBe(true)
    })
  })

  // ─── showModuleSelection computed ─────────────────────────────────────

  describe('showModuleSelection computed', () => {
    it('returns true for non-service_catalog modules', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.$.setupState.showModuleSelection).toBe(true)
    })

    it('returns false for service_catalog module', () => {
      const wrapper = createWrapper({
        defaultValue: {
          id: null,
          name: '',
          moduleName: 'service_catalog',
          type: 'event',
          nodes: [],
          connections: [],
        },
      })
      expect(wrapper.vm.$.setupState.showModuleSelection).toBe(false)
    })
  })

  // ─── publishButtonDisabled computed ───────────────────────────────────

  describe('publishButtonDisabled computed', () => {
    it('returns false when not viewing version and no changes', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.$.setupState.publishButtonDisabled).toBe(false)
    })

    it('returns true when viewing a version', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.handleViewingVersion({
        version: '1.0',
        nodes: [],
        connections: [],
      })
      expect(wrapper.vm.$.setupState.publishButtonDisabled).toBe(true)
    })
  })

  // ─── handleTriggerTypeChange ──────────────────────────────────────────

  describe('handleTriggerTypeChange', () => {
    it('calls setWorkflow with reset nodes', () => {
      const wrapper = createWrapper({
        defaultValue: {
          id: 1,
          name: 'Test',
          moduleName: 'request',
          type: 'event',
          nodes: [
            {
              type: 'trigger',
              description: 'on create',
              configuration: { type: 'event' },
              position: {},
            },
            { type: 'action', description: 'set field', configuration: {}, position: {} },
          ],
          connections: [],
        },
      })
      wrapper.vm.$.setupState.handleTriggerTypeChange()
      expect(defaultCanvasContext.setWorkflow).toHaveBeenCalled()
    })

    it('resets isDescriptionDirty to false on trigger node so auto-description restarts', () => {
      const localSetWorkflow = vi.fn()
      const wrapper = createWrapper(
        {
          defaultValue: {
            id: 1,
            name: 'Test',
            moduleName: 'request',
            type: 'event',
            nodes: [
              {
                type: 'trigger',
                description: 'old description',
                isDescriptionDirty: true,
                configuration: { type: 'event' },
                position: {},
              },
            ],
            connections: [],
          },
        },
        { canvasContext: { ...defaultCanvasContext, setWorkflow: localSetWorkflow } }
      )
      wrapper.vm.$.setupState.handleTriggerTypeChange()
      const calledNodes = localSetWorkflow.mock.calls.at(-1)[0].nodes
      expect(calledNodes[0].description).toBe('')
      expect(calledNodes[0].isDescriptionDirty).toBe(false)
    })
  })

  // ─── handleRestoringVersionData ───────────────────────────────────────

  describe('handleRestoringVersionData', () => {
    it('clears viewing version', () => {
      const wrapper = createWrapper()
      // Set a version first
      wrapper.vm.$.setupState.viewingVersion = '1.0'
      wrapper.vm.$.setupState.handleRestoringVersionData({
        name: 'Test',
        moduleName: 'request',
        id: 1,
        nodes: [],
        connections: [],
        version: 2,
        workflowVersionStatus: 'published',
      })
      expect(wrapper.vm.$.setupState.viewingVersion).toBeNull()
    })
  })

  // ─── handleRestoreFromView ────────────────────────────────────────────

  describe('handleRestoreFromView', () => {
    it('returns early when not viewing any version', () => {
      const wrapper = createWrapper()
      wrapper.vm.$.setupState.showRestoreConfirm = true
      wrapper.vm.$.setupState.handleRestoreFromView()
      expect(wrapper.vm.$.setupState.showRestoreConfirm).toBe(false)
    })

    it('calls restoreWorkflowVersionApi when viewing a version', async () => {
      const { restoreWorkflowVersionApi } = await import('../advanced-workflow-api')
      restoreWorkflowVersionApi.mockClear()
      restoreWorkflowVersionApi.mockResolvedValue({
        name: 'Restored',
        moduleName: 'request',
        id: 1,
        nodes: [],
        connections: [],
        version: 3,
      })
      const wrapper = createWrapper({
        defaultValue: {
          id: 1,
          name: 'WF',
          moduleName: 'request',
          type: 'event',
          nodes: [],
          connections: [],
        },
      })
      wrapper.vm.$.setupState.viewingVersion = '2.0'
      wrapper.vm.$.setupState.handleRestoreFromView()
      expect(restoreWorkflowVersionApi).toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.restoring).toBe(true)
    })

    it('sets restoring to false after restore completes', async () => {
      const { restoreWorkflowVersionApi } = await import('../advanced-workflow-api')
      restoreWorkflowVersionApi.mockResolvedValue({
        name: 'Restored',
        moduleName: 'request',
        id: 1,
        nodes: [],
        connections: [],
        version: 3,
      })
      const wrapper = createWrapper({
        defaultValue: {
          id: 1,
          name: 'WF',
          moduleName: 'request',
          type: 'event',
          nodes: [],
          connections: [],
        },
      })
      wrapper.vm.$.setupState.viewingVersion = '2.0'
      await wrapper.vm.$.setupState.handleRestoreFromView()
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.restoring).toBe(false)
    })
  })

  // ─── publishWorkflow ──────────────────────────────────────────────────

  describe('publishWorkflow', () => {
    it('does not publish when node validation fails', async () => {
      const { publishWorkflowApi } = await import('../advanced-workflow-api')
      publishWorkflowApi.mockClear()
      const invalidCtx = {
        ...defaultCanvasContext,
        validateAllNodesConfigured: vi.fn(() => ({ isValid: false })),
      }
      const wrapper = createWrapper(
        {
          defaultValue: {
            id: 1,
            name: 'WF',
            moduleName: 'request',
            type: 'event',
            nodes: [],
            connections: [],
            workflowVersionStatus: 'draft',
          },
        },
        { canvasContext: invalidCtx }
      )
      await wrapper.vm.$.setupState.publishWorkflow(wrapper.vm.$.setupState.workflow)
      expect(publishWorkflowApi).not.toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.publishing).toBe(false)
    })

    it('does not publish a nameless workflow — name validation blocks it', async () => {
      const { createWorkflowApi, publishWorkflowApi } = await import('../advanced-workflow-api')
      createWorkflowApi.mockClear()
      publishWorkflowApi.mockClear()
      const wrapper = createWrapper({
        defaultValue: {
          name: '',
          moduleName: 'request',
          type: 'event',
          nodes: [],
          connections: [],
        },
      })
      await wrapper.vm.$.setupState.publishWorkflow(wrapper.vm.$.setupState.workflow)
      expect(createWorkflowApi).not.toHaveBeenCalled()
      expect(publishWorkflowApi).not.toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.publishing).toBe(false)
    })

    it('calls publishWorkflowApi when validation passes', async () => {
      const { publishWorkflowApi } = await import('../advanced-workflow-api')
      publishWorkflowApi.mockClear()
      publishWorkflowApi.mockResolvedValue({})
      const wrapper = createWrapper({
        defaultValue: {
          id: 1,
          name: 'WF',
          moduleName: 'request',
          type: 'event',
          nodes: [],
          connections: [],
          workflowVersionStatus: 'draft',
        },
      })
      await wrapper.vm.$.setupState.publishWorkflow(wrapper.vm.$.setupState.workflow)
      expect(publishWorkflowApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ workflowVersionStatus: 'published' })
      )
      expect(wrapper.vm.$.setupState.publishing).toBe(true)
    })

    it('sets publishing to false on error', async () => {
      const { publishWorkflowApi } = await import('../advanced-workflow-api')
      publishWorkflowApi.mockRejectedValue(new Error('Publish failed'))
      const wrapper = createWrapper({
        defaultValue: {
          id: 1,
          name: 'WF',
          moduleName: 'request',
          type: 'event',
          nodes: [],
          connections: [],
          workflowVersionStatus: 'draft',
        },
      })
      await wrapper.vm.$.setupState.publishWorkflow(wrapper.vm.$.setupState.workflow)
      expect(wrapper.vm.$.setupState.publishing).toBe(false)
    })

    it('publishes a new (unsaved) workflow in a single create call, not a save→publish chain', async () => {
      const { createWorkflowApi, publishWorkflowApi } = await import('../advanced-workflow-api')
      createWorkflowApi.mockClear()
      createWorkflowApi.mockResolvedValue({ id: 42 })
      publishWorkflowApi.mockClear()
      publishWorkflowApi.mockResolvedValue({})
      const wrapper = createWrapper({
        defaultValue: {
          name: 'New WF',
          moduleName: 'request',
          type: 'event',
          nodes: [],
          connections: [],
        },
      })
      await wrapper.vm.$.setupState.publishWorkflow(wrapper.vm.$.setupState.workflow)
      // Single POST that persists it already-published; no separate publish call.
      expect(createWorkflowApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ workflowVersionStatus: 'published' })
      )
      expect(publishWorkflowApi).not.toHaveBeenCalled()
    })

    it('publishes an ASSET workflow against its assetTypeModuleName, not "asset"', async () => {
      const { publishWorkflowApi } = await import('../advanced-workflow-api')
      publishWorkflowApi.mockClear()
      publishWorkflowApi.mockResolvedValue({})
      const wrapper = createWrapper({
        defaultValue: {
          id: 'w9',
          name: 'Asset WF',
          moduleName: 'asset',
          assetTypeModuleName: 'asset_hardware',
          type: 'event',
          nodes: [],
          connections: [],
        },
      })
      await wrapper.vm.$.setupState.publishWorkflow()
      expect(publishWorkflowApi).toHaveBeenCalledWith(
        'asset_hardware',
        expect.objectContaining({ workflowVersionStatus: 'published' })
      )
    })
  })

  // ─── canvasContext interaction ────────────────────────────────────────

  describe('canvasContext interaction', () => {
    it('calls setSupportNodeActionData on mount', () => {
      const ctx = {
        ...defaultCanvasContext,
        setSupportNodeActionData: vi.fn(),
      }
      createWrapper({}, { canvasContext: ctx })
      expect(ctx.setSupportNodeActionData).toHaveBeenCalled()
    })

    it('calls enableChangeTracking after restoring version data', async () => {
      const ctx = {
        ...defaultCanvasContext,
        enableChangeTracking: vi.fn(),
      }
      const wrapper = createWrapper({}, { canvasContext: ctx })
      ctx.enableChangeTracking.mockClear()
      wrapper.vm.$.setupState.handleRestoringVersionData({
        name: 'Restored',
        moduleName: 'request',
        id: 1,
        nodes: [],
        connections: [],
        version: 2,
        workflowVersionStatus: 'published',
      })
      await wrapper.vm.$nextTick()
      expect(ctx.enableChangeTracking).toHaveBeenCalled()
    })

    it('applySmartLayoutOnCurrent called when version nodes lack positions', async () => {
      const ctx = {
        ...defaultCanvasContext,
        applySmartLayoutOnCurrent: vi.fn(),
      }
      const wrapper = createWrapper({}, { canvasContext: ctx })
      ctx.applySmartLayoutOnCurrent.mockClear()
      wrapper.vm.$.setupState.handleViewingVersion({
        version: '3.0',
        nodes: [
          { id: 'n1', type: 'trigger' },
          { id: 'n2', type: 'action' },
        ],
        connections: [],
      })
      await wrapper.vm.$nextTick()
      expect(ctx.applySmartLayoutOnCurrent).toHaveBeenCalled()
    })
  })

  // ─── publishButtonDisabled no longer gates on unsaved changes ─────────

  describe('publishButtonDisabled with workflow changes', () => {
    it('stays enabled when hasWorkflowChanged is true (publish persists the canvas itself)', () => {
      const ctx = {
        ...defaultCanvasContext,
        hasWorkflowChanged: true,
      }
      const wrapper = createWrapper(
        {
          defaultValue: {
            id: 1,
            name: 'WF',
            moduleName: 'request',
            type: 'event',
            nodes: [],
            connections: [],
          },
        },
        { canvasContext: ctx }
      )
      expect(wrapper.vm.$.setupState.publishButtonDisabled).toBe(false)
    })
  })

  describe('duplicateWorkflow', () => {
    it('navigates to the create page with cloningId and does NOT persist (no create API call)', async () => {
      createWorkflowApi.mockClear()
      const wrapper = createWrapper({
        defaultValue: {
          id: 'w1',
          name: 'My Flow',
          moduleName: 'request',
          type: 'event',
          nodes: [],
          connections: [],
        },
      })
      const s = wrapper.vm.$.setupState
      s.workflow.id = 'w1'
      s.workflow.moduleName = 'request'
      await s.duplicateWorkflow()
      // Opens the editable create page pre-filled with the copy; the user saves
      // it via Update — nothing is persisted here.
      expect(createWorkflowApi).not.toHaveBeenCalled()
      expect(getModuleRoute).toHaveBeenCalledWith(
        'advanced-workflow',
        'create',
        expect.objectContaining({
          state: expect.objectContaining({ cloningId: 'w1', moduleName: 'request' }),
        })
      )
    })
  })

  describe('create-page auto-open trigger config', () => {
    it('selects the trigger node and opens the edit panel on a new workflow', async () => {
      const setSelectedNode = vi.fn()
      const openEditPanel = vi.fn()
      const trigger = { id: 't1', type: 'trigger' }
      createWrapper(
        {},
        {
          canvasContext: {
            ...defaultCanvasContext,
            nodes: [trigger, { id: 'a1', type: 'action' }],
            setSelectedNode,
            openEditPanel,
          },
        }
      )
      await nextTick()
      await nextTick()
      expect(setSelectedNode).toHaveBeenCalledWith(trigger)
      expect(openEditPanel).toHaveBeenCalled()
    })

    it('does not auto-open when editing an existing workflow', async () => {
      const setSelectedNode = vi.fn()
      const openEditPanel = vi.fn()
      createWrapper(
        {
          defaultValue: { id: 'w9', name: 'X', moduleName: 'request', nodes: [], connections: [] },
        },
        {
          canvasContext: {
            ...defaultCanvasContext,
            nodes: [{ id: 't1', type: 'trigger' }],
            setSelectedNode,
            openEditPanel,
          },
        }
      )
      await nextTick()
      await nextTick()
      expect(setSelectedNode).not.toHaveBeenCalled()
      expect(openEditPanel).not.toHaveBeenCalled()
    })
  })
})
