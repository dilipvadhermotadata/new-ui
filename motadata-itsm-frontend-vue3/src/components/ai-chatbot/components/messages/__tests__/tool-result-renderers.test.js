import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const push = vi.hoisted(() => vi.fn())
const getModuleRoute = vi.hoisted(() => vi.fn())
const portal = vi.hoisted(() => ({ value: false }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute }) }))
vi.mock('@/utils/auth', () => ({ isPortalLogin: () => portal.value }))
vi.mock('@/utils/date', () => ({
  formatRelativeDate: vi.fn((d) => `rel:${d}`),
}))
vi.mock('@/constants', () => ({ default: { REQUEST: 'request' } }))
vi.mock('../../../utils/badge', () => ({
  getPriorityBadgeStyle: vi.fn((p) => ({ color: `p:${p}` })),
  getStatusBadgeStyle: vi.fn((s, kind) => ({ color: `s:${s}:${kind || 'ticket'}` })),
}))

import TicketResultRenderer from '../tool-results/TicketResultRenderer.vue'
import TaskResultRenderer from '../tool-results/TaskResultRenderer.vue'
import ErrorResultRenderer from '../tool-results/ErrorResultRenderer.vue'
import GenericResultRenderer from '../tool-results/GenericResultRenderer.vue'

const st = (w) => w.vm.$.setupState

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  portal.value = false
  getModuleRoute.mockReturnValue({ name: 'ticket.view', params: { id: '17' } })
})

// ── TicketResultRenderer ─────────────────────────────────────────────────────

const mountTicket = (result) => shallowMount(TicketResultRenderer, { props: { result } })

describe('TicketResultRenderer — parsing the tool result', () => {
  it('reads an object result directly', () => {
    expect(st(mountTicket({ ID: 'INC-17' })).displayId).toBe('INC-17')
  })

  it('parses a JSON string result', () => {
    expect(st(mountTicket('{"ID":"INC-17"}')).displayId).toBe('INC-17')
  })

  it('treats an unparseable string as the subject', () => {
    expect(st(mountTicket('Printer is down')).ticketSubject).toBe('Printer is down')
  })

  it('falls back to an empty result when there is nothing', () => {
    const w = mountTicket(null)
    expect(st(w).displayId).toBeUndefined()
    expect(st(w).ticketSubject).toBeNull()
  })
})

describe('TicketResultRenderer — field extraction', () => {
  it.each([
    [{ ID: 'INC-1' }, 'INC-1'],
    [{ displayId: 'INC-2' }, 'INC-2'],
    [{ display_id: 'INC-3' }, 'INC-3'],
    [{ ticketNo: 'INC-4' }, 'INC-4'],
    [{ arguments: { ticketNo: 'INC-5' } }, 'INC-5'],
  ])('reads the display id from %o', (result, expected) => {
    expect(st(mountTicket(result)).displayId).toBe(expected)
  })

  it.each([
    [{ Subject: 'A' }, 'A'],
    [{ subject: 'B' }, 'B'],
    [{ arguments: { Subject: 'C' } }, 'C'],
    [{ arguments: { subject: 'D' } }, 'D'],
    [{ name: 'E' }, 'E'],
    [{ title: 'F' }, 'F'],
  ])('reads the subject from %o', (result, expected) => {
    expect(st(mountTicket(result)).ticketSubject).toBe(expected)
  })

  it.each([
    [{ Priority: 'High' }, 'High'],
    [{ priority: 'Low' }, 'Low'],
    [{ arguments: { Priority: 'Urgent' } }, 'Urgent'],
    [{ priorityName: 'Medium' }, 'Medium'],
  ])('reads the priority from %o', (result, expected) => {
    expect(st(mountTicket(result)).priority).toBe(expected)
  })

  it('reports no priority when none is given', () => {
    expect(st(mountTicket({})).priority).toBeNull()
  })

  it.each([
    [{ Status: 'Open' }, 'Open'],
    [{ status: 'Closed' }, 'Closed'],
    [{ arguments: { Status: 'Pending' } }, 'Pending'],
    [{ arguments: { status: 'Resolved' } }, 'Resolved'],
    [{ statusName: 'In Progress' }, 'In Progress'],
  ])('reads the status from %o', (result, expected) => {
    expect(st(mountTicket(result)).status).toBe(expected)
  })

  it('never mistakes the success flag for a ticket status', () => {
    // `status: 'success'` is the envelope's own field, not the ticket's
    expect(st(mountTicket({ status: 'success' })).status).toBeNull()
    expect(st(mountTicket({ status: 'success' })).isSuccess).toBe(true)
  })

  it('reports no status when none is given', () => {
    expect(st(mountTicket({})).status).toBeNull()
  })

  it('reads the assignee and requester', () => {
    const w = mountTicket({ Assignee: 'Alex', Requester: 'Sam' })
    expect(st(w).assignee).toBe('Alex')
    expect(st(w).requester).toBe('Sam')
  })

  it('reads a lowercase requester too', () => {
    expect(st(mountTicket({ requester: 'Sam' })).requester).toBe('Sam')
  })

  it('treats the --- placeholder as nobody', () => {
    const w = mountTicket({ Assignee: '---', Requester: '---' })
    expect(st(w).assignee).toBeNull()
    expect(st(w).requester).toBeNull()
  })
})

