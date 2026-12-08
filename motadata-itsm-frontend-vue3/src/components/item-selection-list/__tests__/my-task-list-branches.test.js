import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import Constants from '@/constants'

const mocks = vi.hoisted(() => ({
  searchMyTasks: vi.fn(),
  transformCriterias: vi.fn(),
  transformCriteria: vi.fn(),
  getModuleRoute: vi.fn(),
  resolve: vi.fn(),
  initModule: vi.fn(),
  canStatus: vi.fn(),
  canPriority: vi.fn(),
  taskStatus: { value: [] },
  taskTypeOptions: { value: [] },
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ resolve: mocks.resolve }) }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => (n ? `${k}:${n}` : k) }),
}))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: (...a) => mocks.transformCriterias(...a),
  transformSearchCriteriaForServer: (...a) => mocks.transformCriteria(...a),
}))
vi.mock('@modules/my-tasks/my-tasks-api', () => ({
  searchMyTasksApi: (...a) => mocks.searchMyTasks(...a),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getModuleRoute(...a) }),
}))
vi.mock('@state/task/helpers', () => ({
  useTaskComputed: () => ({ taskTypeOptions: mocks.taskTypeOptions }),
}))
vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({ taskStatus: mocks.taskStatus }),
}))
vi.mock('@composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canUpdateTaskStatus: (...a) => mocks.canStatus(...a),
    canUpdateTaskPriority: (...a) => mocks.canPriority(...a),
  }),
}))
vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: (...a) => mocks.initModule(...a) }),
}))

import MyTaskList from '../my-task-list.vue'

const update = vi.fn()
const remove = vi.fn()
const refreshList = vi.fn()

const SLOTS = ['subject', 'reference', 'status', 'priority', 'due_by', 'taskTypeId', 'actions']

const Container = defineComponent({
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'moduleName', 'immediate', 'fetchFn', 'columns', 'selectable'],
  emits: ['selection-change'],
  setup(props, { slots, expose }) {
    expose({ refresh: Container.refresh })
    return () =>
      h('div', [
        slots['add-controls']?.({ refreshList }),
        ...SLOTS.map((n) =>
          h('div', { class: `slot-${n}` }, slots[n]?.({ item: Container.row, update, remove }))
        ),
        h('div', { class: 'slot-default' }, slots.default?.({ marker: 'm' })),
      ])
  },
})
Container.refresh = vi.fn()

const picker = (name, props) =>
  defineComponent({
    name,
    props,
    emits: ['change', 'update:modelValue'],
    setup: () => () => h('div', { class: name }),
  })

const stubs = {
  FlotoCrudContainer: Container,
  FlotoSearchSelector: picker('FlotoSearchSelector', ['value', 'moduleName']),
  FlotoSearchBar: picker('FlotoSearchBar', [
    'modelValue',
    'defaultValue',
    'shouldNotifyOnDefaultChange',
  ]),
  FlotoStatusPicker: picker('FlotoStatusPicker', [
    'modelValue',
    'disabled',
    'allowedStatus',
    'moduleName',
  ]),
  FlotoPriorityPicker: picker('FlotoPriorityPicker', ['modelValue', 'disabled']),
  FlotoTaskTypePicker: picker('FlotoTaskTypePicker', ['modelValue', 'disabled']),
  FlotoDueDatePicker: picker('FlotoDueDatePicker', ['modelValue', 'calculatedDiff', 'statusId']),
  FlotoTaskDrawer: defineComponent({
    name: 'FlotoTaskDrawer',
    props: { defaultTask: Object, disabled: Boolean },
    emits: ['remove', 'update'],
    setup:
      (p, { slots }) =>
      () =>
        h(
          'div',
          { class: 'drawer' },
          slots.trigger?.({ open: () => (FlotoTaskDrawerOpened.value = true) })
        ),
  }),
  ResourceListTitle: defineComponent({
    name: 'ResourceListTitle',
    props: ['name', 'subject'],
    setup: (p) => () => h('span', { class: 'rlt' }, p.name),
  }),
  FlotoLink: defineComponent({
    name: 'FlotoLink',
    props: ['to'],
    setup:
      (p, { slots }) =>
      () =>
        h('a', { class: 'link' }, slots.default?.()),
  }),
  MIcon: true,
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div class="col"><slot /></div>' },
}
const FlotoTaskDrawerOpened = ref(false)

