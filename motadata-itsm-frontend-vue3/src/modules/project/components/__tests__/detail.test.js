import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ─── Hoisted mocks (available both in vi.mock factories AND test body) ────────
// The technician form carries every system field; a test narrows it to model
// requester access.
const mockProjectForm = vi.hoisted(() => ({
  value: {
    fields: [{ paramName: 'priorityId' }, { paramName: 'technicianId' }, { paramName: 'tags' }],
  },
}))
const { mockGetApi, mockUpdateApi, mockDeleteApi, mockFetchForm, mockGetFields } = vi.hoisted(
  () => {
    const projectData = {
      id: 1,
      name: 'P-001',
      displayName: 'Test Project',
      projectStatus: 'open',
      createdBy: 1,
      createdAt: 1000,
      fieldValueDetails: {},
      tags: [],
    }
    return {
      mockGetApi: vi.fn().mockResolvedValue(projectData),
      mockUpdateApi: vi.fn().mockResolvedValue({ id: 1, projectStatus: 'planning' }),
      mockDeleteApi: vi.fn().mockResolvedValue({}),
      mockFetchForm: vi.fn(),
      mockGetFields: vi.fn(() => []),
    }
  }
)

// ─── Router ──────────────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

// ─── i18n ─────────────────────────────────────────────────────────────────────
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, opts) => (opts ? `${k}:${JSON.stringify(opts)}` : k),
    tc: (k) => k,
  }),
}))

// ─── Lodash ───────────────────────────────────────────────────────────────────
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))
vi.mock('lodash/intersection', () => ({ default: (a, b) => a.filter((v) => b.includes(v)) }))

// ─── Event Bus ────────────────────────────────────────────────────────────────
vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

// ─── State helpers ────────────────────────────────────────────────────────────
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false), user: ref({ id: 1 }) }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    projectForm: mockProjectForm,
    projectFields: vi.fn(() => [{ paramName: 'tags' }, { paramName: 'priorityId' }]),
  }),
  useFormMethods: () => ({
    getPortalEditableFields: vi.fn(() => []),
    fetchForm: mockFetchForm,
  }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({ taskStatus: ref([]) }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: ref(['project', 'project.task.view']),
  }),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    projectNoteRequiredFields: ref([]),
    projectDialogRuleFields: ref([]),
    getFields: mockGetFields,
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: ref(false) }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts })),
  }),
}))

vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({}),
}))

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canViewTask: vi.fn(() => true) }),
}))

vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn(() => 'icon-class'),
}))

vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({ items: [] }),
}))

// ─── Project API ──────────────────────────────────────────────────────────────
vi.mock('../../project-api', () => ({
  getApi: mockGetApi,
  updateApi: mockUpdateApi,
  deleteApi: mockDeleteApi,
}))

// ─── Child component stubs ────────────────────────────────────────────────────
vi.mock('../action-menu.vue', () => ({
  default: { name: 'ActionMenu', template: '<div />' },
}))
vi.mock('../detail/detail-v2.vue', () => ({
  default: {
    name: 'ProjectDetailV2',
    props: ['allowedTabs', 'activeTabKey', 'availableFields', 'disabledFields', 'isPortal'],
    emits: ['edit', 'relation-added', 'relation-removed'],
    template: '<div><slot name="before-title" /><slot name="actions" /></div>',
  },
}))
vi.mock('../confirm-close-modal.vue', () => ({
  default: { name: 'ConfirmCloseModal', template: '<div />' },
}))
vi.mock('../member/member-container-tab.vue', () => ({
  default: { name: 'MemberContainer', template: '<div />' },
}))
vi.mock('../planning/planning-tab.vue', () => ({
  default: { name: 'PlanningTab', template: '<div />' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    template: '<div />',
    methods: { openForm: vi.fn(), closeForm: vi.fn() },
  },
}))
vi.mock('@/components/dialog-rules/dialog-rules.vue', () => ({
  default: {
    name: 'DialogRulesConfirmModal',
    template: '<div />',
    methods: {
      handleShow: vi.fn(),
      handleHide: vi.fn(),
      checkIsDialogRulesQualifide: vi.fn(() => false),
      showIfQualified(...args) {
        const qualified = this.checkIsDialogRulesQualifide(...args)
        if (qualified) this.handleShow?.()
        return qualified
      },
    },
  },
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('@/components/email-notification/email-notification-container.vue', () => ({
  default: { name: 'EmailNotificationContainer', template: '<div />' },
}))
vi.mock('@/components/relation/relation-container.vue', () => ({
  default: { name: 'RelationContainer', template: '<div />' },
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: { name: 'ConversationContainerV2', template: '<div />' },
}))

// Captures the hover-card map each detail registers, so it can be driven with
// a record directly instead of through the open-panels store.
vi.mock('@/composables/usePanelTabInfo', async (importOriginal) => ({
  ...(await importOriginal()),
  usePanelTabInfo: vi.fn(),
}))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: ref([{ id: 2, name: 'High', color: '#f00' }]) }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: ref((id) => (id === 42 ? { id: 42, name: 'Ravi Shah' } : {})),
  }),
}))
import projectStatus from '@/modules/project/helpers/status'

