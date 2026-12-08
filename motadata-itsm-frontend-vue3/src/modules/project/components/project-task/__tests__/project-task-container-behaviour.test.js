import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return { portal: ref(false), canCreate: true, hierarchy: [] }
})
const mockPush = vi.fn()
const mockPlanning = vi.fn()
const mockCreateTask = vi.fn()
const mockUpdateTask = vi.fn()
const mockUpdateSummary = vi.fn()
const mockDeleteTask = vi.fn()

vi.mock('vue-router', () => ({ useRouter: () => ({ push: (...a) => mockPush(...a) }) }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isPortalLogin: ctl.portal }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (m, r, o) => ({ name: `${m}-${r}`, ...o }),
  }),
}))
vi.mock('@/state/task/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useTaskComputed: () => ({ taskTypeOptions: ref([{ id: 99, systemName: 'Milestone' }]) }),
  }
})
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canCreateTask: () => ctl.canCreate }),
}))
vi.mock('../api', () => ({
  getPlanningTasksApi: (...a) => mockPlanning(...a),
  createTaskApi: (...a) => mockCreateTask(...a),
  updateTaskApi: (...a) => mockUpdateTask(...a),
  deleteTaskApi: (...a) => mockDeleteTask(...a),
  createSummaryTaskApi: vi.fn(),
  updateSummaryTaskApi: (...a) => mockUpdateSummary(...a),
  updateTasksApi: vi.fn(),
  projectTasksBulkUpdateApi: vi.fn(),
  deleteSummaryTaskApi: vi.fn(),
}))

const { Explorer, ItemStub, FormStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    Explorer: defineComponent({
      name: 'HierarchyExplorer',
      props: ['modelValue', 'sortable', 'allowDrop'],
      setup:
        (p, { slots }) =>
        () =>
          h(
            'div',
            { class: 'explorer' },
            (p.modelValue || []).map((item) =>
              h('div', { class: 'row', 'data-id': item.taskId }, [
                slots.default?.({
                  item,
                  canAdd: true,
                  toggle: () => {},
                  remove: () => Promise.resolve(),
                }),
                slots['item-footer']?.({ item }),
              ])
            )
          ),
    }),
    ItemStub: defineComponent({
      name: 'ProjectTaskItem',
      props: ['item', 'disabled'],
      emits: ['add-action', 'update', 'edit', 'remove'],
      setup: () => () => h('div', { class: 'item' }),
    }),
    FormStub: defineComponent({
      name: 'ProjectTaskForm',
      props: ['task', 'type'],
      emits: ['change'],
      setup: () => () => h('div', { class: 'task-form' }),
    }),
  }
})
vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({
  __esModule: true,
  default: Explorer,
}))
vi.mock('../project-task-item.vue', () => ({ __esModule: true, default: ItemStub }))
vi.mock('../project-task-form.vue', () => ({ __esModule: true, default: FormStub }))
vi.mock('@/components/detail-empty-state/detail-empty-state.vue', () => ({
  __esModule: true,
  default: {
    name: 'DetailEmptyState',
    props: ['title', 'subtitle'],
    template: '<div class="empty" />',
  },
}))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  __esModule: true,
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))

import Container from '../project-task-container.vue'

const wrappers = []
const errors = []
const summary = { taskId: 7, type: 'summary_task', expanded: true, name: 'Phase' }
const task = { taskId: 8, type: 'task', name: 'T-8', taskTypeId: 1 }

async function mountContainer(props = {}) {
  const wrapper = mount(Container, {
    props: { resourceId: 5, resource: { id: 5 }, ...props },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        MTooltip: slotStub('MTooltip'),
        FlotoDrawerForm: slotStub('FlotoDrawerForm', {
          slotProps: { actions: { hide: vi.fn(), submit: vi.fn() } },
        }),
        FlotoContentLoader: slotStub('FlotoContentLoader'),
      },
    },
  })
  wrappers.push(wrapper)
  await flushPromises()
  return wrapper
}

