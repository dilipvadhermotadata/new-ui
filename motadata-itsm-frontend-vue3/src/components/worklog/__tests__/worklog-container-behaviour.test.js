import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({ user: null, technicians: null, requesterLicense: null }))

vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.user = ref({})
  return { useAuthComputed: () => ({ user: ctl.user }) }
})
vi.mock('@/state/technician', async () => {
  const { ref } = await import('vue')
  ctl.technicians = ref([])
  return { useTechnicianComputed: () => ({ technicianOptions: ctl.technicians }) }
})
vi.mock('@/state/license', async () => {
  const { ref } = await import('vue')
  ctl.requesterLicense = ref(false)
  return { useLicenseComputed: () => ({ hasProjectRequesterLicense: ctl.requesterLicense }) }
})
vi.mock('@/composables/useTaskPermission', () => ({ useTaskPermissions: () => ({}) }))

const api = vi.hoisted(() => ({
  getWorklogApi: vi.fn(),
  getProjectWorklogApi: vi.fn(),
  createWorklogApi: vi.fn(),
  updateWorklogApi: vi.fn(),
  deleteWorklogApi: vi.fn(),
}))
vi.mock('../api', () => api)

const usersApi = vi.hoisted(() => ({ getUsersApi: vi.fn() }))
vi.mock('@/modules/users/users-api', () => usersApi)

import Bus from '@/utils/emitter'
import WorklogContainer from '../worklog-container.vue'

const TECHS = [
  { id: 1, groups: [10] },
  { id: 2, groups: [20] },
  { id: 5, groups: [10] },
]
const technician = (over = {}) => ({
  id: 1,
  userType: 'technician',
  groups: [10],
  requesterRoles: [],
  requesterGroupId: [],
  ...over,
})
const requester = (over = {}) => ({
  id: 9,
  userType: 'requester',
  groups: [],
  requesterRoles: [1],
  requesterGroupId: [],
  ...over,
})

let wrappers = []
const item = (over = {}) => ({
  id: 7,
  technicianId: 2,
  timeBasedWorkLog: false,
  workLogState: 'stop',
  timeTaken: 0,
  description: 'short',
  timeRange: { startTime: 1700000000000, endTime: 1700003600000 },
  ...over,
})

const mountList = (props = {}, { items = [item()], editingItem = null } = {}) => {
  const crud = crudContainerStub({ items, editingItem })
  const picker = defineComponent({
    name: 'FlotoTechnicianPicker',
    props: ['modelValue', 'additionalOptions'],
    setup: () => () => h('div', { class: 'picker' }),
  })
  const wrapper = mount(WorklogContainer, {
    props: { resourceId: 100, moduleName: 'request', ...props },
    global: {
      stubs: {
        FlotoCrudContainer: crud.stub,
        FlotoTechnicianPicker: picker,
        MTooltip: slotStub('MTooltip'),
        FlotoDeleteBtn: slotStub('FlotoDeleteBtn'),
        WorkLogForm: defineComponent({
          name: 'WorkLogForm',
          props: ['worklog', 'groupId', 'resource', 'technician', 'customRules', 'resetForm'],
          setup: () => () => h('div', { class: 'wl-form' }),
        }),
      },
    },
  })
  wrappers.push(wrapper)
  return { wrapper, ...crud }
}

const editOffered = (wrapper) =>
  wrapper.find('button[aria-label="edit"], [aria-label="edit"]').exists()

beforeEach(() => {
  vi.useFakeTimers()
  ctl.user.value = technician()
  ctl.technicians.value = TECHS
  ctl.requesterLicense.value = false
  Object.values(api).forEach((fn) => fn.mockReset().mockResolvedValue({ items: [], total: 0 }))
  usersApi.getUsersApi.mockReset().mockResolvedValue({ items: [] })
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
})