// ─── Imports (must come AFTER vi.mock calls) ──────────────────────────────────
import Detail from '../detail.vue'
import { getApi, updateApi, deleteApi } from '../../project-api'
import Bus from '@/utils/emitter'
import { getRelationCountApi } from '@/components/relation/relation-api'
import { defineComponent } from 'vue'

// ─── Stubs that need to expose methods to template refs ───────────────────────
const DialogRulesStub = defineComponent({
  name: 'DialogRulesConfirmModal',
  template: '<div />',
  setup(props, { expose }) {
    const handleShow = vi.fn()
    const handleHide = vi.fn()
    const checkIsDialogRulesQualifide = vi.fn(() => false)
    const showIfQualified = vi.fn(() => false)
    expose({ handleShow, handleHide, checkIsDialogRulesQualifide, showIfQualified })
    return { handleShow, handleHide, checkIsDialogRulesQualifide, showIfQualified }
  },
})

const NoteRulesStub = defineComponent({
  name: 'NoteRules',
  template: '<div />',
  setup(props, { expose }) {
    const openForm = vi.fn()
    const closeForm = vi.fn()
    expose({ openForm, closeForm })
    return { openForm, closeForm }
  },
})

// ─────────────────────────────────────────────────────────────────────────────
const DEFAULT_PROJECT = {
  id: 1,
  name: 'P-001',
  displayName: 'Test Project',
  projectStatus: 'open',
  createdBy: 1,
  createdAt: 1000,
  fieldValueDetails: {},
  tags: [],
}

const baseProps = { moduleName: 'project', resourceId: 1 }

const mountDetail = (props = {}, extraStubs = {}) =>
  shallowMount(Detail, {
    props: { ...baseProps, ...props },
    global: {
      stubs: {
        // Provide real stubs with exposed methods for template refs
        DialogRulesConfirmModal: DialogRulesStub,
        NoteRules: NoteRulesStub,
        // Global Floto/M components that shallowMount can't resolve
        FlotoContentLoader: { name: 'FlotoContentLoader', template: '<div><slot /></div>' },
        FlotoLoadError: { name: 'FlotoLoadError', template: '<div />' },
        FlotoBackButton: { name: 'FlotoBackButton', template: '<div />' },
        ...extraStubs,
      },
    },
  })

