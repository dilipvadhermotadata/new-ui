import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, createApp, h, nextTick, onMounted } from 'vue'

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: ref(false) }),
}))
const myAllowedModules = ref([])
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules, attachmentPassword: ref('') }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false), user: ref({}) }),
}))
const projectFieldKeys = ref([])
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    projectFields: () => projectFieldKeys.value.map((paramName) => ({ paramName })),
  }),
  useFormMethods: () => ({ getPortalFields: () => [], getPortalEditableFields: () => [] }),
}))
const canCreateTask = vi.fn(() => true)
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canCreateTask }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: () => ({ name: 'import' }) }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', render: () => h('div', { class: 'export-stub' }) },
}))

const kept = vi.hoisted(() => ({ qualification: undefined }))
vi.mock('../task-filter-qualification', () => ({
  useKeptPlanningSearch: () => ({ qualification: kept.qualification }),
}))

// Children capture what the parent feeds them; the search's own behaviour is covered in
// planning-task-search.test.js.
const ganttMounts = { count: 0 }
const captured = { list: null, gantt: null, search: null, view: null, add: null }
const listApi = { refresh: vi.fn(), handleCreate: vi.fn() }

vi.mock('../planning-task-search.vue', () => ({
  default: {
    name: 'PlanningTaskSearch',
    emits: ['change'],
    setup(_, { emit }) {
      captured.search = { emit }
      return () => h('div', { class: 'task-search-stub' })
    },
  },
}))
vi.mock('../../project-task/project-task-container.vue', () => ({
  default: {
    name: 'ProjectTaskContainer',
    props: {
      resourceId: [String, Number],
      resource: Object,
      qualification: Object,
      disabled: Boolean,
      showToolbar: { type: Boolean, default: true },
      returnToView: Boolean,
    },
    emits: ['task-exist', 'changed'],
    setup(props, { expose, emit }) {
      captured.list = { props, emit }
      expose(listApi)
      return () => h('div', { class: 'task-container-stub' })
    },
  },
}))
vi.mock('../gantt-view.vue', () => ({
  default: {
    name: 'GanttView',
    props: ['resourceId', 'resource', 'qualification'],
    setup(props) {
      captured.gantt = props
      onMounted(() => (ganttMounts.count += 1))
      return () => h('div', { class: 'gantt-view-stub' })
    },
  },
}))
vi.mock('@/components/view-mode-toggle.vue', () => ({
  default: {
    name: 'ViewModeToggle',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    setup(props, { emit }) {
      captured.view = { props, emit }
      return () => h('div', { class: 'view-toggle-stub' })
    },
  },
}))

import PlanningTab from '../planning-tab.vue'

const flat = (...quals) => ({ type: 'FlatQualificationRest', quals })
const leaf = (key, value) => ({
  type: 'RelationalQualificationRest',
  leftOperand: { type: 'PropertyOperandRest', key },
  operator: 'equal',
  rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value } },
})

const CAN_MANAGE = ['project.task.view']

function mountComponent(propsOverride = {}, allowedModules = []) {
  myAllowedModules.value = allowedModules
  const div = document.createElement('div')
  document.body.appendChild(div)
  const props = {
    resourceId: 1,
    resource: { id: 1, projectStatus: 'planning', startDate: 100, endDate: 200 },
    disabled: false,
    ...propsOverride,
  }
  const app = createApp({ render: () => h(PlanningTab, props) })
  const stub = (name, tpl = '<div><slot /></div>') => app.component(name, { name, template: tpl })
  stub('MIcon', '<i />')
  stub('MButton', '<button><slot /></button>')
  stub('MTooltip', '<div><slot name="trigger" /></div>')
  stub('FlotoLink', '<a><slot /></a>')
  app.component('MDropdown', {
    name: 'MDropdown',
    props: ['options'],
    emits: ['change'],
    setup(p, { emit }) {
      captured.add = { props: p, emit }
      return () => h('div', { class: 'add-dropdown-stub' })
    },
  })
  app.component('FlotoDatePicker', {
    name: 'FlotoDatePicker',
    props: {
      modelValue: Number,
      disabled: Boolean,
      showTime: { type: Boolean, default: true },
      endOfDay: Boolean,
    },
    emits: ['update:modelValue'],
    template:
      '<input class="date-stub" :disabled="disabled" :data-show-time="showTime" :data-end-of-day="endOfDay" />',
  })
  app.config.warnHandler = () => {}
  app.mount(div)
  return { el: div, app, unmount: () => app.unmount() }
}