describe('WorklogContainer edit access matrix', () => {
  const RESOURCE = { technicianId: 5, groupId: 10 }
  // [rule, viewer, row owner, edit offered]
  const cases = [
    ['technicianId', 'assignee', technician({ id: 5 }), 5, true],
    ['technicianId', 'non-assignee on other row', technician({ id: 1 }), 2, false],
    ['all_technician', 'technician', technician({ id: 1 }), 2, true],
    ['all_technician', 'requester', requester(), 2, false],
    ['all_requesters', 'requester with role', requester(), 2, true],
    ['all_requesters', 'requester without role', requester({ requesterRoles: [] }), 2, false],
    ['all_users', 'technician', technician(), 2, true],
    ['all_users', 'requester with role', requester(), 2, true],
    ['all_users', 'requester without role', requester({ requesterRoles: [] }), 2, false],
    ['groupId', 'group member, row in group', technician({ id: 1 }), 5, true],
    ['groupId', 'group member, row outside group', technician({ id: 1 }), 2, false],
    ['groupId', 'non-member', technician({ id: 1, groups: [99] }), 5, false],
    ['technician_or_technician_group', 'assignee on own row', technician({ id: 5 }), 5, true],
    [
      'technician_or_technician_group',
      'group member, row in group',
      technician({ id: 1 }),
      5,
      true,
    ],
    [
      'technician_or_technician_group',
      'group member, row outside group',
      technician({ id: 1 }),
      2,
      false,
    ],
    ['technician_or_technician_group', 'non-member', technician({ id: 1, groups: [99] }), 2, false],
    ['', 'any technician', technician(), 2, false],
  ]

  it.each(cases)('%s / %s -> edit offered: %s', (rule, _who, user, rowTech, expected) => {
    ctl.user.value = user
    const { wrapper } = mountList(
      { customRules: { allowedWorklogAccess: rule }, resource: RESOURCE, groupId: 10 },
      { items: [item({ technicianId: rowTech })] }
    )
    expect(editOffered(wrapper)).toBe(expected)
    if (!expected) expect(wrapper.text()).toContain('---')
  })

  it("always offers edit on the viewer's own row, even with no rule", () => {
    const { wrapper } = mountList(
      { customRules: { allowedWorklogAccess: '' }, resource: RESOURCE },
      { items: [item({ technicianId: 1 })] }
    )
    expect(editOffered(wrapper)).toBe(true)
  })

  it('offers edit on any row for task worklogs', () => {
    const { wrapper } = mountList({ customRules: { isAllowedWorklogAccessForTask: true } })
    expect(editOffered(wrapper)).toBe(true)
  })

  it('edit and delete buttons act on the row', async () => {
    const { wrapper, spies } = mountList({ customRules: { isAllowedWorklogAccessForTask: true } })
    await wrapper.find('[aria-label="edit"]').trigger('click')
    expect(spies.edit).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }))
    await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(spies.remove).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }))
  })

  it('drops the actions column when disabled', () => {
    const { wrapper } = mountList({
      disabled: true,
      customRules: { isAllowedWorklogAccessForTask: true },
    })
    expect(editOffered(wrapper)).toBe(false)
  })
})

describe('WorklogContainer API wiring', () => {
  const props = { customRules: { isAllowedWorklogAccessForTask: true } }

  it.each([
    ['create', 'createWorklogApi', 'addWorkLog', { description: 'x' }],
    ['update', 'updateWorklogApi', 'updateWorkLog', { id: 7 }],
    ['remove', 'deleteWorklogApi', 'removeWorkLog', { id: 7 }],
  ])(
    '%s calls the API, refreshes the list and emits refresh-worklog',
    async (_n, apiFn, fn, data) => {
      const { wrapper, exposed } = mountList(props)
      await wrapper.vm.$.setupState[fn](data)
      expect(api[apiFn]).toHaveBeenCalledWith('request', 100, data)
      expect(exposed.refresh).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('refresh-worklog')).toBeUndefined()
      vi.runAllTimers()
      expect(wrapper.emitted('refresh-worklog')).toHaveLength(1)
    }
  )

  it('does not refresh or emit when the API rejects', async () => {
    api.createWorklogApi.mockRejectedValue(new Error('boom'))
    const { wrapper, exposed } = mountList(props)
    await expect(wrapper.vm.$.setupState.addWorkLog({})).rejects.toThrow('boom')
    vi.runAllTimers()
    expect(exposed.refresh).not.toHaveBeenCalled()
    expect(wrapper.emitted('refresh-worklog')).toBeUndefined()
  })

  it('create sends a copy so the form model is not mutated downstream', async () => {
    const { wrapper } = mountList(props)
    const data = { description: 'x' }
    await wrapper.vm.$.setupState.addWorkLog(data)
    expect(api.createWorklogApi.mock.calls[0][2]).not.toBe(data)
  })
})