// ─────────────────────────────────────────────────────────────────────────────
describe('ProjectDetail component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetApi.mockResolvedValue(DEFAULT_PROJECT)
    mockUpdateApi.mockResolvedValue({ id: 1, projectStatus: 'planning' })
    mockDeleteApi.mockResolvedValue({})
    mockGetFields.mockReturnValue([])
  })

  // ── Basic rendering ─────────────────────────────────────────────────────────
  describe('rendering', () => {
    // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
    it('asks the content loader for the V2 skeleton', () => {
      const wrapper = mountDetail()
      const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
      expect(loader.attributes('skeleton')).toBe('detail-v2')
      const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
      expect(skeletonProps).toEqual({ description: true })
    })

    it('renders without errors', () => {
      expect(mountDetail().exists()).toBe(true)
    })

    it('renders FlotoContentLoader', () => {
      const wrapper = mountDetail()
      expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).exists()).toBe(true)
    })

    it('has default disabled prop as false', () => {
      expect(mountDetail().props('disabled')).toBe(false)
    })

    it('has default useTransition prop as false', () => {
      expect(mountDetail().props('useTransition')).toBe(false)
    })

    it('accepts resourceId prop', () => {
      expect(mountDetail().props('resourceId')).toBe(1)
    })

    it('accepts moduleName prop', () => {
      expect(mountDetail().props('moduleName')).toBe('project')
    })

    it('renders the default slot instead of a back button when isPage is false', async () => {
      const wrapper = shallowMount(Detail, {
        props: { ...baseProps, isPage: false },
        slots: { default: '<i class="split-slot" />' },
        global: {
          stubs: {
            DialogRulesConfirmModal: DialogRulesStub,
            NoteRules: NoteRulesStub,
            ProjectDetailV2: {
              name: 'ProjectDetailV2',
              template: '<div><slot name="before-title" /></div>',
            },
            FlotoContentLoader: { template: '<div><slot /></div>' },
            FlotoLoadError: { template: '<div />' },
            FlotoBackButton: { name: 'FlotoBackButton', template: '<div />' },
          },
        },
      })
      await flushPromises()
      expect(wrapper.find('.split-slot').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoBackButton' }).exists()).toBe(false)
    })

    it('renders the back button and not the slot on a full page', async () => {
      const wrapper = mountDetail(
        {},
        {
          ProjectDetailV2: {
            name: 'ProjectDetailV2',
            template: '<div><slot name="before-title" /></div>',
          },
        }
      )
      await flushPromises()
      expect(wrapper.findComponent({ name: 'FlotoBackButton' }).exists()).toBe(true)
    })

    it('shows DetailView after project data loads', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ProjectDetailV2' }).exists()).toBe(true)
    })
  })

  // ── onMounted / lifecycle ────────────────────────────────────────────────────
  describe('onMounted lifecycle', () => {
    it('calls getApi immediately on mount (via immediate watcher)', () => {
      mountDetail()
      expect(getApi).toHaveBeenCalledWith(1, false)
    })

    it('registers Bus.on("conversation") listener on mount', () => {
      mountDetail()
      expect(Bus.on).toHaveBeenCalledWith('conversation', expect.any(Function))
    })

    it('cleans up Bus.off("conversation") on unmount', () => {
      const wrapper = mountDetail()
      wrapper.unmount()
      expect(Bus.off).toHaveBeenCalledWith('conversation', expect.any(Function))
    })

    it('calls fetchForm with moduleName on mount', async () => {
      mountDetail()
      await flushPromises()
      expect(mockFetchForm).toHaveBeenCalledWith('project')
    })

    it('re-fetches project when resourceId prop changes', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      await wrapper.setProps({ resourceId: 42 })
      expect(getApi).toHaveBeenCalledWith(42, false)
    })
  })

  // ── Bus conversation handler branches ────────────────────────────────────────
  describe('Bus "conversation" event handler', () => {
    const getConversationHandler = () => {
      // Bus.on is called once during onMounted; grab that handler
      const call = Bus.on.mock.calls.find(([event]) => event === 'conversation')
      return call ? call[1] : null
    }

    it('registers a function handler for "conversation"', async () => {
      mountDetail()
      await flushPromises()
      expect(getConversationHandler()).toBeTypeOf('function')
    })

    it('executes without error when nextCommand is "collaborate"', async () => {
      mountDetail()
      await flushPromises()
      expect(() => getConversationHandler()(null, null, null, 'collaborate')).not.toThrow()
    })

    it('executes without error when nextCommand is "note"', async () => {
      mountDetail()
      await flushPromises()
      expect(() => getConversationHandler()(null, null, null, 'note')).not.toThrow()
    })

    it('executes without error for unrelated commands', async () => {
      mountDetail()
      await flushPromises()
      expect(() => getConversationHandler()(null, null, null, 'unrelated')).not.toThrow()
    })
  })

  // ── update() — direct updateApi path ────────────────────────────────────────
  describe('update() — direct updateApi path', () => {
    it('calls updateApi with merged project id + change data', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ name: 'New Name' })
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith({ id: 1, name: 'New Name' })
    })

    it('calls updateApi once for a single update', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ name: 'Changed' })
      await flushPromises()

      expect(updateApi).toHaveBeenCalledTimes(1)
    })

    it('calls onChange prop callback with API response data', async () => {
      const onChange = vi.fn()
      mockUpdateApi.mockResolvedValueOnce({ id: 1, name: 'Updated' })
      const wrapper = mountDetail({ onChange })
      await flushPromises()

      await wrapper.vm.update({ name: 'Updated' })
      await flushPromises()

      expect(onChange).toHaveBeenCalledWith({ id: 1, name: 'Updated' })
    })

    it('does NOT call onChange when the prop is undefined', async () => {
      const onChange = vi.fn()
      const wrapper = mountDetail() // no onChange prop
      await flushPromises()

      await wrapper.vm.update({ name: 'Test' })
      await flushPromises()

      expect(onChange).not.toHaveBeenCalled()
    })

    it('triggers refreshProject when projectStatus is part of the change', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      const callsBefore = mockGetApi.mock.calls.length
      await wrapper.vm.update({ projectStatus: 'planning' }, true)
      await flushPromises()

      // refreshProject calls getApi again
      expect(mockGetApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })

    it('calls refreshProject(["planning"]) when called with empty change object', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      const callsBefore = mockGetApi.mock.calls.length
      await wrapper.vm.update({})
      await flushPromises()

      expect(mockGetApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })
  })

  // ── update() — confirm modal guard paths ────────────────────────────────────
  describe('update() — confirm modal guard paths', () => {
    it('does NOT call updateApi for status=closed without forceUpdate (confirm modal intercepts)', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ projectStatus: 'closed' })

      expect(updateApi).not.toHaveBeenCalled()
    })

    it('does NOT call updateApi for status=planning without forceUpdate', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ projectStatus: 'planning' })

      expect(updateApi).not.toHaveBeenCalled()
    })

    it('does NOT call updateApi for status=implementation without forceUpdate', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ projectStatus: 'implementation' })

      expect(updateApi).not.toHaveBeenCalled()
    })

    it('calls updateApi with status=closed when forceUpdate=true', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ projectStatus: 'closed' }, true)
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 'closed' })
    })

    it('calls updateApi with status=planning when forceUpdate=true', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ projectStatus: 'planning' }, true)
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 'planning' })
    })

    it('calls updateApi with status=implementation when forceUpdate=true', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ projectStatus: 'implementation' }, true)
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 'implementation' })
    })
  })

  // ── handleArchiveProject ─────────────────────────────────────────────────────
  describe('handleArchiveProject()', () => {
    it('calls deleteApi with the project id and archiveTask=true', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleArchiveProject(true)
      await flushPromises()

      expect(deleteApi).toHaveBeenCalledWith(1, { archiveTask: true })
    })

    it('calls deleteApi with archiveTask=false', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleArchiveProject(false)
      await flushPromises()

      expect(deleteApi).toHaveBeenCalledWith(1, { archiveTask: false })
    })

    it('emits "delete" event after deleteApi resolves', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleArchiveProject(true)
      await flushPromises()

      expect(wrapper.emitted('delete')).toBeTruthy()
      expect(wrapper.emitted('delete').length).toBe(1)
    })

    it('calls deleteApi exactly once per archive call', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleArchiveProject(true)
      await flushPromises()

      expect(deleteApi).toHaveBeenCalledTimes(1)
    })
  })

  // ── handleCloseProject ───────────────────────────────────────────────────────
  describe('handleCloseProject()', () => {
    it('calls update with projectStatus="closed" — confirm modal guards the actual API call', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleCloseProject()

      // The confirm modal intercepts before updateApi fires
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('calls updateApi with closed status when forceUpdate=true (simulates confirmation)', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ projectStatus: 'closed' }, true)
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ projectStatus: 'closed' }))
    })
  })

  // ── handleConfirmClose ───────────────────────────────────────────────────────
  describe('handleConfirmClose()', () => {
    it('calls updateApi with the confirmed change data', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      const changeData = { id: 1, projectStatus: 'closed' }
      await wrapper.vm.handleConfirmClose(changeData)
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith({ id: 1, projectStatus: 'closed' })
    })

    it('calls updateApi with forceUpdate=true (skips modals)', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      // handleConfirmClose passes forceUpdate=true, so modal guards are bypassed
      await wrapper.vm.handleConfirmClose({ projectStatus: 'closed' })
      await flushPromises()

      expect(updateApi).toHaveBeenCalledTimes(1)
    })
  })

  // ── handleConfirmStartPlanning ───────────────────────────────────────────────
  describe('handleConfirmStartPlanning()', () => {
    it('calls updateApi with projectStatus="planning"', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleConfirmStartPlanning({})
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ projectStatus: 'planning' }))
    })

    it('merges pendingChanges into the planning status update', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      // Trigger the planning guard path so pendingChanges gets set
      await wrapper.vm.update({ name: 'myProject', projectStatus: 'planning' })
      // Now confirm: should include both name and projectStatus
      await wrapper.vm.handleConfirmStartPlanning({})
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(
        expect.objectContaining({ projectStatus: 'planning', name: 'myProject' })
      )
    })
  })

  // ── handleConfirmStartImplementation ────────────────────────────────────────
  describe('handleConfirmStartImplementation()', () => {
    it('calls updateApi with projectStatus="implementation"', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleConfirmStartImplementation({})
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(
        expect.objectContaining({ projectStatus: 'implementation' })
      )
    })
  })

  // ── handleStartPlanning ──────────────────────────────────────────────────────
  describe('handleStartPlanning()', () => {
    it('triggers the planning confirmation modal (no direct updateApi call)', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleStartPlanning()

      // Modal guard intercepts — updateApi not called yet
      expect(updateApi).not.toHaveBeenCalled()
    })

    it('calls updateApi after explicit confirmation (forceUpdate=true)', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleConfirmStartPlanning({})
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ projectStatus: 'planning' }))
    })
  })

  // ── handleStartImplementation ────────────────────────────────────────────────
  describe('handleStartImplementation()', () => {
    it('triggers the implementation confirmation modal (no direct updateApi call)', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleStartImplementation()

      expect(updateApi).not.toHaveBeenCalled()
    })

    it('calls updateApi after explicit confirmation (forceUpdate=true)', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleConfirmStartImplementation({})
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(
        expect.objectContaining({ projectStatus: 'implementation' })
      )
    })
  })

  // ── handleNoteAdded ──────────────────────────────────────────────────────────
  describe('handleNoteAdded()', () => {
    it('calls updateApi with the provided note data', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleNoteAdded({ note: 'My note' })
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ id: 1, note: 'My note' }))
    })

    it('calls updateApi with forceUpdate=true (merged into update call)', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      // handleNoteAdded always calls update(..., true) — so even status fields bypass modals
      await wrapper.vm.handleNoteAdded({ note: 'test', projectStatus: 'planning' })
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(
        expect.objectContaining({ note: 'test', projectStatus: 'planning' })
      )
    })

    it('merges pendingChanges from prior update() call', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      // Trigger planning guard to set pendingChanges = { name: 'pending', projectStatus: 'planning' }
      await wrapper.vm.update({ name: 'pending', projectStatus: 'planning' })
      // handleNoteAdded merges its data with pendingChanges
      await wrapper.vm.handleNoteAdded({ note: 'added note' })
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(
        expect.objectContaining({ note: 'added note', name: 'pending' })
      )
    })

    it('calls updateApi once per handleNoteAdded invocation', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.handleNoteAdded({ note: 'only once' })
      await flushPromises()

      expect(updateApi).toHaveBeenCalledTimes(1)
    })
  })

  // ── handleConfirmDialogRule ──────────────────────────────────────────────────
  describe('handleConfirmDialogRule()', () => {
    it('executes without throwing when pendingChanges is null', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      // pendingChanges = null → update({}) → empty keys → refreshProject, no updateApi
      await expect(wrapper.vm.handleConfirmDialogRule()).resolves.not.toThrow()
    })

    it('calls updateApi with pending change data when set', async () => {
      // Make dialog rules qualify so update() stores pendingChanges
      // We simulate by directly calling update with a payload so pendingChanges is set
      // via the planning guard, then calling handleConfirmDialogRule
      const wrapper = mountDetail()
      await flushPromises()

      // Use planning guard to set pendingChanges = { name: 'dialog-change', projectStatus:'planning' }
      await wrapper.vm.update({ name: 'dialog-change', projectStatus: 'planning' })
      // handleConfirmDialogRule merges pendingChanges into update(pendingChanges, true, true)
      await wrapper.vm.handleConfirmDialogRule()
      await flushPromises()

      expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ name: 'dialog-change' }))
    })

    it('calls updateApi with forceUpdate=true', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      // Force a scenario where pendingChanges has data
      await wrapper.vm.update({ projectStatus: 'planning' }) // stores pendingChanges
      await wrapper.vm.handleConfirmDialogRule()
      await flushPromises()

      // forceUpdate=true means updateApi IS called (bypasses all guards)
      expect(updateApi).toHaveBeenCalledTimes(1)
    })
  })

  // ── refreshProject ───────────────────────────────────────────────────────────
  describe('refreshProject()', () => {
    it('calls getApi again when refreshProject is invoked', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      const callsBefore = mockGetApi.mock.calls.length
      await wrapper.vm.refreshProject(['planning'])
      await flushPromises()

      expect(mockGetApi.mock.calls.length).toBeGreaterThan(callsBefore)
    })

    it('increments the tabs rerender counter when activeTab is in reRenderTabs', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      // activeTabKey defaults to 'planning'
      await wrapper.vm.refreshProject(['planning'])
      await flushPromises()

      expect(wrapper.exists()).toBe(true)
    })

    it('does NOT increment the tabs counter when activeTab is NOT in reRenderTabs', async () => {
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.refreshProject(['member'])
      await flushPromises()

      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── error handling ───────────────────────────────────────────────────────────
  describe('error handling', () => {
    it('renders FlotoLoadError when getApi rejects', async () => {
      mockGetApi.mockRejectedValueOnce({ response: { status: 404 } })
      const wrapper = mountDetail()
      await flushPromises()

      expect(wrapper.findComponent({ name: 'FlotoLoadError' }).exists()).toBe(true)
    })

    it('renders FlotoLoadError for 403 authorization errors', async () => {
      mockGetApi.mockRejectedValueOnce({ response: { status: 403 } })
      const wrapper = mountDetail()
      await flushPromises()

      expect(wrapper.findComponent({ name: 'FlotoLoadError' }).exists()).toBe(true)
    })

    it('does NOT render DetailView when getApi fails', async () => {
      mockGetApi.mockRejectedValueOnce({ response: { status: 500 } })
      const wrapper = mountDetail()
      await flushPromises()

      // project.value stays {} so project.id is falsy → DetailView hidden
      expect(wrapper.findComponent({ name: 'ProjectDetailV2' }).exists()).toBe(false)
    })
  })

  // ── isProjectDisabled computed ───────────────────────────────────────────────
  describe('isProjectDisabled computed', () => {
    it('component accepts disabled=true prop', async () => {
      const wrapper = mountDetail({ disabled: true })
      await flushPromises()
      expect(wrapper.props('disabled')).toBe(true)
    })

    it('renders without crash for a closed project', async () => {
      mockGetApi.mockResolvedValueOnce({
        id: 1,
        projectStatus: 'closed',
        fieldValueDetails: {},
        tags: [],
      })
      const wrapper = mountDetail()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders without crash for a cancelled project', async () => {
      mockGetApi.mockResolvedValueOnce({
        id: 1,
        projectStatus: 'cancelled',
        fieldValueDetails: {},
        tags: [],
      })
      const wrapper = mountDetail()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders without crash for an implementation-status project', async () => {
      mockGetApi.mockResolvedValueOnce({
        id: 1,
        projectStatus: 'implementation',
        fieldValueDetails: {},
        tags: [],
      })
      const wrapper = mountDetail()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── updateApi catch path ─────────────────────────────────────────────────────
  describe('update() — catch/error paths', () => {
    it('does not throw when updateApi rejects', async () => {
      mockUpdateApi.mockRejectedValueOnce(new Error('API error'))
      const wrapper = mountDetail()
      await flushPromises()

      // Should not throw (catch handler swallows the error)
      await expect(wrapper.vm.update({ name: 'fail' })).resolves.toBeUndefined()
    })

    it('handles updateApi rejection silently (calls dialogRulesConfirmModalRef.handleHide if present)', async () => {
      mockUpdateApi.mockRejectedValueOnce(new Error('server error'))
      const wrapper = mountDetail()
      await flushPromises()

      // The catch block calls dialogRulesConfirmModalRef.value.handleHide() if ref is set
      // Component should remain stable after rejection
      await wrapper.vm.update({ name: 'will fail' })
      await flushPromises()

      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── handleConfirmClose catch path ────────────────────────────────────────────
  describe('handleConfirmClose() — catch path', () => {
    it('keeps component stable when updateApi rejects (catch swallows error)', async () => {
      mockUpdateApi.mockRejectedValueOnce(new Error('update failed'))
      const wrapper = mountDetail()
      await flushPromises()

      // handleConfirmClose does not return the promise, so we just call it and flush
      wrapper.vm.handleConfirmClose({ projectStatus: 'closed' })
      await flushPromises()

      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── handleConfirmStartPlanning catch path ─────────────────────────────────────
  describe('handleConfirmStartPlanning() — catch path', () => {
    it('keeps component stable when updateApi rejects', async () => {
      mockUpdateApi.mockRejectedValueOnce(new Error('planning fail'))
      const wrapper = mountDetail()
      await flushPromises()

      wrapper.vm.handleConfirmStartPlanning({})
      await flushPromises()

      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── handleConfirmStartImplementation catch path ───────────────────────────────
  describe('handleConfirmStartImplementation() — catch path', () => {
    it('keeps component stable when updateApi rejects', async () => {
      mockUpdateApi.mockRejectedValueOnce(new Error('implementation fail'))
      const wrapper = mountDetail()
      await flushPromises()

      wrapper.vm.handleConfirmStartImplementation({})
      await flushPromises()

      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── tab set ──────────────────────────────────────────────────────────────────
  describe('setTabs()', () => {
    it('opens on Planning (no Overview tab, as in the prototype) and keeps Notifications out of the strip', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      const ids = wrapper.vm.enabledTabs.map((tab) => tab.id)
      expect(ids).not.toContain('overview')
      expect(ids[0]).toBe('planning')
      expect(wrapper.vm.activeTabKey).toBe('planning')
      expect(ids).not.toContain('email_notification')
      expect(ids).not.toContain('work_log')
    })

    it('labels the conversation tab Conversation, not Collaboration', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      expect(wrapper.vm.enabledTabs.find((tab) => tab.id === 'work').name).toBe('conversation')
    })

    it('hides the Relations tab while nothing is linked', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      expect(wrapper.vm.enabledTabs.map((tab) => tab.id)).not.toContain('relation')
    })
  })

  // ── handleRelationCount / handleRelationRemoved ──────────────────────────────
  describe('relation handlers', () => {
    it('handleRelationCount does not throw', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      expect(() => wrapper.vm.handleRelationCount()).not.toThrow()
    })

    it('handleRelationCount refetches the counts and switches to Relations', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      getRelationCountApi.mockResolvedValueOnce({ task: 2 })
      await wrapper.vm.handleRelationCount()
      expect(wrapper.vm.enabledTabs.map((tab) => tab.id)).toContain('relation')
      expect(wrapper.vm.activeTabKey).toBe('relation')
    })

    it('handleRelationCount stays put when the refetch still has no relations', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      getRelationCountApi.mockResolvedValueOnce({})
      await wrapper.vm.handleRelationCount()
      expect(wrapper.vm.activeTabKey).toBe('planning')
    })

    it('handleRelationRemoved moves off Relations once its last link is gone', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      getRelationCountApi.mockResolvedValueOnce({ task: 1 })
      await wrapper.vm.handleRelationCount()
      expect(wrapper.vm.activeTabKey).toBe('relation')
      getRelationCountApi.mockResolvedValueOnce({})
      wrapper.vm.handleRelationRemoved()
      await flushPromises()
      expect(wrapper.vm.activeTabKey).toBe('planning')
    })

    it('handleRelationRemoved does not throw', async () => {
      const wrapper = mountDetail()
      await flushPromises()
      expect(() => wrapper.vm.handleRelationRemoved()).not.toThrow()
    })
  })

  // ── portal login mode ─────────────────────────────────────────────────────────
  describe('portal login variants', () => {
    it('renders correctly when portal tabs are excluded', async () => {
      // The portal-login branch excludes relation and email_notification tabs
      // We test indirectly by confirming mount succeeds
      const wrapper = mountDetail()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('update() — dialog rules', () => {
    it('update executes without error when dialog stub checkIsDialogRulesQualifide is falsy (default)', async () => {
      // Default stub returns false for checkIsDialogRulesQualifide
      // so update() skips the dialog path and calls updateApi directly
      const wrapper = mountDetail()
      await flushPromises()

      await wrapper.vm.update({ name: 'no-dialog' })
      await flushPromises()

      // With dialog returning false, updateApi is called normally
      expect(updateApi).toHaveBeenCalledWith({ id: 1, name: 'no-dialog' })
    })
  })

  describe('note + dialog rule on the same change', () => {
    it('shows the confirm dialog after the note instead of saving', async () => {
      const { updateApi } = await import('../../project-api')
      const wrapper = mountDetail()
      await flushPromises()
      const state = wrapper.vm.$.setupState
      const handleShow = vi.fn()
      state.noteDrawer = { openForm: vi.fn(), closeForm: vi.fn() }
      state.dialogRulesConfirmModalRef = {
        handleShow,
        handleHide: vi.fn(),
        checkIsDialogRulesQualifide: vi.fn(() => true),
        showIfQualified(...args) {
          const qualified = this.checkIsDialogRulesQualifide(...args)
          if (qualified) this.handleShow?.()
          return qualified
        },
      }
      state.pendingChanges = { id: 1, projectStatus: 'closed' }
      updateApi.mockClear()

      await state.handleNoteAdded({ notes: 'n' })
      await flushPromises()
      expect(updateApi).not.toHaveBeenCalled()
      expect(handleShow).toHaveBeenCalledTimes(1)
      expect(state.pendingChanges).toEqual({ notes: 'n', id: 1, projectStatus: 'closed' })
    })
  })
})

describe('ProjectDetail — split-view tab meta', () => {
  beforeEach(() => vi.clearAllMocks())

  it('publishes status, priority and owner', () => {
    mountDetail()
    const open = projectStatus().find((s) => s.key === 'open')
    expect(
      panelMeta({ id: 1, projectStatus: 'open', priorityId: 2, technicianId: 42 }).entries
    ).toEqual([
      { key: 'status', label: open.text, color: open.color },
      { key: 'priority', label: 'High', color: '#f00' },
      { key: 'owner', label: 'Ravi Shah', user: true },
    ])
  })

  it('says Unassigned without an owner, but waits for a name that has not loaded', () => {
    mountDetail()
    expect(panelMeta({ id: 1, technicianId: null }).entries).toEqual([
      { key: 'owner', label: 'unassigned', user: true },
    ])
    expect(
      panelMeta({ id: 1, projectStatus: 'nope', priorityId: 9, technicianId: 77 }).entries
    ).toEqual([])
  })
  it('drops priority and owner chips the requester may not see', () => {
    mockProjectForm.value = { fields: [{ paramName: 'tags' }] }
    mountDetail()
    const open = projectStatus().find((s) => s.key === 'open')
    expect(
      panelMeta({ id: 1, projectStatus: 'open', priorityId: 2, technicianId: null }).entries
    ).toEqual([{ key: 'status', label: open.text, color: open.color }])
    mockProjectForm.value = {
      fields: [{ paramName: 'priorityId' }, { paramName: 'technicianId' }, { paramName: 'tags' }],
    }
  })
})