describe('TicketResultRenderer — presentation', () => {
  it('formats the created time', () => {
    expect(st(mountTicket({ createdTime: 1000 })).formattedDate).toBe('rel:1000')
  })

  it('accepts the snake-case created_at', () => {
    expect(st(mountTicket({ created_at: 2000 })).formattedDate).toBe('rel:2000')
  })

  it('falls back to now when the result carries no date', () => {
    expect(st(mountTicket({})).formattedDate).toMatch(/^rel:\d+$/)
  })

  it('shows the details block once any detail exists', () => {
    expect(st(mountTicket({ Priority: 'High' })).hasAnyDetails).toBe(true)
    expect(st(mountTicket({ Requester: 'Sam' })).hasAnyDetails).toBe(true)
    expect(st(mountTicket({})).hasAnyDetails).toBe(false)
  })

  it('hides the details block when the only names are placeholders', () => {
    expect(st(mountTicket({ Assignee: '---', Requester: '---' })).hasAnyDetails).toBe(false)
  })

  it('styles the priority and status badges from their values', () => {
    const w = mountTicket({ Priority: 'High', Status: 'Open' })
    expect(st(w).priorityBadgeStyle).toEqual({ color: 'p:High' })
    expect(st(w).statusBadgeStyle).toEqual({ color: 's:Open:ticket' })
  })

  it('always shows the notification note', () => {
    expect(st(mountTicket({})).showNotification).toBe(true)
  })
})

describe('TicketResultRenderer — navigation', () => {
  it('routes to the technician ticket view', async () => {
    const w = mountTicket({ ID: 'INC-17', url: '/t/request/17' })
    await w.find('.cursor-pointer').trigger('click')
    expect(getModuleRoute).toHaveBeenCalledWith('ticket', 'view', {
      params: { id: '17', ticketType: 'request' },
    })
    expect(push).toHaveBeenCalledWith({ name: 'ticket.view', params: { id: '17' } })
  })

  it('routes to the portal request view without a ticket type', async () => {
    portal.value = true
    const w = mountTicket({ url: '/t/request/17' })
    await w.find('.cursor-pointer').trigger('click')
    expect(getModuleRoute).toHaveBeenCalledWith('support-portal', 'view-request', {
      params: { id: '17' },
    })
  })

  it('falls back to the display id when the url carries no id', async () => {
    const w = mountTicket({ ID: 'INC-42' })
    await w.find('.cursor-pointer').trigger('click')
    expect(getModuleRoute.mock.calls[0][2].params.id).toBe('42')
  })

  it('navigates by raw url when no id can be extracted', async () => {
    const w = mountTicket({ url: '/t/request/unknown' })
    await w.find('.cursor-pointer').trigger('click')
    expect(getModuleRoute).not.toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/t/request/unknown')
  })

  it('does not navigate when the route cannot be resolved', async () => {
    getModuleRoute.mockReturnValue(null)
    const w = mountTicket({ ID: 'INC-17' })
    await w.find('.cursor-pointer').trigger('click')
    expect(push).not.toHaveBeenCalled()
  })

  it('still reports the click for callers listening to the event', async () => {
    const w = mountTicket({ ID: 'INC-17' })
    await w.find('.cursor-pointer').trigger('click')
    expect(w.emitted('view-ticket')[0][0]).toMatchObject({ ID: 'INC-17' })
  })

  it('reports the click even with nothing to navigate to', async () => {
    const w = mountTicket({})
    await w.find('.cursor-pointer').trigger('click')
    expect(push).not.toHaveBeenCalled()
    expect(w.emitted('view-ticket')).toHaveLength(1)
  })
})

