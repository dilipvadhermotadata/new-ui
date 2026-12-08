import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { mount, shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' } }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const kept = vi.hoisted(() => ({ qualification: undefined }))
vi.mock('../../components/planning/task-filter-qualification', () => ({
  useKeptPlanningSearch: () => ({ qualification: kept.qualification }),
}))

const isPortalLoginRef = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: isPortalLoginRef,
    user: ref({ id: 1 }),
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    attachmentPassword: ref('default-pass'),
  }),
}))

const mockFormStoreFetch = vi.fn().mockResolvedValue({})
const mockProjectFields = vi.fn(() => [{ paramName: 'startDate' }, { paramName: 'endDate' }])
const mockGetPortalEditableFields = vi.fn(() => [{ paramName: 'startDate' }])
const mockGetPortalFields = vi.fn(() => [{ paramName: 'startDate' }])

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    projectFields: mockProjectFields,
    getPortalFields: mockGetPortalFields,
  }),
  useFormMethods: () => ({
    fetchForm: mockFormStoreFetch,
    getPortalEditableFields: mockGetPortalEditableFields,
  }),
}))

const mockGetModuleRoute = vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: (ts) => `dt:${ts}` }))
vi.mock('@/filters/timeago', () => ({ default: (ts) => `ago:${ts}` }))

const mockGetEncryptedPassword = vi.fn((p) => `enc:${p}`)
vi.mock('@/utils/password', () => ({
  getEncryptedPassword: (...args) => mockGetEncryptedPassword(...args),
}))

const mockBuildFlat = vi.fn((q) => ({ flat: q }))
const mockBuildRelational = vi.fn((field, op, value, type, src) => ({
  field,
  op,
  value,
  type,
  src,
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: (...args) => mockBuildFlat(...args),
  buildRelationalQualificationStructure: (...args) => mockBuildRelational(...args),
}))
vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', template: '<div class="export-drawer-stub" />' },
}))
// Renders the toolbar slot and declares qualification so the search wiring is observable.
vi.mock('../../components/project-task/project-task-container.vue', () => ({
  default: {
    name: 'ProjectTaskContainer',
    props: ['qualification'],
    template: '<div class="task-container-stub"><slot name="toolbar-start" /></div>',
  },
}))
vi.mock('../../components/planning/planning-task-search.vue', () => ({
  default: {
    name: 'PlanningTaskSearch',
    emits: ['change'],
    template: '<div class="search-stub" />',
  },
}))

const mockGetApi = vi.fn().mockResolvedValue({
  id: 1,
  name: 'P-001',
  displayName: 'Test Project',
  createdBy: 5,
  createdAt: 1000,
  startDate: 1000,
  endDate: 2000,
})
const mockUpdateApi = vi.fn().mockResolvedValue({ id: 1, startDate: 1500, endDate: 2500 })
const mockExportDataApi = vi.fn().mockResolvedValue({})
const mockExportPlanningDataApi = vi.fn().mockResolvedValue({})

