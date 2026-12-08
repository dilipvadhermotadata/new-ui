import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'
import { getEncryptedPassword } from '@/utils/password'

const ctl = vi.hoisted(() => ({
  routeId: '1',
  portal: null,
  fields: [],
  editable: [],
  portalFields: [],
}))
const mockGetApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockExport = vi.fn()
const mockExportPlanning = vi.fn()
const mockAccess = vi.fn((f) => f)

vi.mock('vue-router', () => ({ useRoute: () => ({ params: { id: ctl.routeId } }) }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal, user: ref({ id: 3 }) }) }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return { usePreferenceComputed: () => ({ attachmentPassword: ref('pref-secret') }) }
})
vi.mock('@/state/form', () => ({
  useFormStore: () => ({
    projectFields: () => ctl.fields,
    getPortalEditableFields: () => ctl.editable,
    getPortalFields: () => ctl.portalFields,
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
  exportDataApi: (...a) => mockExport(...a),
  exportPlanningDataApi: (...a) => mockExportPlanning(...a),
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (...a) => mockAccess(...a),
}))

const { Export, Tasks } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    Export: defineComponent({
      name: 'ExportDrawer',
      props: ['moduleName', 'createFn'],
      setup: () => () => h('div', { class: 'export' }),
    }),
    Tasks: defineComponent({
      name: 'ProjectTaskContainer',
      props: ['resourceId'],
      emits: ['task-exist'],
      setup: () => () => h('div', { class: 'tasks' }),
    }),
  }
})
vi.mock('@/components/export/export-drawer.vue', () => ({ __esModule: true, default: Export }))
vi.mock('../../components/project-task/project-task-container.vue', () => ({
  __esModule: true,
  default: Tasks,
}))

import Edit from '../edit.vue'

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
  startDate: 100,
  endDate: 200,
}
const fld = (n) => ({ paramName: n })