// ── TaskResultRenderer ───────────────────────────────────────────────────────

const mountTask = (result) => shallowMount(TaskResultRenderer, { props: { result } })

describe('TaskResultRenderer', () => {
  it('reads the task fields off the result', () => {
    const w = mountTask({ ID: 'TA-14', Subject: 'Ship it', Priority: 'High', Status: 'Open' })
    expect(st(w).displayId).toBe('TA-14')
    expect(st(w).taskSubject).toBe('Ship it')
    expect(st(w).priority).toBe('High')
    expect(st(w).status).toBe('Open')
  })

  it('parses a JSON string result', () => {
    expect(st(mountTask('{"ID":"TA-14"}')).displayId).toBe('TA-14')
  })

  it('treats the --- placeholder as unassigned', () => {
    expect(st(mountTask({ Assignee: '---' })).assignee).toBeNull()
    expect(st(mountTask({ Assignee: 'Alex' })).assignee).toBe('Alex')
  })

  it('shows the details block only when a detail exists', () => {
    expect(st(mountTask({ Status: 'Open' })).hasAnyDetails).toBe(true)
    expect(st(mountTask({ Subject: 'only a subject' })).hasAnyDetails).toBe(false)
  })

  it('styles the status badge as a task, not a ticket', () => {
    expect(st(mountTask({ Status: 'Open' })).statusBadgeStyle).toEqual({ color: 's:Open:task' })
  })

  it('routes to the technician task view', async () => {
    getModuleRoute.mockReturnValue({ name: 'my-tasks.view' })
    const w = mountTask({ url: '/my-tasks/14' })
    await w.find('.cursor-pointer').trigger('click')
    expect(getModuleRoute).toHaveBeenCalledWith('my-tasks', 'view', { params: { id: '14' } })
    expect(push).toHaveBeenCalled()
  })

  it('routes to the portal task view', async () => {
    portal.value = true
    getModuleRoute.mockReturnValue({ name: 'support-portal.view-task' })
    const w = mountTask({ url: '/my-tasks/14' })
    await w.find('.cursor-pointer').trigger('click')
    expect(getModuleRoute).toHaveBeenCalledWith('support-portal', 'view-task', {
      params: { id: '14' },
    })
  })

  it('falls back to the display id when there is no url', async () => {
    const w = mountTask({ ID: 'TA-14' })
    await w.find('.cursor-pointer').trigger('click')
    expect(getModuleRoute.mock.calls[0][2].params.id).toBe('14')
  })

  it('does nothing when there is no task to open', async () => {
    const w = mountTask({})
    await w.find('.cursor-pointer').trigger('click')
    expect(getModuleRoute).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
  })

  it('does not navigate when the route cannot be resolved', async () => {
    getModuleRoute.mockReturnValue({})
    const w = mountTask({ ID: 'TA-14' })
    await w.find('.cursor-pointer').trigger('click')
    expect(push).not.toHaveBeenCalled()
  })
})

// ── ErrorResultRenderer ──────────────────────────────────────────────────────

