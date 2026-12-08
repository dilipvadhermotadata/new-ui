import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

const ctl = vi.hoisted(() => ({
  modules: { getModuleRoute: () => '/x' },
  statuses: {},
}))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ modules: ctl.modules }) }))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: {
      value: [
        { key: 1, systemName: 'Open' },
        { key: 2, systemName: 'Closed' },
      ],
    },
    taskStatus: {
      value: [
        { key: 5, systemName: 'Not Started' },
        { key: 6, systemName: 'Closed' },
        { key: 7, systemName: 'Working' },
      ],
    },
  }),
}))
const link = vi.hoisted(() => vi.fn())
vi.mock('@/utils/get-module-detail-link', () => ({ getDetailLinkForModule: link }))

const { TitleStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    TitleStub: defineComponent({
      name: 'ResourceListTitle',
      props: ['name', 'externalLink', 'internalLink', 'link'],
      setup: (p) => () => h('div', { class: 'title' }, p.name),
    }),
  }
})
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  __esModule: true,
  default: TitleStub,
}))

import KanbanItem from '../kanban-item.vue'

const LinkStub = defineComponent({
  name: 'FlotoLink',
  props: ['to', 'disabled', 'target'],
  setup:
    (_, { slots }) =>
    () =>
      h('a', { class: 'flink' }, slots.default?.()),
})
const DueStub = defineComponent({
  name: 'FlotoDueDatePicker',
  props: ['modelValue', 'moduleName', 'statusId'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'due' }, slots['after-text']?.()),
})
const TriggerStub = defineComponent({
  name: 'FlotoDropdownTrigger',
  emits: ['color'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'trig' }, slots.icon?.()),
})
const PickerStub = (name) =>
  defineComponent({
    name,
    props: ['modelValue', 'groupId'],
    setup:
      (_, { slots }) =>
      () =>
        h('div', { class: name }, slots.trigger?.({ currentItem: { avatar: 'me.png' } })),
  })

const ITEM = {
  id: 1,
  name: 'REQ-1',
  subject: 'Sub',
  statusId: 1,
  priorityId: 2,
  dueBy: -500,
  technicianId: 5,
  groupId: 10,
  archived: false,
  moduleName: 'request',
  timeRange: { endTime: 900 },
}