describe('WorklogContainer time taken', () => {
  it('shows 0 when nothing was tracked', () => {
    const { wrapper } = mountList({}, { items: [item({ timeTaken: 0 })] })
    expect(wrapper.find('.text-ellipsis.min-w-0').text()).toBe('0')
  })

  it.each(['start', 'pause'])('renders a %s timer as a HH:mm:ss clock', (state) => {
    const { wrapper } = mountList(
      {},
      { items: [item({ workLogState: state, timeTaken: 3725000, timeBasedWorkLog: true })] }
    )
    expect(wrapper.find('.text-ellipsis.min-w-0').text()).toBe('01:02:05')
  })

  it('renders a stopped worklog as a humanised duration, not a clock', () => {
    const { wrapper } = mountList({}, { items: [item({ timeTaken: 3725000 })] })
    const text = wrapper.find('.text-ellipsis.min-w-0').text()
    expect(text).not.toBe('01:02:05')
    expect(text).not.toBe('0')
  })

  it('shows --- for a missing end date', () => {
    const { wrapper } = mountList(
      {},
      { items: [item({ timeRange: { startTime: 1700000000000, endTime: null } })] }
    )
    expect(wrapper.text()).toContain('---')
  })
})

describe('WorklogContainer timer controls', () => {
  const timer = (state) =>
    item({ technicianId: 1, timeBasedWorkLog: true, workLogState: state, timeTaken: 1000 })
  const rule = { customRules: { isAllowedWorklogAccessForTask: true } }

  it.each([
    ['start', ['stop', 'pause']],
    ['pause', ['stop', 'start']],
  ])('a %s timer offers %j and confirming updates the state', async (state, actions) => {
    const { wrapper, spies } = mountList(rule, { items: [timer(state)] })
    const buttons = wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })
    const timerBtns = buttons.filter((b) => b.find('.control-button').exists())
    expect(timerBtns).toHaveLength(2)
    for (const action of actions) {
      expect(wrapper.find(`.control-button.${action === 'start' ? 'play' : action}`).exists()).toBe(
        true
      )
    }
    for (const [i, action] of actions.entries()) {
      await timerBtns[i].vm.$emit('confirm')
      expect(spies.update).toHaveBeenLastCalledWith(
        expect.objectContaining({ id: 7, workLogState: action }),
        expect.anything()
      )
    }
  })

  it('a stopped timer has no controls', () => {
    const { wrapper } = mountList(rule, { items: [timer('stop')] })
    expect(wrapper.find('.control-button').exists()).toBe(false)
  })

  it('the owner of a timer may control it without a rule', () => {
    const { wrapper } = mountList({}, { items: [timer('start')] })
    expect(wrapper.find('.control-button.stop').exists()).toBe(true)
  })

  it('a non-owner without access gets no controls', () => {
    const { wrapper } = mountList({}, { items: [{ ...timer('start'), technicianId: 2 }] })
    expect(wrapper.find('.control-button').exists()).toBe(false)
  })
})