const switchView = async (value) => {
  captured.view.emit('update:modelValue', value)
  await nextTick()
}

const applyFilter = async (qual) => {
  captured.search.emit('change', qual)
  await nextTick()
}

describe('PlanningTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    kept.qualification = undefined
    projectFieldKeys.value = []
    canCreateTask.mockReturnValue(true)
    Object.keys(captured).forEach((k) => (captured[k] = null))
    ganttMounts.count = 0
  })

  it('is named PlanningTab', () => {
    expect(PlanningTab.name).toBe('PlanningTab')
  })

  it('renders the list pane by default', () => {
    const { el, unmount } = mountComponent()
    expect(el.querySelector('.task-container-stub')).not.toBeNull()
    expect(el.querySelector('.gantt-view-stub')).toBeNull()
    unmount()
  })

  it('offers List and Gantt through the shared view toggle', () => {
    const { unmount } = mountComponent()
    expect(captured.view.props.options.map((o) => o.value)).toEqual(['list', 'gantt'])
    unmount()
  })

  it('mounts the Gantt view on switch and keeps the list mounted for Add', async () => {
    const { el, unmount } = mountComponent()
    await switchView('gantt')
    expect(el.querySelector('.gantt-view-stub')).not.toBeNull()
    expect(el.querySelector('.task-container-stub')).not.toBeNull()
    unmount()
  })

  it('edits the plan in place: the list is editable and returns to the detail page', () => {
    const { unmount } = mountComponent({}, CAN_MANAGE)
    expect(captured.list.props.disabled).toBe(false)
    expect(captured.list.props.showToolbar).toBe(false)
    expect(captured.list.props.returnToView).toBe(true)
    unmount()
  })

  it('keeps the list read-only when planning cannot be managed', () => {
    const { el, unmount } = mountComponent(
      { resource: { id: 1, projectStatus: 'closed' } },
      CAN_MANAGE
    )
    expect(captured.list.props.disabled).toBe(true)
    expect(el.querySelector('.add-dropdown-stub')).toBeNull()
    expect(el.querySelector('#planning-refresh-btn')).toBeNull()
    unmount()
  })

  it('pins the toolbar and search under the tab bar while the plan scrolls', () => {
    const { el, unmount } = mountComponent({}, CAN_MANAGE)
    const toolbar = el.querySelector('.planning-toolbar')
    expect(toolbar.className).toContain('sticky')
    expect(toolbar.className).toContain('top-[var(--dv2-tabbar-h,0px)]')
    expect(toolbar.querySelector('.task-search-stub')).not.toBeNull()
    unmount()
  })

  describe('Add menu', () => {
    it('offers task, summary task and milestone', () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      expect(captured.add.props.options.map((o) => o.key)).toEqual([
        'task',
        'summary_task',
        'milestone',
      ])
      unmount()
    })

    it('hands the picked type to the list create flow', async () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      captured.add.emit('change', { key: 'summary_task' })
      expect(listApi.handleCreate).toHaveBeenCalledWith('summary_task')
      unmount()
    })

    it('is hidden without task create permission', () => {
      canCreateTask.mockReturnValue(false)
      const { el, unmount } = mountComponent({}, CAN_MANAGE)
      expect(el.querySelector('.add-dropdown-stub')).toBeNull()
      unmount()
    })
  })

  describe('project window', () => {
    it('is hidden when the form has neither date', () => {
      const { el, unmount } = mountComponent({}, CAN_MANAGE)
      expect(el.querySelector('#planning-project-window')).toBeNull()
      unmount()
    })

    // Payload-less so the host refetches the project without re-keying this tab.
    it('asks the host to refresh the project when the list reports a change', () => {
      const onRefresh = vi.fn()
      const { unmount } = mountComponent({ onRefresh }, CAN_MANAGE)
      captured.list.emit('changed')
      expect(onRefresh).toHaveBeenCalledTimes(1)
      expect(onRefresh.mock.calls[0]).toEqual([])
      unmount()
    })

    it('saves a changed date through updateApi and reloads the plan', async () => {
      projectFieldKeys.value = ['startDate', 'endDate']
      const updateApi = vi.fn(() => Promise.resolve())
      const { el, unmount } = mountComponent({ updateApi }, CAN_MANAGE)
      expect(el.querySelector('#planning-project-window')).not.toBeNull()
      const pickers = el.querySelectorAll('.date-stub')
      expect(pickers).toHaveLength(2)
      expect(pickers[0].disabled).toBe(false)

      captured.list.emit('task-exist', true)
      // Reach the picker's emit through the rendered component instance.
      const start = findComponent(el, 'FlotoDatePicker')
      start.emit('update:modelValue', 150)
      await Promise.resolve()
      await Promise.resolve()
      expect(updateApi).toHaveBeenCalledWith({ startDate: 150 })
      expect(listApi.refresh).toHaveBeenCalled()
      unmount()
    })

    it('snaps the picker back and skips the refresh when the save is rejected', async () => {
      projectFieldKeys.value = ['startDate']
      const updateApi = vi.fn(() => Promise.reject(new Error('nope')))
      const { el, unmount } = mountComponent({ updateApi }, CAN_MANAGE)
      const picker = findComponent(el, 'FlotoDatePicker')
      picker.emit('update:modelValue', 150)
      await nextTick()
      expect(picker.props.modelValue).toBe(150)
      await new Promise((r) => setTimeout(r))
      await nextTick()
      expect(updateApi).toHaveBeenCalledWith({ startDate: 150 })
      expect(picker.props.modelValue).toBe(100)
      expect(listApi.refresh).not.toHaveBeenCalled()
      unmount()
    })

    it('clears the draft after a successful save', async () => {
      projectFieldKeys.value = ['startDate']
      const { el, unmount } = mountComponent(
        { updateApi: vi.fn(() => Promise.resolve()) },
        CAN_MANAGE
      )
      const picker = findComponent(el, 'FlotoDatePicker')
      picker.emit('update:modelValue', 150)
      await new Promise((r) => setTimeout(r))
      await nextTick()
      expect(listApi.refresh).toHaveBeenCalledTimes(1)
      expect(picker.props.modelValue).toBe(100)
      unmount()
    })

    // The task cards' date-time format, so the window reads the same as the plan below it.
    it('shows dates in the date-time format the task cards use', () => {
      projectFieldKeys.value = ['startDate', 'endDate']
      const { el, unmount } = mountComponent({ updateApi: vi.fn() }, CAN_MANAGE)
      const [start, end] = el.querySelectorAll('.date-stub')
      expect(start.dataset.showTime).toBe('true')
      expect(end.dataset.showTime).toBe('true')
      unmount()
    })

    it('ignores an unchanged date', async () => {
      projectFieldKeys.value = ['startDate']
      const updateApi = vi.fn(() => Promise.resolve())
      const { el, unmount } = mountComponent({ updateApi }, CAN_MANAGE)
      findComponent(el, 'FlotoDatePicker').emit('update:modelValue', 100)
      expect(updateApi).not.toHaveBeenCalled()
      unmount()
    })

    it('stays read-only without an updateApi', () => {
      projectFieldKeys.value = ['startDate', 'endDate']
      const { el, unmount } = mountComponent({}, CAN_MANAGE)
      expect(el.querySelector('.date-stub').disabled).toBe(true)
      unmount()
    })
  })

  describe('Gantt remount', () => {
    it('does not remount the Gantt on refresh itself', async () => {
      const { el, unmount } = mountComponent({}, CAN_MANAGE)
      await switchView('gantt')
      expect(ganttMounts.count).toBe(1)
      el.querySelector('#planning-refresh-btn').click()
      await nextTick()
      expect(listApi.refresh).toHaveBeenCalledTimes(1)
      expect(ganttMounts.count).toBe(1)
      unmount()
    })

    it('remounts once per list fetch reported through task-exist', async () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      await switchView('gantt')
      captured.list.emit('task-exist', true)
      await nextTick()
      expect(ganttMounts.count).toBe(2)
      captured.list.emit('task-exist', true)
      await nextTick()
      expect(ganttMounts.count).toBe(3)
      unmount()
    })

    it('does not mount the Gantt for a fetch while the list view is active', async () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      captured.list.emit('task-exist', true)
      await nextTick()
      expect(ganttMounts.count).toBe(0)
      unmount()
    })
  })

  describe('task filter (TFS-47530)', () => {
    it('renders the planning task search', () => {
      const { el, unmount } = mountComponent({}, CAN_MANAGE)
      expect(el.querySelector('.task-search-stub')).not.toBeNull()
      unmount()
    })

    it('hides the filter when planning cannot be managed', () => {
      const { el, unmount } = mountComponent(
        { resource: { id: 1, projectStatus: 'closed' } },
        CAN_MANAGE
      )
      expect(el.querySelector('.task-search-stub')).toBeNull()
      unmount()
    })

    it('starts with no filter applied', () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      expect(captured.list.props.qualification).toBeUndefined()
      unmount()
    })

    // After Edit Planning -> back the list must fetch once, already filtered.
    it('starts from the search kept for this project', () => {
      kept.qualification = flat(leaf('task.completion', 50))
      const { unmount } = mountComponent()
      expect(captured.list.props.qualification).toEqual(kept.qualification)
      unmount()
    })

    it('feeds the emitted qualification to the list pane', async () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      const qual = flat(leaf('task.completion', 50))
      await applyFilter(qual)
      expect(captured.list.props.qualification).toEqual(qual)
      unmount()
    })

    // Acceptance criteria F7/F8: filtering in one view is reflected in the other.
    it('carries the filter across to the gantt view on switch', async () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      const qual = flat(leaf('task.completion', 50))
      await applyFilter(qual)
      await switchView('gantt')
      expect(captured.gantt.qualification).toEqual(qual)
      unmount()
    })

    it('keeps the filter visible from the gantt view', async () => {
      const { el, unmount } = mountComponent({}, CAN_MANAGE)
      await switchView('gantt')
      expect(el.querySelector('.task-search-stub')).not.toBeNull()
      unmount()
    })

    it('applies a filter made while the gantt view is active', async () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      await switchView('gantt')
      const qual = flat(leaf('task.completion', 50))
      await applyFilter(qual)
      expect(captured.gantt.qualification).toEqual(qual)
      unmount()
    })

    it('clears the panes when the search emits no filter', async () => {
      const { unmount } = mountComponent({}, CAN_MANAGE)
      await applyFilter(flat(leaf('task.completion', 50)))
      await applyFilter(undefined)
      expect(captured.list.props.qualification).toBeUndefined()
      unmount()
    })
  })
})

// Walks the mounted vnode tree for the first instance of a named component.
function findComponent(el, name) {
  const visit = (vnode) => {
    if (!vnode) return null
    if (vnode.component) {
      if (vnode.component.type.name === name) return vnode.component
      const found = visit(vnode.component.subTree)
      if (found) return found
    }
    if (Array.isArray(vnode.children)) {
      for (const child of vnode.children) {
        const found = visit(child)
        if (found) return found
      }
    }
    return null
  }
  return visit(el._vnode)
}