let wrappers = []
const mountItem = (item = {}, moduleName = 'request', props = {}) => {
  const wrapper = mount(KanbanItem, {
    props: { item: { ...ITEM, ...item }, moduleName, ...props },
    global: {
      stubs: {
        FlotoLink: LinkStub,
        FlotoDueDatePicker: DueStub,
        FlotoDropdownTrigger: TriggerStub,
        FlotoPriorityPicker: PickerStub('FlotoPriorityPicker'),
        FlotoTechnicianPicker: PickerStub('FlotoTechnicianPicker'),
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const titleLink = (w) => w.findComponent(TitleStub).props('link')

beforeEach(() => {
  vi.clearAllMocks()
  ctl.modules = { getModuleRoute: () => '/x' }
  link.mockImplementation((mod, id) => ({ link: { name: `${mod}-detail`, params: { id } } }))
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('opening a card', () => {
  it('emits edit with the item, adding the requester name on requests', async () => {
    const w = mountItem({ requesterData: { name: 'Asha' } })
    await w.trigger('click')
    expect(w.emitted('edit')[0][0]).toMatchObject({ id: 1, requester: 'Asha' })
  })

  it('requests without requester data get an undefined requester', async () => {
    const w = mountItem()
    await w.trigger('click')
    expect(w.emitted('edit')[0][0]).toHaveProperty('requester', undefined)
  })

  it('does not add a requester for other modules', async () => {
    const w = mountItem({ moduleName: 'project', requesterData: { name: 'Asha' } }, 'task')
    await w.trigger('click')
    expect(w.emitted('edit')[0][0]).not.toHaveProperty('requester')
  })

  it('archived cards are inert and not styled as clickable', async () => {
    const w = mountItem({ archived: true })
    await w.trigger('click')
    expect(w.emitted('edit')).toBeUndefined()
    expect(w.classes()).not.toContain('cursor-pointer')
    expect(mountItem().classes()).toContain('cursor-pointer')
  })

  it('task cards in an automation status cannot be opened', async () => {
    const w = mountItem({ statusId: 5, moduleName: 'request' }, 'task')
    await w.trigger('click')
    expect(w.emitted('edit')).toBeUndefined()
  })

  it('project-owned tasks in that status still open', async () => {
    const w = mountItem({ statusId: 5, moduleName: 'project' }, 'task')
    await w.trigger('click')
    expect(w.emitted('edit')).toHaveLength(1)
  })

  it('other task statuses open normally', async () => {
    const w = mountItem({ statusId: 7, moduleName: 'request' }, 'task')
    await w.trigger('click')
    expect(w.emitted('edit')).toHaveLength(1)
  })

  it('shows an overlay while being edited', () => {
    expect(mountItem({}, 'request', { isEditing: true }).find('.editing-item').exists()).toBe(true)
    expect(mountItem().find('.editing-item').exists()).toBe(false)
  })
})

describe('detail link', () => {
  it('links the title to the module detail', () => {
    const w = mountItem()
    expect(titleLink(w)).toEqual({ name: 'request-detail', params: { id: 1 } })
    expect(link).toHaveBeenCalledWith('request', 1, ctl.modules, 'request')
    expect(w.findComponent(TitleStub).props()).toMatchObject({
      name: 'REQ-1',
      internalLink: false,
    })
  })

  it.each([
    ['archived', { archived: true }, 'request'],
    ['automation status', { statusId: 5, moduleName: 'request' }, 'task'],
  ])('has no link when %s', (_n, item, mod) => {
    expect(titleLink(mountItem(item, mod))).toBeUndefined()
  })

  it('has no link before the router modules are ready', () => {
    ctl.modules = {}
    expect(titleLink(mountItem())).toBeUndefined()
  })

  it('has no link when the link cannot be built', () => {
    link.mockImplementation(() => {
      throw new Error('no route')
    })
    expect(titleLink(mountItem())).toBeUndefined()
  })
})

describe('parent task link', () => {
  const task = { moduleName: 'change', parentId: 40, reference: 'CHG-40', statusId: 7 }

  it('links to the parent and labels it with its reference', () => {
    const w = mountItem(task, 'task')
    expect(w.findComponent(LinkStub).text()).toBe('CHG-40')
    expect(w.findComponent(LinkStub).props('to')).toEqual({
      name: 'change-detail',
      params: { id: 40 },
    })
    expect(link).toHaveBeenCalledWith('change', 40, ctl.modules, 'change')
  })

  it('has no parent link without a parent', () => {
    expect(
      mountItem({ ...task, parentId: undefined }, 'task')
        .findComponent(LinkStub)
        .exists()
    ).toBe(false)
  })

  it.each([
    ['archived', { archived: true }, true],
    ['automation status', { statusId: 5 }, true],
    ['neither', {}, false],
  ])('parent link disabled when %s', (_n, extra, disabled) => {
    expect(
      mountItem({ ...task, ...extra }, 'task')
        .findComponent(LinkStub)
        .props('disabled')
    ).toBe(disabled)
  })

  it('has no target when the link cannot be built or modules are missing', () => {
    link.mockImplementation(() => {
      throw new Error('x')
    })
    expect(mountItem(task, 'task').findComponent(LinkStub).props('to')).toBeUndefined()
    link.mockImplementation((m) => ({ link: m }))
    ctl.modules = {}
    expect(mountItem(task, 'task').findComponent(LinkStub).props('to')).toBeUndefined()
  })
})

describe('due date', () => {
  it('non-task cards always show the due date from dueBy, as an absolute time', () => {
    const w = mountItem()
    const due = w.findComponent(DueStub)
    expect(due.props()).toMatchObject({ modelValue: -500, moduleName: 'request', statusId: 1 })
    expect(due.text()).toBe('dt:500')
  })

  it('task cards use the end time and hide without one', () => {
    const withEnd = mountItem({ timeRange: { endTime: 900 }, statusId: 7 }, 'task')
    expect(withEnd.findComponent(DueStub).props('modelValue')).toBe(900)
    expect(mountItem({ timeRange: {}, statusId: 7 }, 'task').findComponent(DueStub).exists()).toBe(
      false
    )
  })

  it('hides the due date on a task that closed before its deadline', () => {
    const early = mountItem({ timeRange: { endTime: 900 }, closedAt: 100, statusId: 6 }, 'task')
    expect(early.findComponent(DueStub).exists()).toBe(false)
    const late = mountItem({ timeRange: { endTime: 900 }, closedAt: 1000, statusId: 6 }, 'task')
    expect(late.findComponent(DueStub).exists()).toBe(true)
    const stillOpen = mountItem({ timeRange: { endTime: 900 }, closedAt: 100, statusId: 7 }, 'task')
    expect(stillOpen.findComponent(DueStub).exists()).toBe(true)
  })

  it('modules with no status list have no status name to compare', () => {
    expect(
      mountItem({ timeRange: { endTime: 900 }, closedAt: 100 }, 'project')
        .findComponent(DueStub)
        .exists()
    ).toBe(true)
  })
})

describe('people and priority', () => {
  it('shows the assignee in their group and the priority', () => {
    const w = mountItem()
    expect(w.findComponent({ name: 'FlotoTechnicianPicker' }).props()).toMatchObject({
      modelValue: 5,
      groupId: 10,
    })
    expect(w.findComponent({ name: 'FlotoPriorityPicker' }).props('modelValue')).toBe(2)
  })

  it('accepts the colour the priority trigger reports', () => {
    const w = mountItem()
    expect(() => w.findAllComponents(TriggerStub)[0].vm.$emit('color', '#f00')).not.toThrow()
  })
})
