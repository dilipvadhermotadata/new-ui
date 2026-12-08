import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/filters/datetime', () => ({ default: () => 'DATE' }))
vi.mock('@/filters/timeago', () => ({ default: () => 'AGO' }))

const ctl = vi.hoisted(() => ({
  portal: null,
  user: null,
  taskStatus: null,
  allowDelete: null,
  allowReopen: null,
  portalFields: [],
  requesterFields: [],
  perms: { canUpdateTask: true, canReopenTask: true, canArchiveTask: true },
  worklogAccess: '',
  statuses: { open: { id: 1 }, closed: { id: 9 } },
}))

vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  ctl.user = ref({ id: 3 })
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal, user: ctl.user }) }
})
vi.mock('@/state/status/helpers', async () => {
  const { ref } = await import('vue')
  ctl.taskStatus = ref([])
  return {
    useStatusComputed: () => ({ taskStatus: ctl.taskStatus }),
    useStatusMethods: () => ({ findTaskStatus: (n) => ctl.statuses[n] }),
  }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  ctl.allowDelete = ref(true)
  ctl.allowReopen = ref(true)
  return {
    usePreferenceComputed: () => ({
      allowUserToDeleteTasks: ctl.allowDelete,
      allowUserToReopenClosedTasks: ctl.allowReopen,
    }),
  }
})
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ getPortalFields: () => ctl.portalFields }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({ getWorklogAccess: () => ctl.worklogAccess }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canUpdateTask: () => ctl.perms.canUpdateTask,
    canReopenTask: () => ctl.perms.canReopenTask,
    canArchiveTask: () => ctl.perms.canArchiveTask,
  }),
}))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({}) }))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: () => ctl.requesterFields,
}))

const detailLink = vi.hoisted(() => vi.fn())
vi.mock('@/utils/get-module-detail-link', () => ({ getDetailLinkForModule: detailLink }))

const api = vi.hoisted(() => ({ getTaskApi: vi.fn(), getWorklogTotalTimeApi: vi.fn() }))
vi.mock('../api', () => api)
const ticketApi = vi.hoisted(() => ({ getTaskResourceDetailApi: vi.fn() }))
vi.mock('@/modules/ticket/ticket-api', () => ticketApi)

const { mk } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const mk = (name, props = [], emits = []) =>
    defineComponent({
      name,
      props,
      emits,
      setup:
        (_, { slots }) =>
        () =>
          h('div', { class: `c-${name}` }, [slots.default?.(), slots['before-add-controls']?.()]),
    })
  return { mk }
})
vi.mock('../task.vue', () => ({
  __esModule: true,
  default: mk(
    'Task',
    ['task', 'allowEdit', 'disabled', 'allowTaskHeader', 'allowDelete', 'isInActiveTask', 'layout'],
    ['update']
  ),
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  __esModule: true,
  default: mk('ConversationContainerV2', [
    'resource',
    'disabled',
    'allowedTypes',
    'moduleName',
    'resourceId',
  ]),
}))
vi.mock('@/components/worklog/worklog-container.vue', () => ({
  __esModule: true,
  default: mk(
    'WorkLogContainer',
    ['disabled', 'moduleName', 'resourceId', 'customRules', 'resource'],
    ['refresh-worklog']
  ),
}))
vi.mock('@/components/check-list/check-list-container.vue', () => ({
  __esModule: true,
  default: mk('CheckListContainer', ['resource', 'disabled', 'moduleName', 'resourceId']),
}))
vi.mock('@/components/resource/resource-list-title-with-status.vue', () => ({
  __esModule: true,
  default: mk('ResourceListTitleWithStatus', ['moduleName', 'useLink', 'link', 'resource']),
}))
vi.mock('@/components/additional-information/additional-info-expandable.vue', () => ({
  __esModule: true,
  default: mk('AdditionalInfoWithExpand', ['resource', 'moduleName']),
}))
vi.mock('../../audit/audit-container.vue', () => ({
  __esModule: true,
  default: mk('AuditContainer', ['moduleName', 'resourceId', 'createdAt']),
}))

