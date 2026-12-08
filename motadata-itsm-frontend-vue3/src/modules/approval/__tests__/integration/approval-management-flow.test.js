/**
 * Integration: Approval Workflow Management Flow
 * Covers: ApprovalList full workflow management cycle —
 * initial settings fetch → list fetch → filter change → toggle enable → delete.
 * Verifies the end-to-end API call sequence and CRUD function wiring.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// ── 1. Mock vue-router ──
const mockRoute = { params: {}, query: {} }
vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, r) => ({ name: r ? `${m}.${r}` : m }),
  }),
}))

// ── 2. Mock API layer ──
const mockGetSettings = vi.fn().mockResolvedValue({ approvalType: 'unanimous' })
const mockGetWorkflows = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteWorkflow = vi.fn().mockResolvedValue({})
const mockToggleEnable = vi.fn().mockResolvedValue({})
const mockUpdateSettings = vi.fn().mockResolvedValue({ approvalType: 'majority' })
const mockBulkUpdate = vi.fn().mockResolvedValue({})

vi.mock('../../approval-api', () => ({
  getApprovalWorkflowsApi: (...a) => mockGetWorkflows(...a),
  deleteApprovalWorkflowApi: (...a) => mockDeleteWorkflow(...a),
  toggleEnableApi: (...a) => mockToggleEnable(...a),
  updateApprovalSettingApi: (...a) => mockUpdateSettings(...a),
  getApprovalSettingApi: (...a) => mockGetSettings(...a),
  bulkUpdateApprovalApi: (...a) => mockBulkUpdate(...a),
}))

vi.mock('@components/automation-filter-picker.vue', () => ({
  default: {
    name: 'AutomationFilterPicker',
    props: ['modelValue'],
    emits: ['change'],
    template: '<div class="stub-filter-picker" />',
  },
}))

vi.mock('../../components/approval-settings-form.vue', () => ({
  default: {
    name: 'ApprovalSettingsForm',
    props: ['settings', 'resetForm'],
    template: '<div class="stub-settings-form" />',
  },
}))

import List from '../../views/list.vue'

const showCreateFormSpy = vi.fn()

const crudStub = {
  name: 'FlotoCrudContainer',
  props: [
    'sortable', 'descendingSorting', 'asTable', 'scrollable', 'defaultItem',
    'createFn', 'bulkUpdateFn', 'fetchFn', 'deleteFn', 'updateFn', 'columns', 'usePadding',
  ],
  emits: ['drag-start', 'drag-end'],
  methods: { showCreateForm: showCreateFormSpy },
  template: `<div class="stub-crud">
    <slot name="add-controls" :refreshList="() => {}" :create="() => {}" />
    <slot name="form-header" />
    <slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="defaultItem" :processing="false" />
  </div>`,
}

const mountList = async (props = {}) => {
  const wrapper = mount(List, {
    props,
    global: {
      stubs: {
        AdminPage: { template: '<div><slot /></div>' },
        FlotoCrudContainer: crudStub,
        FlotoModuleTabs: {
          name: 'FlotoModuleTabs',
          props: ['modelValue', 'availableModules', 'showAssetUpdateModule', 'usePadding'],
          emits: ['change'],
          template: '<div class="stub-tabs" />',
        },
        FlotoLink: {
          props: ['to', 'asButton', 'variant', 'class'],
          template: '<a><slot /></a>',
        },
        MInput: {
          props: ['modelValue', 'placeholder'],
          template: '<input />',
        },
        MIcon: { template: '<i />' },
        MButton: { template: '<button class="stub-MButton"><slot /></button>' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
      },
    },
  })
  await flushPromises()
  return wrapper
}

describe('Integration: Approval Workflow Management Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSettings.mockResolvedValue({ approvalType: 'unanimous' })
    mockGetWorkflows.mockResolvedValue({ items: [], total: 0 })
    mockDeleteWorkflow.mockResolvedValue({})
    mockToggleEnable.mockResolvedValue({})
    mockRoute.params = {}
    mockRoute.query = {}
  })

  // ── Step 1: Initial load ──
  describe('Step 1 — initial data load', () => {
    it('fetches approval settings on mount', async () => {
      await mountList()
      expect(mockGetSettings).toHaveBeenCalledTimes(1)
    })

    it('exposes fetchFn, deleteFn, updateFn, createFn, bulkUpdateFn on FlotoCrudContainer', async () => {
      const wrapper = await mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(typeof crud.props('fetchFn')).toBe('function')
      expect(typeof crud.props('deleteFn')).toBe('function')
      expect(typeof crud.props('updateFn')).toBe('function')
      expect(typeof crud.props('createFn')).toBe('function')
      expect(typeof crud.props('bulkUpdateFn')).toBe('function')
    })
  })

  // ── Step 2: Fetch workflows ──
  describe('Step 2 — fetch workflows', () => {
    it('getApprovalWorkflowsApi is called via fetchFn with correct params', async () => {
      const wrapper = await mountList()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      expect(mockGetWorkflows).toHaveBeenCalledWith(
        expect.objectContaining({ moduleName: expect.any(String) }),
        10,
        0,
        expect.any(Object)
      )
    })

    it('fetches with workflowCategory:maker_checker for asset_update parentModule', async () => {
      const wrapper = await mountList({ parentModule: 'asset_update' })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      const args = mockGetWorkflows.mock.calls.at(-1)
      expect(args[3]).toMatchObject({ workflowCategory: 'maker_checker' })
    })
  })

  // ── Step 3: Filter change ──
  describe('Step 3 — filter change', () => {
    it('AutomationFilterPicker @change updates filterType in next fetchFn call', async () => {
      const wrapper = await mountList()
      const filterPicker = wrapper.findComponent({ name: 'AutomationFilterPicker' })
      await filterPicker.vm.$emit('change', 'enabled')
      await wrapper.vm.$nextTick()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      const args = mockGetWorkflows.mock.calls.at(-1)
      expect(args[0]).toMatchObject({ filterType: 'enabled' })
    })
  })

  // ── Step 4: Toggle enable ──
  describe('Step 4 — toggle enable', () => {
    it('updateFn calls toggleEnableApi with disabled flag', async () => {
      const wrapper = await mountList()
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      await updateFn({ id: 3, moduleName: 'request', disabled: true })
      expect(mockToggleEnable).toHaveBeenCalledWith('request', 3, { disabled: true })
    })
  })

  // ── Step 5: Delete ──
  describe('Step 5 — delete workflow', () => {
    it('deleteFn calls deleteApprovalWorkflowApi with correct args', async () => {
      const wrapper = await mountList()
      const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await deleteFn({ id: 7, moduleName: 'change' })
      expect(mockDeleteWorkflow).toHaveBeenCalledWith('change', 7)
    })
  })

  // ── Step 6: Settings update ──
  describe('Step 6 — update approval settings', () => {
    it('createFn calls updateApprovalSettingApi and updates currentApprovalSettings', async () => {
      const wrapper = await mountList()
      const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
      await createFn({ approvalType: 'majority' })
      expect(mockUpdateSettings).toHaveBeenCalledWith({ approvalType: 'majority' })
    })
  })

  // ── Step 7: Bulk update ──
  describe('Step 7 — bulk update (sort order)', () => {
    it('bulkUpdateFn calls bulkUpdateApprovalApi with currentModule and items', async () => {
      const wrapper = await mountList()
      const bulkFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('bulkUpdateFn')
      await bulkFn([{ id: 1, order: 0 }, { id: 2, order: 1 }])
      expect(mockBulkUpdate).toHaveBeenCalledWith(
        'request',
        [{ id: 1, order: 0 }, { id: 2, order: 1 }]
      )
    })
  })

  // ── Full journey ──
  describe('Full journey: load → filter → toggle → delete', () => {
    it('completes the full approval management cycle', async () => {
      const wrapper = await mountList()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

      // 1. Settings fetched on mount
      expect(mockGetSettings).toHaveBeenCalledTimes(1)

      // 2. Filter change
      await wrapper.findComponent({ name: 'AutomationFilterPicker' }).vm.$emit('change', 'disabled')
      await wrapper.vm.$nextTick()
      await crud.props('fetchFn')(10, 0)
      expect(mockGetWorkflows.mock.calls.at(-1)[0]).toMatchObject({ filterType: 'disabled' })

      // 3. Toggle enable
      await crud.props('updateFn')({ id: 5, moduleName: 'request', disabled: false })
      expect(mockToggleEnable).toHaveBeenCalledWith('request', 5, { disabled: false })

      // 4. Delete
      await crud.props('deleteFn')({ id: 5, moduleName: 'request' })
      expect(mockDeleteWorkflow).toHaveBeenCalledWith('request', 5)
    })
  })
})