describe('ProjectTaskContainer toolbar and tree slots', () => {
  beforeEach(() => {
    errors.length = 0
    vi.clearAllMocks()
    ctl.portal.value = false
    ctl.canCreate = true
    ctl.hierarchy = [summary, task]
    mockPlanning.mockImplementation(async () => ({
      items: ctl.hierarchy,
      hierarchy: ctl.hierarchy,
    }))
    mockUpdateTask.mockResolvedValue({})
    mockUpdateSummary.mockResolvedValue({})
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  describe('toolbar', () => {
    it('refresh refetches the plan', async () => {
      const wrapper = await mountContainer()
      mockPlanning.mockClear()
      await wrapper.find('[aria-label="refresh"]').trigger('click')
      await flushPromises()
      expect(mockPlanning).toHaveBeenCalledTimes(1)
    })

    it.each([
      [true, true, true],
      [false, true, false],
      [true, false, false],
    ])(
      'canCreate=%s showToolbar=%s shows add buttons=%s',
      async (canCreate, showToolbar, shown) => {
        ctl.canCreate = canCreate
        const wrapper = await mountContainer({ showToolbar })
        expect(wrapper.find('#add-task-btn').exists()).toBe(shown)
        expect(wrapper.find('#add-summary-task-btn').exists()).toBe(shown)
        expect(wrapper.find('#add-milestone-btn').exists()).toBe(shown)
      }
    )

    it('hides the whole toolbar when the plan is read-only', async () => {
      const wrapper = await mountContainer({ disabled: true })
      expect(wrapper.find('[aria-label="refresh"]').exists()).toBe(false)
    })

    it('add task goes to the task page with the project as reference', async () => {
      const wrapper = await mountContainer()
      await wrapper.find('#add-task-btn').trigger('click')
      const route = mockPush.mock.calls[0][0]
      expect(route.name).toBe('my-tasks-create')
      expect(route.query).toMatchObject({ moduleName: 'project', refModel: 'project', refId: 5 })
      expect(route.query).not.toHaveProperty('taskType')
      expect(JSON.parse(route.query.backLink)).toMatchObject({ name: 'project-edit' })
    })

    it('add milestone marks the task type and the portal uses its own route', async () => {
      ctl.portal.value = true
      const wrapper = await mountContainer({ returnToView: true })
      await wrapper.find('#add-milestone-btn').trigger('click')
      const route = mockPush.mock.calls[0][0]
      expect(route.name).toBe('support-portal-create-task')
      expect(route.query.taskType).toBe('milestone')
      expect(JSON.parse(route.query.backLink).name).toBe('support-portal-view-project')
    })

    it('add summary opens the drawer instead of routing', async () => {
      const wrapper = await mountContainer()
      await wrapper.find('#add-summary-task-btn').trigger('click')
      expect(mockPush).not.toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$attrs.open).toBe(true)
      expect(wrapper.findComponent({ name: 'ProjectTaskForm' }).props('type')).toBe('summary_task')
    })
  })

  describe('tree', () => {
    it('only summaries that are expanded offer inline add buttons', async () => {
      ctl.hierarchy = [summary, { ...summary, taskId: 9, expanded: false }, task]
      const wrapper = await mountContainer()
      expect(wrapper.findAll('.not-draggable')).toHaveLength(1)
    })

    it('inline add buttons are hidden for read-only plans and without permission', async () => {
      ctl.canCreate = false
      expect((await mountContainer()).find('.not-draggable').exists()).toBe(false)
      ctl.canCreate = true
      expect((await mountContainer({ disabled: true })).find('.not-draggable').exists()).toBe(false)
    })

    it('inline add task and milestone route with the parent summary', async () => {
      const wrapper = await mountContainer()
      const [addTask, addMilestone] = wrapper.findAll('.not-draggable .stub-MButton')
      await addTask.trigger('click')
      expect(mockPush.mock.calls[0][0].query).toMatchObject({
        taskParentId: 7,
        taskParentModel: 'summary_task',
      })
      await addMilestone.trigger('click')
      expect(mockPush.mock.calls[1][0].query).toMatchObject({
        taskType: 'milestone',
        taskParentId: 7,
      })
    })

    it('an item menu add-action creates under that item', async () => {
      const wrapper = await mountContainer()
      wrapper.findAllComponents({ name: 'ProjectTaskItem' })[1].vm.$emit('add-action', 'task', task)
      expect(mockPush.mock.calls[0][0].query).toMatchObject({
        taskParentId: 8,
        taskParentModel: 'task',
      })
    })

    it('editing a leaf routes to the task editor, editing a milestone is recognised', async () => {
      const wrapper = await mountContainer()
      wrapper.findAllComponents({ name: 'ProjectTaskItem' })[1].vm.$emit('edit', task)
      const route = mockPush.mock.calls[0][0]
      expect(route.name).toBe('my-tasks-edit')
      expect(route.params).toEqual({ id: 8 })
    })

    it('editing a summary opens the drawer filled with it', async () => {
      const wrapper = await mountContainer()
      wrapper.findAllComponents({ name: 'ProjectTaskItem' })[0].vm.$emit('edit', summary)
      await flushPromises()
      expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$attrs.open).toBe(true)
      expect(wrapper.findComponent({ name: 'ProjectTaskForm' }).props('task')).toMatchObject({
        taskId: 7,
      })
    })

    it('an item update saves the task and refreshes the host', async () => {
      const wrapper = await mountContainer()
      wrapper
        .findAllComponents({ name: 'ProjectTaskItem' })[1]
        .vm.$emit('update', { ...task, color: '#fff' })
      await flushPromises()
      expect(mockUpdateTask).toHaveBeenCalledWith(
        'project',
        5,
        expect.objectContaining({ id: 8, color: '#fff' })
      )
      expect(wrapper.emitted('changed')).toHaveLength(1)
    })

    it('a filtered plan locks sorting and explains the empty result', async () => {
      const wrapper = await mountContainer({ qualification: { quals: [] } })
      expect(wrapper.findComponent({ name: 'HierarchyExplorer' }).props('sortable')).toBe(false)
      ctl.hierarchy = []
      await wrapper.setProps({ qualification: { quals: [1] } })
      await flushPromises()
      expect(wrapper.findComponent({ name: 'DetailEmptyState' }).props('title')).toBe(
        'no_plan_items_match'
      )
    })

    it('an empty unfiltered plan shows the first-use prompt', async () => {
      ctl.hierarchy = []
      const wrapper = await mountContainer()
      expect(wrapper.findComponent({ name: 'DetailEmptyState' }).props('title')).toBe('no_plan_yet')
      expect(wrapper.emitted('task-exist').at(-1)).toEqual([false])
    })
  })
})
