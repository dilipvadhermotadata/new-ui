import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = vi.hoisted(() => ({
  routeId: '1',
  portal: null,
  fields: [],
  editable: [],
  portalFields: [],
}))
const mockGetApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockFetchForm = vi.fn()
const mockExportTasks = vi.fn()
const mockAccess = vi.fn((f) => f)

vi.mock('vue-router', () => ({
  useRoute: () => ({
    name: 'project.edit-planning',
    path: '/project',
    meta: {},
    params: { id: ctl.routeId },
  }),
  useRouter: () => ({ push: vi.fn(), afterEach: vi.fn() }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal, user: ref({ id: 3 }) }) }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return { usePreferenceComputed: () => ({ attachmentPassword: ref('pref-secret') }) }
})
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    projectFields: () => ctl.fields,
    getPortalFields: () => ctl.portalFields,
  }),
  useFormMethods: () => ({
    getPortalEditableFields: () => ctl.editable,
    fetchForm: (...a) => mockFetchForm(...a),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (m, r, o) => ({ name: `${m}-${r}`, ...o }) }),
}))
vi.mock('@/filters/datetime', () => ({ default: (ts) => `dt:${ts}` }))
vi.mock('@/filters/timeago', () => ({ default: (ts) => `ago:${ts}` }))
vi.mock('../../project-api', () => ({
  getApi: (...a) => mockGetApi(...a),
  updateApi: (...a) => mockUpdateApi(...a),
}))
vi.mock('../../components/planning/planning-export', () => ({
  PLANNING_EXPORT_COLUMNS: ['name', 'subject'],
  exportPlanningTasks: (...a) => mockExportTasks(...a),
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (...a) => mockAccess(...a),
}))

const { Export, Tasks, Search } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    Export: defineComponent({
      name: 'ExportDrawer',
      props: ['moduleName', 'defaultSelectedColumns', 'createFn'],
      setup: () => () => h('div', { class: 'export' }),
    }),
    Tasks: defineComponent({
      name: 'ProjectTaskContainer',
      props: ['resourceId', 'qualification'],
      emits: ['task-exist'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', { class: 'tasks' }, slots['toolbar-start']?.()),
    }),
    Search: defineComponent({
      name: 'PlanningTaskSearch',
      emits: ['change'],
      setup: () => () => h('div', { class: 'search' }),
    }),
  }
})
vi.mock('@/components/export/export-drawer.vue', () => ({ __esModule: true, default: Export }))
vi.mock('../../components/project-task/project-task-container.vue', () => ({
  __esModule: true,
  default: Tasks,
}))
vi.mock('../../components/planning/planning-task-search.vue', () => ({
  __esModule: true,
  default: Search,
}))

import EditPlanning from '../edit-planning.vue'

const FormStub = defineComponent({
  name: 'FlotoForm',
  emits: ['submit'],
  setup(_, { slots, expose, emit }) {
    expose({ submit: () => emit('submit') })
    return () => h('form', slots.default?.())
  },
})

const wrappers = []
const errors = []
const project = {
  id: 1,
  name: 'P-1',
  displayName: 'Alpha',
  createdBy: 5,
  createdAt: 10,
  updatedAt: 1,
  startDate: 100,
  endDate: 200,
}
const fld = (n) => ({ paramName: n })

async function mountPlanning() {
  const wrapper = mount(EditPlanning, {
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        FlotoPageHeader: slotStub('FlotoPageHeader'),
        MTooltip: slotStub('MTooltip'),
        FlotoForm: FormStub,
      },
    },
  })
  wrappers.push(wrapper)
  await flushPromises()
  return wrapper
}
const tasks = (w) => w.findComponent({ name: 'ProjectTaskContainer' })

