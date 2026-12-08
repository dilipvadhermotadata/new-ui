import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    now: 1,
    rtl: ref(false),
    allowDelete: ref(true),
    statuses: {},
    perms: { update: true, archive: true, close: true, reopen: true },
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ findStatus: (_m, name) => ctl.statuses[name] || null }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ allowUserToDeleteTasks: ctl.allowDelete }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isRtl: ctl.rtl }) }))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canUpdateTask: () => ctl.perms.update,
    canArchiveTask: () => ctl.perms.archive,
    canCloseTask: () => ctl.perms.close,
    canReopenTask: () => ctl.perms.reopen,
  }),
}))
vi.mock('moment', () => {
  const fn = () => ({ unix: () => ctl.now })
  return { default: fn }
})
vi.mock('@/filters/datetime', () => ({ default: (ts) => (ts ? `dt:${ts}` : '') }))

const { named } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    named: (name, props = [], emits = []) =>
      defineComponent({
        name,
        props,
        emits,
        setup:
          (_, { slots }) =>
          () =>
            h('div', { class: `s-${name}` }, slots.default?.()),
      }),
  }
})
vi.mock('../dependency-selection-list.vue', () => ({
  __esModule: true,
  default: named('DependencySelectionList', ['modelValue', 'tasks'], ['update:modelValue']),
}))
vi.mock('../dependency-view-drawer.vue', () => ({
  __esModule: true,
  default: named('DependencyViewDrawer', ['task', 'tasks', 'resourceId'], ['change']),
}))
vi.mock('@/components/color-picker.vue', () => ({
  __esModule: true,
  default: named('ColorPicker', ['modelValue', 'disabled'], ['update:modelValue']),
}))
vi.mock('@/components/numeric-slider/progress-viewver.vue', () => ({
  __esModule: true,
  default: named('ProgressViewer', ['modelValue', 'strokeColor']),
}))

import Item from '../project-task-item.vue'

const item = {
  taskId: 1,
  name: 'T-1',
  subject: 'Subject',
  type: 'task',
  technicianId: 5,
  color: '#abc',
  duration: 3,
  completion: '40',
  statusId: 1,
  taskTypeId: 1,
  taskParentId: 0,
  taskParentModel: 'project',
  moduleName: 'project',
  predecessors: [],
  successors: [],
  timeRange: { startTime: 500, endTime: 2000 },
}
const wrappers = []
const errors = []

function mountItem(over = {}, propOver = {}) {
  const wrapper = mount(Item, {
    props: { item: { ...item, ...over }, tasks: [item], toggleExpand: vi.fn(), ...propOver },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        MTooltip: slotStub('MTooltip'),
        MDropdown: slotStub('MDropdown'),
        FlotoTaskDrawer: slotStub('FlotoTaskDrawer', { slotProps: { trigger: { open: vi.fn() } } }),
        FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide: vi.fn() } } }),
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

const child = (id, over = {}) => ({ ...item, taskId: id, statusId: 1, ...over })