describe('WorklogContainer list chrome', () => {
  const allow = { customRules: { allowedWorklogAccess: 'all_technician' } }

  it('wires refresh and add buttons to the crud callbacks', async () => {
    const { wrapper, spies } = mountList(allow)
    await wrapper.find('[aria-label="refresh"]').trigger('click')
    await wrapper.find('[aria-label="add"]').trigger('click')
    expect(spies.refreshList).toHaveBeenCalled()
    expect(spies.create).toHaveBeenCalled()
  })

  it('hides the toolbar title with hideTitle', () => {
    const { wrapper } = mountList({ ...allow, hideTitle: true })
    expect(wrapper.find('h6').exists()).toBe(false)
  })

  it('shows the toolbar title by default', () => {
    const { wrapper } = mountList(allow)
    expect(wrapper.find('h6.worklog-title').exists()).toBe(true)
  })

  it('shows only the heading when adding is not allowed', () => {
    const { wrapper } = mountList({ customRules: { allowedWorklogAccess: '' } })
    expect(wrapper.find('h6').exists()).toBe(true)
    expect(wrapper.find('[aria-label="add"]').exists()).toBe(false)
  })

  it('shows only the heading when disabled, and no add controls', () => {
    const { wrapper } = mountList({ ...allow, disabled: true })
    expect(wrapper.find('h6').exists()).toBe(true)
    expect(wrapper.find('[aria-label="add"]').exists()).toBe(false)
  })

  it('renders an affix wrapper when stickySearch is set and tracks its pinned state', async () => {
    const { wrapper } = mountList({ ...allow, stickySearch: true })
    expect(wrapper.find('.sticky-tab-header').classes()).not.toContain('pt-2')
    wrapper.vm.$.setupState.searchAffixed = true
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sticky-tab-header').classes()).toContain('pt-2')
  })

  it('renders the technician picker and descriptions in rows', () => {
    const { wrapper } = mountList({}, { items: [item({ description: 'x'.repeat(30) })] })
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('modelValue')).toBe(2)
    expect(wrapper.text()).toContain('x'.repeat(30))
  })

  it('renders add form header, submit and cancel for a new worklog', async () => {
    const { wrapper, spies } = mountList(allow, {
      editingItem: { timeBasedWorkLog: true, timeRange: {} },
    })
    expect(wrapper.text()).toContain('add_work_log')
    expect(wrapper.find('#add-update-btn').text()).toBe('start_timer')
    await wrapper.find('#add-update-btn').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    expect(spies.submit).toHaveBeenCalled()
    expect(spies.cancel).toHaveBeenCalled()
    const form = wrapper.findComponent({ name: 'WorkLogForm' })
    expect(form.props('technician')).toMatchObject({ id: 1 })
  })

  it('labels the submit button Add for a non-timer and Update when editing', () => {
    const add = mountList(allow, { editingItem: { timeBasedWorkLog: false } })
    expect(add.wrapper.find('#add-update-btn').text()).toBe('add')
    const edit = mountList(allow, { editingItem: { id: 3 } })
    expect(edit.wrapper.text()).toContain('edit_work_log')
    expect(edit.wrapper.find('#add-update-btn').text()).toBe('update')
  })
})

describe('WorklogContainer bus and CXO users', () => {
  it('opens the create form on create-worklog and refreshes on refresh-worklog-list', () => {
    const { exposed } = mountList()
    Bus.emit('create-worklog')
    expect(exposed.showCreateForm).toHaveBeenCalled()
    Bus.emit('refresh-worklog-list')
    expect(exposed.refresh).toHaveBeenCalled()
  })

  it('stops listening after unmount', () => {
    const { wrapper, exposed } = mountList()
    wrapper.unmount()
    Bus.emit('refresh-worklog-list')
    expect(exposed.refresh).not.toHaveBeenCalled()
  })

  it('loads CXO users for requester-licensed project/task and hands them to the picker', async () => {
    ctl.requesterLicense.value = true
    usersApi.getUsersApi.mockResolvedValue({ items: [{ id: 3, name: 'Cxo' }] })
    const { wrapper } = mountList({ moduleName: 'project' })
    await flushPromises()
    expect(usersApi.getUsersApi).toHaveBeenCalledWith(
      'technician',
      { onlyCxoUser: true },
      {},
      undefined,
      undefined
    )
    expect(
      wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('additionalOptions')
    ).toEqual([expect.objectContaining({ id: 3, name: 'Cxo' })])
  })

  it('tolerates a CXO response without items', async () => {
    ctl.requesterLicense.value = true
    usersApi.getUsersApi.mockResolvedValue({})
    const { wrapper } = mountList({ moduleName: 'task' })
    await flushPromises()
    expect(
      wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('additionalOptions')
    ).toEqual([])
  })

  it('does not load CXO users without the licence, or for other modules', async () => {
    mountList({ moduleName: 'project' })
    await flushPromises()
    expect(usersApi.getUsersApi).not.toHaveBeenCalled()
    wrappers.pop().unmount()
    ctl.requesterLicense.value = true
    mountList({ moduleName: 'request' })
    await flushPromises()
    expect(usersApi.getUsersApi).not.toHaveBeenCalled()
  })

  it('defaults new worklogs to the assignee under the technicianId rule', () => {
    const { wrapper } = mountList({
      customRules: { allowedWorklogAccess: 'technicianId' },
      resource: { technicianId: 5 },
    })
    expect(wrapper.vm.$.setupState.defaultWorklog.technicianId).toBe(5)
  })
})