async function mountEdit() {
  const wrapper = mount(Edit, {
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

describe('EditProjectPlanning behaviour', () => {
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
    mockUpdateApi.mockResolvedValue({ startDate: 150, endDate: 250 })
    mockExport.mockResolvedValue({})
    mockExportPlanning.mockResolvedValue({})
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  describe('loading and header', () => {
    it('loads the project from the route id and renders its title and tasks', async () => {
      const wrapper = await mountEdit()
      expect(mockGetApi).toHaveBeenCalledWith('1')
      expect(wrapper.findComponent({ name: 'FlotoPageHeader' }).vm.$attrs.title).toBe(
        'edit_planning - P-1: Alpha'
      )
      expect(wrapper.findComponent({ name: 'ProjectTaskContainer' }).props('resourceId')).toBe(1)
      expect(wrapper.text()).toContain('dt:10')
      expect(wrapper.text()).toContain('(ago:10)')
    })

    it('does not fetch without a route id and renders no tasks', async () => {
      ctl.routeId = undefined
      const wrapper = await mountEdit()
      expect(mockGetApi).not.toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'ProjectTaskContainer' }).exists()).toBe(false)
    })

    it.each([
      [false, { name: 'project-view', params: { id: 1 } }],
      [true, { name: 'support-portal-view-project', params: { id: 1 } }],
    ])('portal=%s sends back to %j', async (portal, route) => {
      ctl.portal.value = portal
      const wrapper = await mountEdit()
      expect(wrapper.findComponent({ name: 'FlotoBackButton' }).vm.$attrs.to).toEqual(route)
    })

    it('staff get an import link to the task CSV importer, portal users do not', async () => {
      const staff = await mountEdit()
      expect(staff.findComponent({ name: 'FlotoLink' }).vm.$attrs.to).toEqual({
        name: 'import-csv-batch-',
        params: { moduleName: 'task' },
        query: { importFileType: 'csv', id: 1 },
      })
      ctl.portal.value = true
      const portal = await mountEdit()
      expect(portal.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    })

    it('the export drawer follows the task container', async () => {
      const wrapper = await mountEdit()
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
      wrapper.findComponent({ name: 'ProjectTaskContainer' }).vm.$emit('task-exist', true)
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).props('moduleName')).toBe('task')
      wrapper.findComponent({ name: 'ProjectTaskContainer' }).vm.$emit('task-exist', false)
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
    })
  })

  describe('date fields', () => {
    it.each([
      [
        [fld('startDate'), fld('endDate')],
        ['start-date-picker', 'end-date-picker'],
      ],
      [[fld('startDate')], ['start-date-picker']],
      [[fld('endDate')], ['end-date-picker']],
      [[], []],
    ])('available fields %j show %j', async (fields, ids) => {
      ctl.fields = fields
      const wrapper = await mountEdit()
      expect(
        wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((i) => i.attributes('id'))
      ).toEqual(ids)
      expect(wrapper.find('.stub-MDivider').exists()).toBe(ids.length > 0)
    })

    it('uses the id when a field has no paramName', async () => {
      ctl.fields = [{ id: 'startDate' }]
      const wrapper = await mountEdit()
      expect(wrapper.find('#start-date-picker').exists()).toBe(true)
    })

    it('only editable dates enable their picker and the update button', async () => {
      ctl.fields = [fld('startDate'), fld('endDate'), fld('priorityId')]
      const wrapper = await mountEdit()
      expect(wrapper.find('#update-btn').exists()).toBe(true)
      const pickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
      expect(pickers.map((p) => p.attributes('disabled'))).toEqual(['false', 'false'])

      ctl.fields = [fld('priorityId')]
      const none = await mountEdit()
      expect(none.find('#update-btn').exists()).toBe(false)
    })

    it('a portal user can only edit the dates they have access to', async () => {
      ctl.portal.value = true
      ctl.portalFields = [fld('startDate'), fld('endDate')]
      ctl.editable = [fld('endDate')]
      const wrapper = await mountEdit()
      expect(
        wrapper.findAllComponents({ name: 'FlotoDatePicker' }).map((p) => p.attributes('disabled'))
      ).toEqual(['true', 'false'])
    })

    it('portal users see portal-visible fields and edit only the allowed ones', async () => {
      ctl.portal.value = true
      ctl.portalFields = [fld('endDate')]
      ctl.editable = [fld('endDate')]
      const wrapper = await mountEdit()
      expect(mockAccess).toHaveBeenCalledWith(ctl.portalFields, { id: 3 })
      expect(mockAccess).toHaveBeenCalledWith(ctl.editable, { id: 3 })
      expect(
        wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((i) => i.attributes('id'))
      ).toEqual(['end-date-picker'])
      expect(wrapper.find('#update-btn').exists()).toBe(true)
    })
  })

  describe('saving', () => {
    it('submits the loaded dates and merges the server response', async () => {
      const wrapper = await mountEdit()
      await wrapper.find('#update-btn').trigger('click')
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, startDate: 100, endDate: 200 })
      expect(wrapper.text()).not.toContain('undefined')
    })

    it('sends edited dates', async () => {
      const wrapper = await mountEdit()
      await emitModel(wrapper, 'FlotoDatePicker', 120, { index: 0 })
      await emitModel(wrapper, 'FlotoDatePicker', 220, { index: 1 })
      await wrapper.find('#update-btn').trigger('click')
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1, startDate: 120, endDate: 220 })
    })

    it('ignores a second click while a save is in flight', async () => {
      let release
      mockUpdateApi.mockReturnValue(new Promise((r) => (release = r)))
      const wrapper = await mountEdit()
      await wrapper.find('#update-btn').trigger('click')
      await wrapper.find('#update-btn').trigger('click')
      expect(mockUpdateApi).toHaveBeenCalledTimes(1)
      release({})
      await flushPromises()
      await wrapper.find('#update-btn').trigger('click')
      expect(mockUpdateApi).toHaveBeenCalledTimes(2)
    })
  })

  describe('export', () => {
    const run = async (wrapper, data) => {
      wrapper.findComponent({ name: 'ProjectTaskContainer' }).vm.$emit('task-exist', true)
      await flushPromises()
      return wrapper.findComponent({ name: 'ExportDrawer' }).props('createFn')(data)
    }

    it('staff export tasks by project ref with the right password and endpoint', async () => {
      const wrapper = await mountEdit()
      await run(wrapper, { exportFormat: 'csv', enabled: true, columns: ['name', 'subject'] })
      expect(mockExportPlanning).not.toHaveBeenCalled()
      const payload = mockExport.mock.calls[0][0]
      expect(payload).toMatchObject({
        model: 'task',
        exportFormat: 'csv',
        enabled: true,
        attachmentPassword: getEncryptedPassword('pref-secret'),
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'subject', orderNumber: 2 },
        ],
      })
      expect(JSON.stringify(payload.qualification)).toContain('refModel')
      expect(JSON.stringify(payload.qualification)).not.toContain('task.refModel')
    })

    it('portal export goes to the planning endpoint with the task.refModel property qualification', async () => {
      ctl.portal.value = true
      const wrapper = await mountEdit()
      await run(wrapper, {
        exportFormat: 'excel',
        enabled: true,
        protectedPassword: 'own',
        columns: [],
      })
      expect(mockExport).not.toHaveBeenCalled()
      const payload = mockExportPlanning.mock.calls[0][0]
      expect(payload.attachmentPassword).toBe(getEncryptedPassword('own'))
      expect(JSON.stringify(payload.qualification)).toContain('task.refModel')
    })

    it('disabled protection sends an empty password', async () => {
      const wrapper = await mountEdit()
      await run(wrapper, { exportFormat: 'csv', enabled: false, columns: [] })
      expect(mockExport.mock.calls[0][0].attachmentPassword).toBe('')
    })
  })
})