const errorStubs = {
  // shallowMount hides the alert's icon slot
  MAlert: {
    name: 'MAlert',
    props: ['type', 'showIcon', 'closable'],
    template: '<div class="alert"><slot name="icon" /><slot /></div>',
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-icon="name" />' },
}

const mountError = (result) =>
  mount(ErrorResultRenderer, { props: { result }, global: { stubs: errorStubs } })

const errorFor = (result) => st(mountError(result)).errorMessage

describe('ErrorResultRenderer — string results', () => {
  it('pulls the message out of an MCP TextContent payload', () => {
    expect(
      errorFor("Error from MCP tool 'create': [TextContent(type='text', text='Subject required')]")
    ).toBe('Subject required')
  })

  it('pulls the message out of a plain MCP error', () => {
    expect(errorFor("Error from MCP tool 'create': the tool exploded")).toBe('the tool exploded')
  })

  it('falls back to the generic message for an unparsable TextContent wrapper', () => {
    expect(errorFor("Error from MCP tool 'create': TextContent without a text field")).toBe(
      'tool_execution_failed'
    )
  })

  it.each([
    ['{"userMessage":"Say this"}', 'Say this'],
    ['{"message":"Or this"}', 'Or this'],
    ['{"status":"error","error_message":"Or this one"}', 'Or this one'],
    ['{"error":"A plain error"}', 'A plain error'],
    ['{"Error from MCP tool":"Keyed error"}', 'Keyed error'],
  ])('reads %s', (json, expected) => {
    expect(errorFor(json)).toBe(expected)
  })

  it('stringifies a structured error field', () => {
    expect(errorFor('{"error":{"code":42}}')).toBe('{"code":42}')
  })

  it('returns parsed JSON verbatim when it carries no known error field', () => {
    expect(errorFor('{"unrelated":1}')).toBe('{"unrelated":1}')
  })

  it('shows a short plain string as-is', () => {
    expect(errorFor('Something went wrong')).toBe('Something went wrong')
  })

  it('hides an over-long plain string behind the generic message', () => {
    expect(errorFor('x'.repeat(250))).toBe('tool_execution_failed')
  })

  it('hides a raw TextContent dump behind the generic message', () => {
    expect(errorFor('TextContent(type="text")')).toBe('tool_execution_failed')
  })
})

describe('ErrorResultRenderer — object and empty results', () => {
  it.each([
    [{ userMessage: 'Say this' }, 'Say this'],
    [{ message: 'Or this' }, 'Or this'],
    [{ status: 'error', error_message: 'Or this one' }, 'Or this one'],
    [{ 'Error from MCP tool': 'Keyed error' }, 'Keyed error'],
    [{ error: 'A plain error' }, 'A plain error'],
  ])('reads %o', (result, expected) => {
    expect(errorFor(result)).toBe(expected)
  })

  it('prefers userMessage over every other field', () => {
    expect(errorFor({ userMessage: 'first', message: 'second', error: 'third' })).toBe('first')
  })

  it('stringifies a structured error field', () => {
    expect(errorFor({ error: { code: 42 } })).toBe('{"code":42}')
  })

  it('pretty-prints an object with no recognised error field', () => {
    expect(errorFor({ unrelated: 1 })).toBe('{\n  "unrelated": 1\n}')
  })

  it('reports an unknown error for a missing result', () => {
    expect(errorFor(null)).toBe('unknown_error_occurred')
    expect(errorFor(undefined)).toBe('unknown_error_occurred')
    expect(errorFor('')).toBe('unknown_error_occurred')
  })

  it('renders the failure heading and the message together', () => {
    const w = mountError('boom')
    expect(w.text()).toContain('tool_execution_failed')
    expect(w.text()).toContain('boom')
  })

  it('marks the alert with an error icon', () => {
    expect(mountError('boom').find('[data-icon="times-circle"]').exists()).toBe(true)
  })

  it('renders the alert as a non-dismissable error banner', () => {
    const alert = mountError('boom').findComponent({ name: 'MAlert' })
    expect(alert.props('type')).toBe('error')
    expect(alert.props('closable')).toBe(false)
  })

  it('coerces a non-string, non-object result', () => {
    expect(errorFor(42)).toBe('42')
  })
})

// ── GenericResultRenderer ────────────────────────────────────────────────────

describe('GenericResultRenderer', () => {
  const mountGeneric = (result) => shallowMount(GenericResultRenderer, { props: { result } })

  it('recognises objects and arrays as structured', () => {
    expect(st(mountGeneric({ a: 1 })).isObject).toBe(true)
    expect(st(mountGeneric([1, 2])).isObject).toBe(true)
  })

  it('does not treat a null result as structured', () => {
    expect(st(mountGeneric(null)).isObject).toBe(false)
  })

  it.each([['a string'], [42], [true]])('does not treat %s as structured', (value) => {
    expect(st(mountGeneric(value)).isObject).toBe(false)
  })

  it('pretty-prints a structured result', () => {
    expect(st(mountGeneric({ a: 1 })).formattedJson).toBe('{\n  "a": 1\n}')
  })

  it('serialises a primitive result', () => {
    expect(st(mountGeneric(42)).formattedJson).toBe('42')
  })

  it('falls back to a string for a value JSON cannot serialise', () => {
    const circular = {}
    circular.self = circular
    expect(st(mountGeneric(circular)).formattedJson).toBe('[object Object]')
  })
})
