import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named ? `${k}|${Object.values(named).join('|')}` : k),
    tc: (k, n) => `${k}:${n}`,
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 7 } } }),
}))

vi.mock('@/components/worklog/worklog-access', () => ({
  isWorklogAddAllowed: vi.fn(() => true),
}))

vi.mock('@/components/worklog/api', () => ({
  getWorklogApi: vi.fn().mockResolvedValue({ items: [] }),
  createWorklogApi: vi.fn().mockResolvedValue({}),
  updateWorklogApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/components/conversation/api', () => ({
  getWorkApi: vi.fn().mockResolvedValue({}),
  getConversationsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/data/attachment', () => ({
  transformAttachment: (a) => a,
}))

vi.mock('@/utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

import PanelActivity from '@/modules/ticket/components/detail/sidebar-v2/panel-activity.vue'
import WorkTrackerCard from '@/components/worklog/work-tracker-card.vue'

function mountPanel(props = {}) {
  return shallowMount(PanelActivity, {
    props: {
      resourceId: 100,
      moduleName: 'request',
      resource: {},
      ...props,
    },
  })
}

function findButtonByText(wrapper, text) {
  return wrapper.findAll('.stub-MButton').find((el) => el.text().includes(text))
}

describe('PanelActivity — attachments card', () => {
  it('stays hidden even when attachments are passed and attachmentsHidden is false', async () => {
    const wrapper = mountPanel({
      attachmentsHidden: false,
      resource: { fileAttachments: [{ refFileName: 'a1' }, { refFileName: 'a2' }] },
    })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'AttachmentChip' }).exists()).toBe(false)
    expect(findButtonByText(wrapper, 'show_all_count')).toBeUndefined()
    expect(findButtonByText(wrapper, 'show_less')).toBeUndefined()
  })
})

describe('PanelActivity — work tracker', () => {
  it('renders the shared WorkTrackerCard with the ticket module and custom rules', () => {
    const customRules = { allowedWorklogAccess: 'all' }
    const card = mountPanel({ disabled: true, customRules }).findComponent(WorkTrackerCard)
    expect(card.exists()).toBe(true)
    expect(card.props()).toMatchObject({
      resourceId: 100,
      moduleName: 'request',
      // Work Log was alwaysEditable: a closed ticket alone doesn't lock it, only its form rule
      disabled: false,
      customRules,
    })
  })

  // Merge with PR 18175: their form-rule gate, our shared card. A rule Disable
  // on the Work Log tab has to reach every timer control inside the card.
  it('locks the card when a form rule disables the work log tab', () => {
    const card = mountPanel({ worklogDisabled: true }).findComponent(WorkTrackerCard)
    expect(card.props('disabled')).toBe(true)
  })

  it('leaves the card enabled without the rule', () => {
    expect(mountPanel().findComponent(WorkTrackerCard).props('disabled')).toBe(false)
  })

  it('keeps the work history list unscoped, as it always was on ticket', () => {
    const card = mountPanel({ resource: { id: 100, technicianId: 3 } }).findComponent(
      WorkTrackerCard
    )
    expect(card.props('historyResource')).toBeUndefined()
  })
})
