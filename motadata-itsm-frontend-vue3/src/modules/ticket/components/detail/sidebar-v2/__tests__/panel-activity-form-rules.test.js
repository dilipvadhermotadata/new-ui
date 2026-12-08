import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: ref({ id: 1 }) }),
}))
vi.mock('@/components/worklog/api', () => ({
  getWorklogApi: vi.fn(() => Promise.resolve({ items: [] })),
  createWorklogApi: vi.fn(() => Promise.resolve()),
  updateWorklogApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: vi.fn(() => Promise.resolve({})),
  getConversationsApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('@/components/worklog/worklog-access', () => ({
  isWorklogAddAllowed: () => true,
}))
vi.mock('@/data/attachment', () => ({
  transformAttachment: (a) => ({ ...a }),
}))
vi.mock('@/utils/emitter', () => ({ default: { emit: vi.fn() } }))

import PanelActivity from '@/modules/ticket/components/detail/sidebar-v2/panel-activity.vue'

const resource = {
  id: 1,
  createdBy: 1,
  fileAttachments: [{ refFileName: 'ticket.pdf', realName: 'ticket.pdf' }],
  solutionFileAttachments: [{ refFileName: 'solution.pdf', realName: 'solution.pdf' }],
}

let wrappers = []
function mountPanel(props = {}) {
  const wrapper = shallowMount(PanelActivity, {
    props: { resource, resourceId: 1, moduleName: 'request', ...props },
  })
  wrappers.push(wrapper)
  return wrapper
}
const state = (wrapper) => wrapper.vm.$.setupState

afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('PanelActivity — form rules', () => {
  it('locks the work tracker when the work log tab is rule-disabled', () => {
    const wrapper = mountPanel({ worklogDisabled: true })
    expect(state(wrapper).isWorklogDisabled).toBe(true)
    expect(state(wrapper).isAttachmentsAddDisabled).toBe(false)
  })

  it('keeps the work tracker usable on a disabled (closed) ticket', () => {
    const wrapper = mountPanel({ disabled: true })
    expect(state(wrapper).isWorklogDisabled).toBe(false)
    expect(state(wrapper).isAttachmentsAddDisabled).toBe(true)
  })

  it('drops only the ticket attachments when fileAttachments is rule-hidden', () => {
    const wrapper = mountPanel({ attachmentsHidden: true })
    const names = state(wrapper).allAttachments.map((f) => f.refFileName)
    expect(names).toEqual(['solution.pdf'])
    expect(state(wrapper).isAttachmentsAddDisabled).toBe(true)
  })

  it('keeps ticket attachments but makes them read-only when rule-disabled', () => {
    const wrapper = mountPanel({ attachmentsDisabled: true })
    const files = state(wrapper).allAttachments
    const ticketFile = files.find((f) => f.sourceField === 'fileAttachments')
    const solutionFile = files.find((f) => f.sourceField === 'solutionFileAttachments')
    expect(state(wrapper).canRemoveAttachment(ticketFile)).toBe(false)
    expect(state(wrapper).canRemoveAttachment(solutionFile)).toBe(true)
    expect(state(wrapper).isAttachmentsAddDisabled).toBe(true)
  })

  it('leaves everything editable without rules', () => {
    const wrapper = mountPanel()
    expect(state(wrapper).isWorklogDisabled).toBe(false)
    expect(state(wrapper).isAttachmentsAddDisabled).toBe(false)
    expect(state(wrapper).allAttachments).toHaveLength(2)
  })
})