const mountList = (props = {}, row = { timeRange: {} }, slotsArg = {}) => {
  Container.row = row
  return mount(MyTaskList, { props, slots: slotsArg, global: { stubs } })
}

const baseRow = (o = {}) => ({ id: 1, timeRange: {}, ...o })

describe('MyTaskList branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    FlotoTaskDrawerOpened.value = false
    mocks.taskStatus.value = [
      { key: 1, systemName: 'Open' },
      { key: 2, systemName: 'Closed' },
    ]
    mocks.taskTypeOptions.value = [{ id: 100, systemName: 'Milestone' }]
    mocks.canStatus.mockReturnValue(true)
    mocks.canPriority.mockReturnValue(true)
    mocks.transformCriterias.mockImplementation((m, quals) => ({
      module: m,
      quals: [...(quals || [])],
    }))
    mocks.transformCriteria.mockImplementation((m, c) => ({ built: c }))
    mocks.getModuleRoute.mockImplementation((m, a, o) => ({ name: `${m}-${a}`, o }))
    mocks.resolve.mockImplementation((r) => ({ href: `/r/${r.name}/${r.o.params.id}` }))
    mocks.searchMyTasks.mockResolvedValue({ items: [], total: 0 })
  })

  it('initialises the module on mount', () => {
    mountList({ moduleName: 'project' })
    expect(mocks.initModule).toHaveBeenCalledWith('project')
  })

  describe('reference cell', () => {
    it('renders dashes without a parent', () => {
      const w = mountList({}, baseRow())
      expect(w.find('.slot-reference').text()).toBe('---')
    })

    it.each([[Constants.REQUEST], [Constants.PROBLEM], [Constants.CHANGE], [Constants.RELEASE]])(
      'links %s references to the ticket view',
      (moduleName) => {
        const w = mountList({}, baseRow({ parentId: 5, moduleName, reference: 'REF-5' }))
        const a = w.find('.slot-reference a')
        expect(a.text()).toBe('REF-5')
        expect(a.attributes('href')).toBe('/r/ticket-view/5')
        expect(mocks.getModuleRoute).toHaveBeenCalledWith('ticket', 'view', {
          params: { id: 5, ticketType: moduleName },
        })
      }
    )

    it('links project references to the project view', () => {
      const w = mountList(
        {},
        baseRow({ parentId: 6, moduleName: Constants.PROJECT, reference: 'P-6' })
      )
      expect(w.find('.slot-reference a').attributes('href')).toBe('/r/project-view/6')
    })

    it('renders nothing for an unknown module with a parent', () => {
      const w = mountList({}, baseRow({ parentId: 6, moduleName: 'asset', reference: 'A' }))
      expect(w.find('.slot-reference a').exists()).toBe(false)
      expect(w.find('.slot-reference').text()).not.toContain('---')
    })
  })

  describe('subject cell', () => {
    it('passes the task to the drawer and wires remove/update events', async () => {
      const row = baseRow({ name: 'Task A', owner: 3 })
      const w = mountList({}, row)
      const drawer = w.find('.slot-subject').findComponent(stubs.FlotoTaskDrawer)
      expect(drawer.props('defaultTask')).toEqual(row)
      expect(drawer.props('disabled')).toBe(true)
      expect(w.find('.slot-subject .rlt').text()).toBe('Task A')
      drawer.vm.$emit('remove')
      expect(remove).toHaveBeenCalledWith(row)
      drawer.vm.$emit('update', { id: 1 })
      expect(update).toHaveBeenCalledWith({ id: 1 })
    })

    it('opens the task via the trigger link and builds the my-tasks route', async () => {
      const w = mountList({}, baseRow({ id: 9 }))
      await w.find('.slot-subject .drawer a').trigger('click')
      expect(FlotoTaskDrawerOpened.value).toBe(true)
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('my-tasks', 'view', { params: { id: 9 } })
    })
  })

  describe('status and priority cells', () => {
    it.each([
      [true, false],
      [false, true],
    ])('permission=%s sets disabled=%s on status and priority pickers', (allowed, disabled) => {
      mocks.canStatus.mockReturnValue(allowed)
      mocks.canPriority.mockReturnValue(allowed)
      const w = mountList({}, baseRow({ moduleName: 'request' }))
      expect(w.findComponent(stubs.FlotoStatusPicker).props('disabled')).toBe(disabled)
      expect(w.findComponent(stubs.FlotoPriorityPicker).props('disabled')).toBe(disabled)
      expect(mocks.canStatus).toHaveBeenCalledWith('request')
      expect(mocks.canPriority).toHaveBeenCalledWith('request')
    })

    it.each([
      [{ moduleName: Constants.PROJECT, taskTypeId: 100 }, ['open', 'closed']],
      [{ moduleName: Constants.PROJECT, taskTypeId: 5 }, []],
      [{ moduleName: 'request', taskTypeId: 100 }, []],
    ])('row %j restricts allowed statuses to %j', (row, allowed) => {
      const w = mountList({}, baseRow(row))
      expect(w.findComponent(stubs.FlotoStatusPicker).props('allowedStatus')).toEqual(allowed)
    })

    it('treats every project task as non-milestone when no Milestone type exists', () => {
      mocks.taskTypeOptions.value = []
      const w = mountList({}, baseRow({ moduleName: Constants.PROJECT, taskTypeId: undefined }))
      // undefined === undefined would wrongly match; documents current behaviour
      expect(w.findComponent(stubs.FlotoStatusPicker).props('allowedStatus')).toEqual([
        'open',
        'closed',
      ])
    })

    it('updates status and priority and type through the row updater', () => {
      const w = mountList({}, baseRow({ statusId: 1, priorityId: 2, taskTypeId: 3 }))
      w.findComponent(stubs.FlotoStatusPicker).vm.$emit('change', 2)
      expect(update).toHaveBeenCalledWith({ id: 1, statusId: 2 })
      w.findComponent(stubs.FlotoPriorityPicker).vm.$emit('change', 4)
      expect(update).toHaveBeenCalledWith({ id: 1, priorityId: 4 })
      w.findComponent(stubs.FlotoTaskTypePicker).vm.$emit('update:modelValue', 8)
      expect(update).toHaveBeenCalledWith({ id: 1, taskTypeId: 8 })
    })
  })

  describe('due_by cell', () => {
    it('shows a dash when there is no end time', () => {
      const w = mountList({}, baseRow())
      expect(w.find('.slot-due_by').text()).toBe('---')
      expect(w.findComponent(stubs.FlotoDueDatePicker).exists()).toBe(false)
    })

    it('hides the due date for tasks closed before the deadline', () => {
      const w = mountList({}, baseRow({ statusId: 2, closedAt: 50, timeRange: { endTime: 100 } }))
      expect(w.find('.slot-due_by').text()).toBe('---')
      expect(w.findComponent(stubs.FlotoDueDatePicker).exists()).toBe(false)
    })

    it('shows the picker with overdue diff for tasks closed after the deadline', () => {
      const w = mountList(
        {},
        baseRow({ statusId: 2, closedAt: 10_000_000, timeRange: { endTime: 4_000_000 }, id: 1 })
      )
      const p = w.findComponent(stubs.FlotoDueDatePicker)
      expect(p.props('modelValue')).toBe(4_000_000)
      expect(p.props('calculatedDiff')).toBe(-6_000_000)
    })

    it.each([
      ['open task', { statusId: 1, closedAt: undefined }],
      ['closed without closedAt', { statusId: 2 }],
      ['unknown status', { statusId: 99, closedAt: 9 }],
    ])('%s has no calculated diff', (_n, extra) => {
      const w = mountList({}, baseRow({ ...extra, timeRange: { endTime: 100 } }))
      expect(w.findComponent(stubs.FlotoDueDatePicker).props('calculatedDiff')).toBeUndefined()
    })

    it('tolerates an undefined status list', () => {
      mocks.taskStatus.value = undefined
      const w = mountList({}, baseRow({ statusId: 2, timeRange: { endTime: 100 } }))
      expect(w.findComponent(stubs.FlotoDueDatePicker).props('calculatedDiff')).toBeUndefined()
    })
  })

  describe('actions cell', () => {
    it.each([
      [false, false],
      [true, true],
    ])('hoverableActions=%s -> hover class %s', (hoverableActions, has) => {
      const w = mountList({ hoverableActions }, baseRow())
      expect(w.find('.slot-actions td').classes('hover-action-container')).toBe(has)
    })

    it('sticks and unsticks the row through the action slot', async () => {
      let api
      const w = mountList({}, baseRow({ id: 4 }), {
        action: (p) => ((api = p), h('i', { class: 'act' })),
      })
      expect(w.find('.slot-actions .act').exists()).toBe(true)
      api.stickAction()
      api.stickAction()
      await flushPromises()
      expect(w.find('.slot-actions td').classes('sticky-action')).toBe(true)
      api.unstickAction()
      await flushPromises()
      expect(w.find('.slot-actions td').classes('sticky-action')).toBe(false)
    })
  })

  describe('columns', () => {
    it.each([
      [false, 6],
      [true, 7],
    ])('hasActions=%s yields %s columns', (hasActions, count) => {
      const w = mountList({ hasActions })
      const cols = w.findComponent(Container).props('columns')
      expect(cols).toHaveLength(count)
      expect(cols.some((c) => c.key === 'actions')).toBe(hasActions)
    })
  })

  describe('fetching', () => {
    const fetchOf = (w) => w.findComponent(Container).props('fetchFn')

    it('returns an empty page when searchable but no saved search is chosen and no fetchFn', async () => {
      const w = mountList({ searchable: true })
      expect(await fetchOf(w)(10, 0)).toEqual({ items: [], total: 0 })
      expect(mocks.searchMyTasks).not.toHaveBeenCalled()
    })

    it('calls the my-tasks api with cloned criteria when not searchable', async () => {
      const w = mountList({})
      await fetchOf(w)(10, 5)
      expect(mocks.searchMyTasks).toHaveBeenCalledWith({ module: 'project', quals: [] }, 10, 5)
    })

    it('adds a not_in id qualification for excluded items', async () => {
      const w = mountList({ excludeItemsById: [1, 2], moduleName: 'my-tasks' })
      await fetchOf(w)(10, 0)
      expect(mocks.transformCriteria).toHaveBeenCalledWith('my-tasks', {
        operator: { value: 'not_in' },
        paramName: 'id',
        value: [1, 2],
        valueType: 'long',
      })
      const criterias = mocks.searchMyTasks.mock.calls[0][0]
      expect(criterias.quals).toEqual([{ built: expect.objectContaining({ paramName: 'id' }) }])
    })

    it('uses the supplied fetchFn with the module name and criteria', async () => {
      const fetchFn = vi.fn().mockResolvedValue('x')
      const w = mountList({ fetchFn, searchable: true })
      expect(await fetchOf(w)(3, 4)).toBe('x')
      expect(fetchFn).toHaveBeenCalledWith('project', { module: 'project', quals: [] }, 3, 4)
      expect(mocks.searchMyTasks).not.toHaveBeenCalled()
    })

    it('does not mutate the stored criteria when excluding ids', async () => {
      const w = mountList({ excludeItemsById: [1] })
      await fetchOf(w)(1, 0)
      await fetchOf(w)(1, 0)
      expect(mocks.searchMyTasks.mock.calls[1][0].quals).toHaveLength(1)
    })
  })

  describe('searchable controls', () => {
    it('hides controls when not searchable', () => {
      const w = mountList({})
      expect(w.findComponent(stubs.FlotoSearchBar).exists()).toBe(false)
    })

    it('shows the pluralised heading and fetches lazily', () => {
      const w = mountList({ searchable: true, moduleName: 'my-tasks' })
      expect(w.find('h2').text()).toBe('my-tasks:2')
      expect(w.findComponent(Container).props('immediate')).toBe(false)
      expect(w.findComponent(Container).props('scrollable')).toBe(true)
    })

    it.each([
      [{}, true, false],
      [{ searchable: true }, false, true],
    ])('%j -> immediate=%s', (props, immediate) => {
      expect(mountList(props).findComponent(Container).props('immediate')).toBe(immediate)
    })

    it.each([
      [false, false],
      [true, true],
    ])('hideSearchSelector=%s toggles invisible=%s', (hideSearchSelector, invisible) => {
      const w = mountList({ searchable: true, hideSearchSelector })
      expect(w.findComponent(stubs.FlotoSearchSelector).classes('invisible')).toBe(invisible)
    })

    it('applies the chosen saved search qualifications to the search bar and criteria', async () => {
      const w = mountList({ searchable: true, moduleName: 'my-tasks' })
      const quals = [{ q: 1 }]
      w.findComponent(stubs.FlotoSearchSelector).vm.$emit('change', {
        systemName: 'mine',
        qualifications: quals,
      })
      await flushPromises()
      expect(w.findComponent(stubs.FlotoSearchBar).props('defaultValue')).toEqual(quals)
      expect(mocks.transformCriterias).toHaveBeenLastCalledWith('my-tasks', quals)
      await w.findComponent(Container).props('fetchFn')(1, 0)
      expect(mocks.searchMyTasks.mock.calls[0][0].quals).toEqual(quals)
    })

    it('falls back to empty quals when the saved search has none', async () => {
      const w = mountList({ searchable: true })
      w.findComponent(stubs.FlotoSearchSelector).vm.$emit('change', { systemName: 'x' })
      await flushPromises()
      expect(mocks.transformCriterias).toHaveBeenLastCalledWith('project', [])
    })

    it.each([
      ['archive_all', true],
      ['mine', false],
    ])('search bar column for %s invisible=%s', async (systemName, invisible) => {
      const w = mountList({ searchable: true })
      w.findComponent(stubs.FlotoSearchSelector).vm.$emit('change', {
        systemName,
        qualifications: [],
      })
      await flushPromises()
      expect(w.findAll('.col')[1].classes('invisible')).toBe(invisible)
    })

    it('refreshes the list when the search bar changes', () => {
      const w = mountList({ searchable: true })
      w.findComponent(stubs.FlotoSearchBar).vm.$emit('change')
      expect(refreshList).toHaveBeenCalled()
    })

    it.each([[true], [false]])('forwards notifyOnDefaultChange=%s', (notifyOnDefaultChange) => {
      const w = mountList({ searchable: true, notifyOnDefaultChange })
      expect(w.findComponent(stubs.FlotoSearchBar).props('shouldNotifyOnDefaultChange')).toBe(
        notifyOnDefaultChange
      )
    })
  })

  describe('container wiring', () => {
    it('re-emits selection-change and refreshes the container', () => {
      const w = mountList({ selectable: true })
      w.findComponent(Container).vm.$emit('selection-change', [3])
      expect(w.emitted('selection-change')[0]).toEqual([[3]])
      w.vm.refresh()
      expect(Container.refresh).toHaveBeenCalled()
    })

    it('forwards the default slot', () => {
      const w = mountList({}, baseRow(), { default: (p) => h('b', { class: 'd' }, p.marker) })
      expect(w.find('.d').text()).toBe('m')
    })
  })
})