describe('EditProjectPlanning view behaviour', () => {
  beforeEach(() => {
    errors.length = 0
    vi.clearAllMocks()
    ctl.routeId = '1'
    ctl.portal.value = false
    ctl.fields = [fld('startDate'), fld('endDate')]
    ctl.editable = [fld('startDate')]
    ctl.portalFields = [fld('startDate'), fld('endDate')]
    mockAccess.mockImplementation((f) => f)
    mockGetApi.mockResolvedValue({ ...project })
    mockFetchForm.mockResolvedValue({})
    mockUpdateApi.mockResolvedValue({ startDate: 150, endDate: 250, updatedAt: 2 })
    mockExportTasks.mockResolvedValue({})
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  describe('loading', () => {
    it('loads the project and the project form together', async () => {
      const wrapper = await mountPlanning()
      expect(mockGetApi).toHaveBeenCalledWith('1')
      expect(mockFetchForm).toHaveBeenCalledWith('project')
      expect(wrapper.findComponent({ name: 'FlotoPageHeader' }).vm.$attrs.title).toBe(
        'edit_planning - P-1: Alpha'
      )
      expect(tasks(wrapper).props('resourceId')).toBe(1)
      expect(wrapper.text()).toContain('(ago:10)')
    })

    it('stops loading and renders no tasks when the project fails to load', async () => {
      mockGetApi.mockRejectedValue(new Error('nope'))
      const wrapper = await mountPlanning()
      expect(tasks(wrapper).exists()).toBe(false)
    })

    it('does nothing without a route id', async () => {
      ctl.routeId = undefined
      await mountPlanning()
      expect(mockGetApi).not.toHaveBeenCalled()
      expect(mockFetchForm).not.toHaveBeenCalled()
    })

    it.each([
      [false, { name: 'project-view', params: { id: 1 } }],
      [true, { name: 'support-portal-view-project', params: { id: 1 } }],
    ])('portal=%s back route is %j', async (portal, route) => {
      ctl.portal.value = portal
      const wrapper = await mountPlanning()
      expect(wrapper.findComponent({ name: 'FlotoBackButton' }).vm.$attrs.to).toEqual(route)
    })

    it('the import link is staff-only and targets the task importer', async () => {
      const staff = await mountPlanning()
      expect(staff.findComponent({ name: 'FlotoLink' }).vm.$attrs.to).toEqual({
        name: 'import-csv-batch-',
        params: { moduleName: 'task' },
        query: { importFileType: 'csv', id: 1 },
      })
      ctl.portal.value = true
      expect((await mountPlanning()).findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    })
  })

  describe('date fields', () => {
    it.each([
      [
        [fld('startDate'), fld('endDate')],
        ['start-date-picker', 'end-date-picker'],
      ],
      [[fld('endDate')], ['end-date-picker']],
      [[], []],
    ])('available fields %j show %j', async (fields, ids) => {
      ctl.fields = fields
      const wrapper = await mountPlanning()
      expect(
        wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((i) => i.attributes('id'))
      ).toEqual(ids)
    })

    it('hides the update button when neither date is editable', async () => {
      ctl.fields = [fld('priorityId')]
      expect((await mountPlanning()).find('#update-btn').exists()).toBe(false)
    })

    it('a portal user edits only the dates the requester access allows', async () => {
      ctl.portal.value = true
      ctl.portalFields = [fld('startDate'), fld('endDate')]
      ctl.editable = [fld('endDate')]
      const wrapper = await mountPlanning()
      expect(mockAccess).toHaveBeenCalledWith(ctl.editable, { id: 3 })
      expect(mockAccess).toHaveBeenCalledWith(ctl.portalFields, { id: 3 })
      expect(
        wrapper.findAllComponents({ name: 'FlotoDatePicker' }).map((p) => p.attributes('disabled'))
      ).toEqual(['true', 'false'])
    })
  })

  describe('saving', () => {
    it('submits the edited dates and merges the response', async () => {
      const wrapper = await mountPlanning()
      await emitModel(wrapper, 'FlotoDatePicker', 120, { index: 0 })
      await wrapper.find('#update-btn').trigger('click')
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, startDate: 120, endDate: 200 })
    })

    it('ignores a second click while saving', async () => {
      let release
      mockUpdateApi.mockReturnValue(new Promise((r) => (release = r)))
      const wrapper = await mountPlanning()
      await wrapper.find('#update-btn').trigger('click')
      await wrapper.find('#update-btn').trigger('click')
      expect(mockUpdateApi).toHaveBeenCalledTimes(1)
      release({})
      await flushPromises()
    })
  })

  describe('task filter', () => {
    it('passes the search qualification to the task list and keeps it after an update', async () => {
      const wrapper = await mountPlanning()
      const qual = { type: 'FlatQualificationRest', quals: [] }
      wrapper.findComponent({ name: 'PlanningTaskSearch' }).vm.$emit('change', qual)
      await flushPromises()
      expect(tasks(wrapper).props('qualification')).toEqual(qual)

      await wrapper.find('#update-btn').trigger('click')
      await flushPromises()
      // The re-keyed container remounts the bar with the kept search, so the filter stays.
      expect(tasks(wrapper).props('qualification')).toEqual(qual)
    })
  })

  describe('export', () => {
    const open = async (wrapper, data) => {
      tasks(wrapper).vm.$emit('task-exist', true)
      await flushPromises()
      const drawer = wrapper.findComponent({ name: 'ExportDrawer' })
      expect(drawer.props('defaultSelectedColumns')).toEqual(['name', 'subject'])
      return drawer.props('createFn')(data)
    }

    it('shows the export drawer only while tasks exist', async () => {
      const wrapper = await mountPlanning()
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
      tasks(wrapper).vm.$emit('task-exist', true)
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).props('moduleName')).toBe('task')
      tasks(wrapper).vm.$emit('task-exist', false)
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
    })

    it.each([false, true])('exports the project tasks with portal=%s', async (portal) => {
      ctl.portal.value = portal
      const wrapper = await mountPlanning()
      const data = { exportFormat: 'csv', columns: ['name'] }
      await open(wrapper, data)
      expect(mockExportTasks).toHaveBeenCalledWith(data, {
        projectId: 1,
        isPortal: portal,
        attachmentPassword: 'pref-secret',
      })
    })
  })
})