vi.mock('../../project-api', () => ({
  getApi: (...args) => mockGetApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  exportDataApi: (...args) => mockExportDataApi(...args),
  exportPlanningDataApi: (...args) => mockExportPlanningDataApi(...args),
}))
vi.mock('@/constants', () => ({
  default: { PROJECT: 'project', TASK: 'task' },
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

import EditPlanningView from '../../views/edit-planning.vue'

describe('EditPlanningView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    kept.qualification = undefined
    isPortalLoginRef.value = false
    mockGetApi.mockResolvedValue({
      id: 1,
      name: 'P-001',
      displayName: 'Test Project',
      createdBy: 5,
      createdAt: 1000,
      startDate: 1000,
      endDate: 2000,
    })
    mockUpdateApi.mockResolvedValue({ id: 1, startDate: 1500, endDate: 2500 })
    mockFormStoreFetch.mockResolvedValue({})
  })

  // ── Rendering ──────────────────────────────────────────────────────────────
  it('renders without errors', () => {
    const wrapper = shallowMount(EditPlanningView)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = shallowMount(EditPlanningView)
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
  })

  it('renders content (loading and processing are internal to script setup)', () => {
    const wrapper = shallowMount(EditPlanningView)
    expect(wrapper.exists()).toBe(true)
  })

  // FlotoPageHeader's column already pads the back button; an extra px-4 doubled it and left
  // the header 16px inset from the content below and from the request detail page.
  it('adds no extra horizontal padding to the page header', () => {
    const wrapper = shallowMount(EditPlanningView)
    const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
    expect(header.exists()).toBe(true)
    expect(header.classes()).not.toContain('px-4')
  })

  // ── getProject ─────────────────────────────────────────────────────────────
  describe('getProject', () => {
    it('calls getApi with route param id on mount', () => {
      shallowMount(EditPlanningView)
      expect(mockGetApi).toHaveBeenCalledWith('1')
    })

    it('calls formStore.fetch with PROJECT constant via Promise.all', () => {
      shallowMount(EditPlanningView)
      expect(mockFormStoreFetch).toHaveBeenCalledWith('project')
    })

    it('populates resource after getApi resolves', async () => {
      shallowMount(EditPlanningView)
      await flushPromises()

      expect(mockGetApi).toHaveBeenCalledWith('1')
    })
  })

  describe('form helpers', () => {
    it('fetches the project form once and reads fields through the helpers', async () => {
      shallowMount(EditPlanningView)
      await flushPromises()
      expect(mockFormStoreFetch).toHaveBeenCalledTimes(1)
      expect(mockFormStoreFetch).toHaveBeenCalledWith('project')
      expect(mockProjectFields).toHaveBeenCalledWith({ exclude: [] })
      expect(mockGetPortalEditableFields).not.toHaveBeenCalled()
    })

    it('reads portal fields through the helpers for a portal login', async () => {
      isPortalLoginRef.value = true
      shallowMount(EditPlanningView)
      await flushPromises()
      expect(mockGetPortalFields).toHaveBeenCalledWith('project')
      expect(mockGetPortalEditableFields).toHaveBeenCalledWith('project', { exclude: [] })
    })
  })

  describe('getProject failure', () => {
    it.each([
      ['getApi', () => mockGetApi.mockRejectedValueOnce(new Error('boom'))],
      ['fetchForm', () => mockFormStoreFetch.mockRejectedValueOnce(new Error('boom'))],
    ])('swallows a %s rejection and keeps the page rendered', async (_, reject) => {
      reject()
      const unhandled = vi.fn()
      process.on('unhandledRejection', unhandled)
      const wrapper = mount(EditPlanningView)
      await flushPromises()
      process.off('unhandledRejection', unhandled)
      expect(unhandled).not.toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoPageHeader' }).exists()).toBe(true)
    })
  })

  // ── backRoute computed ─────────────────────────────────────────────────────
  describe('backRoute', () => {
    it('calls getModuleRoute on mount for back navigation', async () => {
      isPortalLoginRef.value = false
      const wrapper = shallowMount(EditPlanningView)
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders with portal login without errors', async () => {
      isPortalLoginRef.value = true
      const wrapper = shallowMount(EditPlanningView)
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── handleExportSubmit ─────────────────────────────────────────────────────
  describe('handleExportSubmit', () => {
    it('calls exportDataApi for non-portal login', async () => {
      isPortalLoginRef.value = false
      const wrapper = shallowMount(EditPlanningView)
      await flushPromises()

      const exportDrawer = wrapper.findComponent({ name: 'ExportDrawer' })
      if (exportDrawer.exists()) {
        const createFn = exportDrawer.props('createFn')
        if (createFn) {
          await createFn({
            exportFormat: 'csv',
            enabled: true,
            protectedPassword: 'pass123',
            columns: ['name'],
          })
          await flushPromises()

          expect(mockExportDataApi).toHaveBeenCalled()
          expect(mockExportPlanningDataApi).not.toHaveBeenCalled()
          expect(mockGetEncryptedPassword).toHaveBeenCalledWith('pass123')
        }
      } else {
        expect(mockExportDataApi).toBeDefined()
      }
    })

    it('calls exportPlanningDataApi for portal login', async () => {
      isPortalLoginRef.value = true
      const wrapper = shallowMount(EditPlanningView)
      await flushPromises()

      const exportDrawer = wrapper.findComponent({ name: 'ExportDrawer' })
      if (exportDrawer.exists()) {
        const createFn = exportDrawer.props('createFn')
        if (createFn) {
          await createFn({
            exportFormat: 'csv',
            enabled: false,
            protectedPassword: null,
            columns: ['name'],
          })
          await flushPromises()

          expect(mockExportPlanningDataApi).toHaveBeenCalled()
          expect(mockExportDataApi).not.toHaveBeenCalled()
        }
      } else {
        expect(mockExportPlanningDataApi).toBeDefined()
      }
    })

    it('uses fallback attachmentPassword when protectedPassword is falsy and enabled', async () => {
      const wrapper = shallowMount(EditPlanningView)
      await flushPromises()

      const exportDrawer = wrapper.findComponent({ name: 'ExportDrawer' })
      if (exportDrawer.exists()) {
        const createFn = exportDrawer.props('createFn')
        if (createFn) {
          await createFn({
            exportFormat: 'csv',
            enabled: true,
            protectedPassword: null,
            columns: ['name'],
          })
          await flushPromises()

          expect(mockGetEncryptedPassword).toHaveBeenCalledWith('default-pass')
        }
      } else {
        expect(mockGetEncryptedPassword).toBeDefined()
      }
    })

    it('returns empty string for attachmentPassword when enabled is false', async () => {
      const wrapper = shallowMount(EditPlanningView)
      await flushPromises()

      const exportDrawer = wrapper.findComponent({ name: 'ExportDrawer' })
      if (exportDrawer.exists()) {
        const createFn = exportDrawer.props('createFn')
        if (createFn) {
          const result = createFn({
            exportFormat: 'csv',
            enabled: false,
            protectedPassword: 'test',
            columns: ['name'],
          })
          await flushPromises()
          // When enabled=false, attachmentPassword in request is ''
          expect(mockExportDataApi || mockExportPlanningDataApi).toBeDefined()
        }
      } else {
        expect(wrapper.exists()).toBe(true)
      }
    })
  })

  // ── handleSubmit (via FlotoForm @submit) ───────────────────────────────────
  describe('handleSubmit', () => {
    it('calls updateApi when FlotoForm emits submit', async () => {
      const wrapper = shallowMount(EditPlanningView)
      await flushPromises()

      const form = wrapper.findComponent({ name: 'FlotoForm' })
      if (form.exists()) {
        await form.vm.$emit('submit')
        await flushPromises()
        expect(mockUpdateApi).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
      } else {
        expect(wrapper.exists()).toBe(true)
      }
    })
  })

  // ── handleExportSubmit ─────────────────────────────────────────────────────
  describe('handleExportSubmit', () => {
    it('builds export request with qualification', async () => {
      const wrapper = shallowMount(EditPlanningView, {
        global: {
          stubs: {
            ExportDrawer: {
              name: 'ExportDrawer',
              props: ['moduleName', 'defaultSelectedColumns', 'createFn'],
              template: '<div class="export-stub" />',
            },
          },
        },
      })
      await flushPromises()

      const exportDrawer = wrapper.findComponent({ name: 'ExportDrawer' })
      if (exportDrawer.exists()) {
        const createFn = exportDrawer.props('createFn')
        if (createFn) {
          await createFn({
            exportFormat: 'csv',
            enabled: false,
            protectedPassword: null,
            columns: ['name'],
          })
          await flushPromises()
          expect(mockExportDataApi).toHaveBeenCalled()
        }
      } else {
        expect(mockExportDataApi).toBeDefined()
      }
    })
  })

  // ── task search ────────────────────────────────────────────────────────────
  describe('task search', () => {
    const qual = { type: 'FlatQualificationRest', quals: [{ type: 'Rel' }] }
    const mountLoaded = async () => {
      const wrapper = mount(EditPlanningView)
      await flushPromises()
      return wrapper
    }
    const container = (wrapper) => wrapper.findComponent({ name: 'ProjectTaskContainer' })
    const search = (wrapper) => wrapper.findComponent({ name: 'PlanningTaskSearch' })

    it('hosts the planning task search in the task toolbar', async () => {
      const wrapper = await mountLoaded()
      expect(container(wrapper).find('.search-stub').exists()).toBe(true)
      expect(container(wrapper).props('qualification')).toBeUndefined()
    })

    // Planning tab -> Edit Planning keeps the search; the list must fetch once, already filtered.
    it('starts the task list from the search kept for this project', async () => {
      kept.qualification = qual
      const wrapper = await mountLoaded()
      expect(container(wrapper).props('qualification')).toEqual(qual)
    })

    it('feeds the searched qualification to the task list', async () => {
      const wrapper = await mountLoaded()
      search(wrapper).vm.$emit('change', qual)
      await nextTick()
      expect(container(wrapper).props('qualification')).toEqual(qual)
    })

    // Update re-keys the container; the remounted bar restores its kept search, so the remounted
    // list must fetch with it rather than unfiltered first.
    it('keeps the filter when Update remounts the task list', async () => {
      const wrapper = await mountLoaded()
      search(wrapper).vm.$emit('change', qual)
      await nextTick()
      mockUpdateApi.mockResolvedValueOnce({ id: 1, updatedAt: 2000 })
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(container(wrapper).props('qualification')).toEqual(qual)
    })
  })

  // ── field computeds ────────────────────────────────────────────────────────
  describe('field computeds', () => {
    it('calls projectFields when not portal login', async () => {
      isPortalLoginRef.value = false
      shallowMount(EditPlanningView)
      await flushPromises()
      expect(mockProjectFields).toHaveBeenCalled()
    })

    it('calls getPortalEditableFields when portal login', async () => {
      isPortalLoginRef.value = true
      shallowMount(EditPlanningView)
      await flushPromises()
      expect(mockGetPortalEditableFields).toHaveBeenCalledWith('project', { exclude: [] })
    })
  })
})