import BaseTaskDrawer from '../_base-task-drawer.vue'

const hide = vi.fn()
const DrawerStub = defineComponent({
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide', 'show'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'drawer' }, [
        slots.trigger?.({ show: 1 }),
        slots.title?.(),
        slots.default?.(),
        slots.actions?.({ hide }),
      ]),
})
const DeleteStub = defineComponent({
  name: 'FlotoDeleteBtn',
  props: ['message', 'disabled'],
  emits: ['confirm'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'del' }, slots.default?.()),
})

const TASK = {
  id: 5,
  name: 'TSK-5',
  subject: 'Do it',
  moduleName: 'request',
  parentId: 9,
  statusId: 1,
  description: 'desc',
  createdAt: 1,
  owner: 2,
}

let wrappers = []
const mountDrawer = (props = {}, slots = {}) => {
  const wrapper = mount(BaseTaskDrawer, {
    props: { defaultTask: TASK, ...props },
    slots,
    global: {
      stubs: {
        FlotoDrawer: DrawerStub,
        FlotoDeleteBtn: DeleteStub,
        MTooltip: slotStub('MTooltip'),
        MTabPane: slotStub('MTabPane'),
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const comp = (w, name) => w.findComponent({ name })
const open = async (w) => {
  comp(w, 'FlotoDrawer').vm.$emit('show')
  await flushPromises()
}
const state = (w) => w.vm.$.setupState

beforeEach(() => {
  vi.clearAllMocks()
  ctl.portal.value = false
  ctl.user.value = { id: 3 }
  ctl.taskStatus.value = []
  ctl.allowDelete.value = true
  ctl.allowReopen.value = true
  ctl.portalFields = []
  ctl.requesterFields = []
  ctl.perms = { canUpdateTask: true, canReopenTask: true, canArchiveTask: true }
  ctl.worklogAccess = ''
  api.getTaskApi.mockResolvedValue({ ...TASK, id: 77 })
  api.getWorklogTotalTimeApi.mockResolvedValue({
    worklogTotalTime: '2h',
    estimatedTime: '4h',
    remainingTime: '2h',
  })
  ticketApi.getTaskResourceDetailApi.mockResolvedValue({ id: 9, name: 'REQ-9' })
  detailLink.mockReturnValue({ link: '/request/9' })
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('loading the task', () => {
  it('uses the supplied task and only loads its related resource on show', async () => {
    const w = mountDrawer()
    await open(w)
    expect(api.getTaskApi).not.toHaveBeenCalled()
    expect(ticketApi.getTaskResourceDetailApi).toHaveBeenCalledWith('request', 9)
    const related = comp(w, 'ResourceListTitleWithStatus')
    expect(related.props()).toMatchObject({
      moduleName: 'request',
      useLink: true,
      link: '/request/9',
      resource: { id: 9 },
    })
    expect(detailLink).toHaveBeenCalledWith('request', 9, expect.anything())
  })

  it('fetches the task by id when none was supplied, then loads its resource', async () => {
    const w = mountDrawer({
      defaultTask: undefined,
      moduleName: 'request',
      parentId: 9,
      taskId: 77,
    })
    await open(w)
    expect(api.getTaskApi).toHaveBeenCalledWith('request', 9, 77)
    expect(state(w).task.id).toBe(77)
    expect(ticketApi.getTaskResourceDetailApi).toHaveBeenCalledWith('request', 9)
    expect(w.text()).toContain('TSK-5')
  })

  it('loads project time totals for project tasks', async () => {
    const w = mountDrawer({ defaultTask: { ...TASK, moduleName: 'project' } })
    await open(w)
    expect(api.getWorklogTotalTimeApi).toHaveBeenCalledWith(5)
    expect(state(w).worklogTotalTime).toBe('2h')
  })

  it.each([
    ['service catalog tasks', { moduleName: 'service_catalog' }, {}],
    ['archived parents', {}, { isResourceArchived: true }],
    ['tasks with no parent', { parentId: undefined }, {}],
  ])('does not load the related resource for %s', async (_n, task, props) => {
    const w = mountDrawer({ defaultTask: { ...TASK, ...task }, ...props })
    await open(w)
    expect(ticketApi.getTaskResourceDetailApi).not.toHaveBeenCalled()
    expect(comp(w, 'ResourceListTitleWithStatus').exists()).toBe(false)
  })

  it('names the related resource after the prop module, then request, when the task has none', async () => {
    const a = mountDrawer({ defaultTask: { ...TASK, moduleName: undefined }, moduleName: 'change' })
    await open(a)
    expect(comp(a, 'ResourceListTitleWithStatus').props('moduleName')).toBe('change')
    const b = mountDrawer({ defaultTask: { ...TASK, moduleName: undefined } })
    await open(b)
    expect(comp(b, 'ResourceListTitleWithStatus').props('moduleName')).toBe('request')
  })

  it('has no resource link without a parent module or parent id', async () => {
    const w = mountDrawer({ defaultTask: { ...TASK, moduleName: undefined, parentId: undefined } })
    expect(state(w).resourceLink).toBeUndefined()
    expect(detailLink).not.toHaveBeenCalled()
  })

  it('swaps in a new default task only when it has an id', async () => {
    const w = mountDrawer()
    await w.setProps({ defaultTask: { id: 6, name: 'TSK-6', moduleName: 'request' } })
    expect(state(w).task.name).toBe('TSK-6')
    await w.setProps({ defaultTask: { name: 'no id' } })
    expect(state(w).task.name).toBe('TSK-6')
  })

  it('tells the host when the drawer closes', () => {
    const w = mountDrawer()
    comp(w, 'FlotoDrawer').vm.$emit('hide')
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('renders the host trigger slot', () => {
    const w = mountDrawer({}, { trigger: '<button class="host-trigger" />' })
    expect(w.find('.host-trigger').exists()).toBe(true)
  })
})

describe('header', () => {
  it('shows name, subject, creator and age', () => {
    const w = mountDrawer()
    expect(w.text()).toContain('TSK-5')
    expect(w.text()).toContain('Do it')
    expect(w.text()).toContain('DATE')
    expect(w.text()).toContain('AGO')
  })

  it('omits the creator line without an owner or creation time', () => {
    const w = mountDrawer({ defaultTask: { ...TASK, owner: undefined } })
    expect(w.text()).not.toContain('AGO')
    expect(mountDrawer({ defaultTask: { ...TASK, createdAt: undefined } }).text()).not.toContain(
      'AGO'
    )
  })
})

describe('tabs', () => {
  it('shows details, comments, work log, checklist and audit for a supported ticket task', () => {
    const w = mountDrawer()
    for (const n of [
      'Task',
      'ConversationContainerV2',
      'WorkLogContainer',
      'CheckListContainer',
      'AuditContainer',
    ]) {
      expect(comp(w, n).exists()).toBe(true)
    }
  })

  it('hides comments and work log on request, and checklist for unsupported modules', () => {
    const w = mountDrawer({
      hideConversation: true,
      hideWork: true,
      defaultTask: { ...TASK, moduleName: 'knowledge' },
    })
    expect(comp(w, 'ConversationContainerV2').exists()).toBe(false)
    expect(comp(w, 'WorkLogContainer').exists()).toBe(false)
    expect(comp(w, 'CheckListContainer').exists()).toBe(false)
    expect(comp(w, 'Task').props('isInActiveTask')).toBe(true)
  })

  it('hides the audit trail for change tasks seen from the portal only', () => {
    const change = { ...TASK, moduleName: 'change' }
    expect(comp(mountDrawer({ defaultTask: change }), 'AuditContainer').exists()).toBe(true)
    ctl.portal.value = true
    expect(comp(mountDrawer({ defaultTask: change }), 'AuditContainer').exists()).toBe(false)
    expect(comp(mountDrawer(), 'AuditContainer').exists()).toBe(true)
  })

  it.each([
    ['neither flag', {}, false, false],
    ['disabled', { disabled: true }, true, true],
    ['details disabled', { detailsDisabled: true }, false, true],
  ])('editability with %s', (_n, props, commentsLocked, taskLocked) => {
    const w = mountDrawer(props)
    expect(comp(w, 'ConversationContainerV2').props('disabled')).toBe(commentsLocked)
    expect(comp(w, 'Task').props('disabled')).toBe(taskLocked)
  })

  it('locks comments and work log without update permission', () => {
    ctl.perms.canUpdateTask = false
    const w = mountDrawer()
    expect(comp(w, 'ConversationContainerV2').props('disabled')).toBe(true)
    expect(comp(w, 'WorkLogContainer').props('disabled')).toBe(true)
  })

  it('re-emits task updates', () => {
    const w = mountDrawer()
    comp(w, 'Task').vm.$emit('update', { subject: 'x' })
    expect(w.emitted('update')[0][0]).toEqual({ subject: 'x' })
  })

  it('shows description for staff, and for portal users only with field access', () => {
    expect(comp(mountDrawer(), 'FlotoRichEditor').exists()).toBe(true)
    ctl.portal.value = true
    expect(comp(mountDrawer(), 'FlotoRichEditor').exists()).toBe(false)
    ctl.portalFields = [{ paramName: 'description' }, { key: 'other' }]
    ctl.requesterFields = []
    expect(comp(mountDrawer(), 'FlotoRichEditor').exists()).toBe(false)
    ctl.requesterFields = [{ paramName: 'description' }]
    expect(comp(mountDrawer(), 'FlotoRichEditor').exists()).toBe(true)
    expect(
      comp(mountDrawer({ defaultTask: { ...TASK, description: '' } }), 'FlotoRichEditor').exists()
    ).toBe(false)
  })

  it('lists file attachments when present', () => {
    expect(
      comp(
        mountDrawer({ defaultTask: { ...TASK, fileAttachments: [{ id: 1 }] } }),
        'FlotoAttachment'
      ).exists()
    ).toBe(true)
    expect(comp(mountDrawer(), 'FlotoAttachment').exists()).toBe(false)
  })
})

describe('work log tab', () => {
  it('non-project tasks may always log work', () => {
    expect(comp(mountDrawer(), 'WorkLogContainer').props('customRules')).toEqual({
      isAllowedWorklogAccessForTask: true,
    })
  })

  it('project tasks follow the project work-log access rule', async () => {
    ctl.worklogAccess = 'technicianId'
    const w = mountDrawer({ defaultTask: { ...TASK, moduleName: 'project' } })
    await flushPromises()
    expect(comp(w, 'WorkLogContainer').props('customRules')).toEqual({
      allowedWorklogAccess: 'technicianId',
    })
    ctl.worklogAccess = undefined
    expect(
      comp(
        mountDrawer({ defaultTask: { ...TASK, moduleName: 'project' } }),
        'WorkLogContainer'
      ).props('customRules')
    ).toEqual({ allowedWorklogAccess: '' })
  })

  it('project tasks show estimate, total and remaining time, refreshed after logging', async () => {
    const w = mountDrawer({ defaultTask: { ...TASK, moduleName: 'project' } })
    await open(w)
    expect(w.text()).toContain('4h')
    expect(w.text()).toContain('remaining_time')
    api.getWorklogTotalTimeApi.mockResolvedValue({
      worklogTotalTime: '3h',
      estimatedTime: '4h',
      remainingTime: '1h',
    })
    comp(w, 'WorkLogContainer').vm.$emit('refresh-worklog')
    await flushPromises()
    expect(w.text()).toContain('3h')
    expect(w.text()).toContain('1h')
  })

  it('hides time rows that have no value', async () => {
    api.getWorklogTotalTimeApi.mockResolvedValue({
      worklogTotalTime: '---',
      estimatedTime: undefined,
      remainingTime: '---',
    })
    const w = mountDrawer({ defaultTask: { ...TASK, moduleName: 'project' } })
    await open(w)
    expect(w.text()).not.toContain('remaining_time')
    expect(w.text()).not.toContain('estimates')
  })

  it('non-project tasks show no time summary', async () => {
    const w = mountDrawer()
    await open(w)
    expect(w.text()).not.toContain('estimates')
  })
})

describe('footer actions', () => {
  const closed = { ...TASK, statusId: 9 }
  const reopen = (w) => w.find('#reopen-btn')

  it('offers reopen on closed tasks and sends the open status on click', async () => {
    const w = mountDrawer({ defaultTask: closed })
    await reopen(w).trigger('click')
    expect(w.emitted('update')[0][0]).toMatchObject({ id: 5, statusId: 1 })
  })

  it('has no reopen for open tasks or without reopen permission', () => {
    expect(reopen(mountDrawer()).exists()).toBe(false)
    ctl.perms.canReopenTask = false
    expect(reopen(mountDrawer({ defaultTask: closed })).exists()).toBe(false)
  })

  it.each([
    ['allowed', {}, 'false'],
    ['drawer disabled', { disabled: true }, 'true'],
    ['details disabled', { detailsDisabled: true }, 'true'],
  ])('reopen disabled attr when %s', (_n, props, attr) => {
    expect(reopen(mountDrawer({ defaultTask: closed, ...props })).attributes('disabled')).toBe(attr)
  })

  it('blocks reopening a closed task when the preference forbids it', () => {
    ctl.allowReopen.value = false
    ctl.taskStatus.value = [{ key: 9, systemName: 'Closed' }]
    expect(reopen(mountDrawer({ defaultTask: closed })).attributes('disabled')).toBe('true')
    ctl.taskStatus.value = [{ key: 9, systemName: 'Done' }]
    expect(reopen(mountDrawer({ defaultTask: closed })).attributes('disabled')).toBe('false')
    ctl.taskStatus.value = []
    expect(reopen(mountDrawer({ defaultTask: closed })).attributes('disabled')).toBe('false')
  })

  it('delete confirms through to a remove event', async () => {
    const w = mountDrawer()
    comp(w, 'FlotoDeleteBtn').vm.$emit('confirm')
    expect(w.emitted('remove')).toHaveLength(1)
  })

  it.each([
    ['preference off', () => (ctl.allowDelete.value = false), {}, TASK],
    ['drawer disabled', () => {}, { disabled: true }, TASK],
    ['details disabled', () => {}, { detailsDisabled: true }, TASK],
    ['project task', () => {}, {}, { ...TASK, moduleName: 'project' }],
    ['no archive permission', () => (ctl.perms.canArchiveTask = false), {}, TASK],
  ])('no delete with %s', (_n, setup, props, task) => {
    setup()
    expect(comp(mountDrawer({ defaultTask: task, ...props }), 'FlotoDeleteBtn').exists()).toBe(
      false
    )
  })

  it('cancel hides the drawer', async () => {
    const w = mountDrawer()
    const cancel = w.findAll('.stub-MButton').find((b) => b.text() === 'cancel')
    await cancel.trigger('click')
    expect(hide).toHaveBeenCalled()
  })

  it('lets the host replace the footer and hands it the hide callback', () => {
    const w = mountDrawer(
      {},
      { actions: `<template #actions="{ hide }"><i class="host-actions" /></template>` }
    )
    expect(w.find('.host-actions').exists()).toBe(true)
    expect(w.find('#reopen-btn').exists()).toBe(false)
  })
})