describe('ProjectTaskItem behaviour', () => {
  beforeEach(() => {
    errors.length = 0
    ctl.now = 1
    ctl.rtl.value = false
    ctl.allowDelete.value = true
    ctl.statuses = { closed: { id: 9 }, open: { id: 1 } }
    ctl.perms = { update: true, archive: true, close: true, reopen: true }
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  describe('due and overdue tooltips', () => {
    it('explains how late an unfinished task is, with its end time', () => {
      ctl.now = 10
      const text = mountItem().text()
      expect(text).toContain('overdue_by_hours:{"hours":1}')
      expect(text).toContain('(dt:2000)')
      expect(text).not.toContain('due_in_hours')
    })

    it('shows a green due-in clock while the end time is still ahead', () => {
      ctl.now = 1
      const wrapper = mountItem()
      expect(wrapper.text()).toContain('due_in_hours:{"hours":1}')
      expect(wrapper.find('.stub-MIcon.text-secondary-green').exists()).toBe(true)
      expect(wrapper.text()).not.toContain('overdue_by_hours')
    })

    it('shows neither once the task is done', () => {
      ctl.now = 10
      const text = mountItem({ statusId: 9 }).text()
      expect(text).not.toContain('overdue_by_hours')
      expect(text).not.toContain('due_in_hours')
    })

    it('shows neither when the task has no end time', () => {
      ctl.now = 10
      const text = mountItem({ timeRange: { startTime: 500 } }).text()
      expect(text).not.toContain('overdue_by_hours')
      expect(text).not.toContain('due_in_hours')
    })

    it.each([
      [50, true],
      [100, false],
    ])('summary at %s%% complete is overdue=%s', (completion, overdue) => {
      ctl.now = 10
      const wrapper = mountItem({ type: 'summary_task', completion })
      expect(wrapper.text().includes('overdue_by_hours')).toBe(overdue)
    })

    it.each([
      [{ completion: '100' }, 1, 'var(--secondary-green)'],
      [{ completion: '20' }, 10, 'var(--secondary-red)'],
      [{ completion: '20' }, 1, 'var(--primary)'],
    ])('progress colour for %j at now=%s is %s', (over, now, colour) => {
      ctl.now = now
      expect(mountItem(over).findComponent({ name: 'ProgressViewer' }).props('strokeColor')).toBe(
        colour
      )
    })
  })

  describe('header and date range', () => {
    it.each([
      [false, false, 'chevron-right'],
      [false, true, 'chevron-left'],
      [true, false, 'chevron-down'],
    ])('summary expanded=%s rtl=%s uses %s', (expanded, rtl, icon) => {
      ctl.rtl.value = rtl
      const wrapper = mountItem({ type: 'summary_task', expanded })
      expect(wrapper.find(`.stub-MIcon[name="${icon}"]`).exists()).toBe(true)
    })

    it.each([
      [{ timeRange: { startTime: 500, endTime: 2000 } }, 'dt:500 → dt:2000'],
      [{ timeRange: { startTime: 500, endTime: 500 } }, 'dt:500'],
      [{ timeRange: { startTime: 0, endTime: 2000 } }, 'dt:2000'],
      [{ timeRange: {} }, '---'],
      [{ timeRange: undefined }, '---'],
    ])('date range for %j is %s', (over, text) => {
      const wrapper = mountItem(over)
      expect(wrapper.find('.detail-value').text()).toBe(text)
    })

    it('shows a milestone as a single date with a diamond instead of the colour picker', () => {
      const wrapper = mountItem(
        { taskTypeId: 7 },
        { taskTypeOptions: [{ systemName: 'Milestone', id: 7 }] }
      )
      expect(wrapper.findComponent({ name: 'ColorPicker' }).exists()).toBe(false)
      expect(wrapper.text()).toContain('milestone')
      expect(wrapper.find('.detail-value').text()).toBe('dt:2000')
    })

    it('emits a colour update from the picker', () => {
      const wrapper = mountItem()
      wrapper.findComponent({ name: 'ColorPicker' }).vm.$emit('update:modelValue', '#fff')
      expect(wrapper.emitted('update')[0][0]).toEqual({
        type: 'task',
        taskId: 1,
        taskParentId: 0,
        taskParentModel: 'project',
        color: '#fff',
      })
    })
  })

  describe('children', () => {
    const kids = (closed) => [child(2, { statusId: closed ? 9 : 1 }), child(3, { statusId: 9 })]

    it.each([
      [true, '2/2', 'plan-tag--success'],
      [false, '1/2', 'plan-tag--neutral'],
    ])('all closed=%s shows %s', (allClosed, label, cls) => {
      const wrapper = mountItem({ children: kids(allClosed) })
      const tag = wrapper.findAll('span').find((s) => s.text() === label)
      expect(tag.classes()).toContain(cls)
    })

    it.each([
      [true, 'collapse'],
      [false, 'expand'],
    ])('expanded=%s gives a %s button wired to toggleExpand', async (expanded, label) => {
      const wrapper = mountItem({ children: kids(false), expanded })
      const btn = wrapper.find(`[aria-label="${label}"]`)
      await btn.trigger('click')
      expect(wrapper.props('toggleExpand')).toHaveBeenCalledTimes(1)
    })

    it('shows the drag grip only for editable leaf rows', () => {
      expect(mountItem().find('.plan-item__grip').exists()).toBe(true)
      expect(mountItem({}, { disabled: true }).find('.plan-item__grip').exists()).toBe(false)
      expect(
        mountItem({ children: kids(false) })
          .find('.plan-item__grip')
          .exists()
      ).toBe(false)
    })

    it('clicking a summary header toggles it', async () => {
      const wrapper = mountItem({ type: 'summary_task' })
      await wrapper.find('.plan-item').trigger('click')
      expect(wrapper.props('toggleExpand')).toHaveBeenCalled()
    })
  })

  describe('done checkbox', () => {
    it.each([
      [{ close: true }, 1, true],
      [{ close: false }, 1, false],
      [{ reopen: true }, 9, true],
      [{ reopen: false }, 9, false],
    ])('perms %j with statusId %s shows checkbox=%s', (perms, statusId, shown) => {
      Object.assign(ctl.perms, perms)
      const wrapper = mountItem({ statusId })
      expect(wrapper.findComponent({ name: 'MCheckbox' }).exists()).toBe(shown)
    })

    it('is hidden when disabled or when the workspace has no closed status', () => {
      expect(mountItem({}, { disabled: true }).findComponent({ name: 'MCheckbox' }).exists()).toBe(
        false
      )
      ctl.statuses = {}
      expect(mountItem().findComponent({ name: 'MCheckbox' }).exists()).toBe(false)
    })

    it.each([
      [1, 'close', 9],
      [9, 'reopen', 1],
    ])('statusId %s toggles via "%s" to status %s', (statusId, label, target) => {
      const wrapper = mountItem({ statusId })
      const box = wrapper.findComponent({ name: 'MCheckbox' })
      expect(box.attributes('aria-label')).toBe(label)
      box.vm.$emit('change')
      expect(wrapper.emitted('update')[0][0]).toEqual({
        type: 'task',
        taskId: 1,
        taskParentId: 0,
        taskParentModel: 'project',
        statusId: target,
      })
    })

    it('does nothing when the target status cannot be found', () => {
      const wrapper = mountItem({ statusId: 9 })
      ctl.statuses = { closed: { id: 9 } }
      wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change')
      expect(wrapper.emitted('update')).toBeUndefined()
    })
  })

  describe('row actions gating', () => {
    it.each([
      [{ disabled: false, update: true, statusId: 1 }, true],
      [{ disabled: false, update: false, statusId: 1 }, false],
      [{ disabled: false, update: true, statusId: 9 }, false],
      [{ disabled: true, update: true, statusId: 1 }, false],
    ])('edit button for %j is shown=%s', async ({ disabled, update, statusId }, shown) => {
      ctl.perms.update = update
      const wrapper = mountItem({ statusId }, { disabled })
      const btn = wrapper.find('[aria-label="edit"]')
      expect(btn.exists()).toBe(shown)
      if (shown) {
        await btn.trigger('click')
        expect(wrapper.emitted('edit')[0][0]).toMatchObject({ taskId: 1 })
      }
    })

    it.each([
      [true, true, false, true],
      [false, true, false, false],
      [true, false, false, false],
      [true, true, true, false],
    ])(
      'allowDelete=%s canArchive=%s disabled=%s shows delete=%s',
      (allow, archive, disabled, shown) => {
        ctl.allowDelete.value = allow
        ctl.perms.archive = archive
        const wrapper = mountItem({}, { disabled })
        expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(shown)
      }
    )

    it('delete confirmation emits remove with the item', () => {
      const wrapper = mountItem()
      wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(wrapper.emitted('remove')[0][0]).toMatchObject({ taskId: 1 })
    })

    it.each([
      [{}, 'confirm_remove_item:{"item":"task"}'],
      [{ taskTypeId: 7 }, 'confirm_remove_item:{"item":"milestone"}'],
      [{ children: [child(2)] }, 'confirm_remove_task:{"type":"task"}'],
      [{ type: 'summary_task' }, 'confirm_remove_task:{"type":"summary_task"}'],
    ])('delete message for %j', (over, message) => {
      const wrapper = mountItem(over, { taskTypeOptions: [{ systemName: 'Milestone', id: 7 }] })
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).attributes('message')).toBe(message)
    })

    it('shows a dependency drawer only when the task has links, and relays its change', () => {
      expect(mountItem().findComponent({ name: 'DependencyViewDrawer' }).exists()).toBe(false)
      expect(
        mountItem({ type: 'summary_task', predecessors: [2] })
          .findComponent({ name: 'DependencyViewDrawer' })
          .exists()
      ).toBe(false)
      const wrapper = mountItem({ predecessors: [2] })
      wrapper
        .findComponent({ name: 'DependencyViewDrawer' })
        .vm.$emit('change', { taskId: 1, predecessors: [] })
      expect(wrapper.emitted('update')[0][0]).toEqual({ taskId: 1, predecessors: [] })
    })

    it('relays updates made inside the task drawer', () => {
      const wrapper = mountItem()
      wrapper.findComponent({ name: 'FlotoTaskDrawer' }).vm.$emit('update', { subject: 'new' })
      expect(wrapper.emitted('update')[0][0]).toEqual({ subject: 'new' })
    })
  })

  describe('action menu', () => {
    const link = (wrapper, text) => wrapper.findAll('a').find((a) => a.text().includes(text))

    it('a summary offers add task and add milestone, but no dependencies', async () => {
      const wrapper = mountItem({ type: 'summary_task' })
      expect(link(wrapper, 'add_predecessors')).toBeUndefined()
      await link(wrapper, 'add_milestone').trigger('click')
      expect(wrapper.emitted('add-action')[0]).toEqual([
        'milestone',
        expect.objectContaining({ type: 'summary_task' }),
      ])
      await link(wrapper, 'add_task').trigger('click')
      expect(wrapper.emitted('add-action')[1][0]).toBe('task')
    })

    it('a top-level task offers add sub task, a nested one does not', async () => {
      const top = mountItem()
      await link(top, 'add_sub_task').trigger('click')
      expect(top.emitted('add-action')[0][0]).toBe('task')

      const nested = mountItem({ taskParentModel: 'task' })
      expect(link(nested, 'add_sub_task')).toBeUndefined()
      expect(link(nested, 'add_predecessors')).toBeDefined()
    })

    it('a milestone type item still lists add_task under the project', () => {
      const wrapper = mountItem({ type: 'milestone' })
      expect(link(wrapper, 'add_task')).toBeDefined()
    })

    it('keeps the menu for a nested task because dependencies are still addable', () => {
      expect(mountItem({ taskParentModel: 'task' }).find('.stub-MDropdown').exists()).toBe(true)
    })

    it('hides the whole actions block when disabled', () => {
      expect(mountItem({}, { disabled: true }).find('.stub-MDropdown').exists()).toBe(false)
    })
  })

  describe('dependency drawer', () => {
    const link = (wrapper, text) => wrapper.findAll('a').find((a) => a.text().includes(text))
    // Tasks 2 and 3 are excluded: another task already lists 2 as successor and 3 as predecessor.
    const tasks = [
      item,
      child(2, { timeRange: { startTime: 100, endTime: 400 } }),
      child(3, { timeRange: { startTime: 2500, endTime: 3000 } }),
      child(4, { type: 'summary_task', timeRange: { startTime: 100, endTime: 200 } }),
      child(5, { timeRange: { startTime: 50, endTime: 90 }, successors: [2] }),
      child(6, { timeRange: { startTime: 2600, endTime: 2700 }, predecessors: [3] }),
    ]

    it('is closed until a dependency is chosen', () => {
      const wrapper = mountItem()
      expect(wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$attrs.open).toBe(false)
    })

    it.each([
      ['add_predecessors', 'predecessors', [5]],
      ['add_successors', 'successors', [6]],
    ])('%s offers only compatible tasks and submits %s', async (menuText, key, expectedIds) => {
      const wrapper = mountItem({ [key]: [] }, { tasks })
      await link(wrapper, menuText).trigger('click')
      expect(wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$attrs.open).toBe(true)

      const list = wrapper.findComponent({ name: 'DependencySelectionList' })
      expect(list.props('tasks').map((t) => t.taskId)).toEqual(expectedIds)

      list.vm.$emit('update:modelValue', expectedIds)
      await wrapper.vm.$nextTick()
      await wrapper.find('#add-btn').trigger('click')
      expect(wrapper.emitted('update')[0][0]).toMatchObject({ taskId: 1, [key]: expectedIds })
    })

    it('starts from the already linked ids and closes on hide', async () => {
      const wrapper = mountItem({ predecessors: [2] }, { tasks })
      await link(wrapper, 'add_predecessors').trigger('click')
      expect(
        wrapper.findComponent({ name: 'DependencySelectionList' }).props('modelValue')
      ).toEqual([2])
      wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$attrs.open).toBe(false)
    })
  })
})
