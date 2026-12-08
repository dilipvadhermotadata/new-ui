import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'default' } }),
}))
vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
  colors: { success: '#89c540', error: '#f04e3e', warning: '#f5bc18' },
}))
vi.mock('@components/approval/components/approval-status-icon.vue', () => ({
  default: { name: 'StatusIcon', template: '<div class="status-icon" />', props: ['status'] },
}))

// Decision-button wrappers — each renders its `trigger` slot so the inner
// Approve / Reject / Refer Back markup of ApprovalDecisionAction is exercised.
vi.mock('../approve-btn.vue', () => ({
  default: {
    name: 'ApproveBtn',
    template: '<div class="ApproveBtn"><slot name="trigger" :on-update="() => {}" /></div>',
    props: ['item', 'approvalSettings'],
    emits: ['refresh'],
  },
}))
vi.mock('../reject-btn.vue', () => ({
  default: {
    name: 'RejectBtn',
    template: '<div class="RejectBtn"><slot name="trigger" :on-update="() => {}" /></div>',
    props: ['item', 'approvalSettings'],
    emits: ['refresh'],
  },
}))
vi.mock('../refer-back-btn.vue', () => ({
  default: {
    name: 'ReferBackBtn',
    template: '<div class="ReferBackBtn"><slot name="trigger" :on-update="() => {}" /></div>',
    props: ['item', 'approvalSettings'],
    emits: ['refresh'],
  },
}))

let mockInApproval = false
vi.mock('@/composables/useApprovalDetailHost', () => ({
  useIsApprovalDetailHost: () => mockInApproval,
}))

import ApprovalDecisionAction from '../approval-decision-action.vue'
import { getTagStyleFromColor } from '@utils/color'

// Stubs for the global M-prefixed components.
const MIcon = {
  name: 'MIcon',
  props: ['name', 'size'],
  template: '<i class="m-icon" :data-icon="name" />',
}
const MButton = { name: 'MButton', template: '<button class="m-button"><slot /></button>' }
const MTooltip = {
  name: 'MTooltip',
  template:
    '<span class="m-tooltip"><slot name="trigger" /><span class="m-tooltip-text"><slot /></span></span>',
}
const globalStubs = { stubs: { MIcon, MButton, MTooltip } }

const defaultProps = {
  status: 'pending',
  approvalSettings: {},
  approver: { id: 7 },
}

const BUTTONS = ['ApproveBtn', 'RejectBtn', 'ReferBackBtn']

describe('ApprovalDecisionAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockInApproval = false
  })

  it('renders three full-text decision buttons by default (non-compact)', () => {
    const wrapper = mount(ApprovalDecisionAction, { props: defaultProps, global: globalStubs })
    expect(wrapper.findAll('.m-button')).toHaveLength(3)
    expect(wrapper.text()).toContain('approve')
    expect(wrapper.text()).toContain('reject')
    expect(wrapper.text()).toContain('refer_back')
    // No tooltip wrappers — labels are inline on the buttons.
    expect(wrapper.findAll('.m-tooltip')).toHaveLength(0)
  })

  it('renders icon-only tooltip buttons when compact is true', () => {
    const wrapper = mount(ApprovalDecisionAction, {
      props: { ...defaultProps, compact: true },
      global: globalStubs,
    })
    const buttons = wrapper.findAll('.m-button')
    expect(buttons).toHaveLength(3)
    // Each compact button is icon-only — an MIcon, no inline text label.
    buttons.forEach((btn) => {
      expect(btn.find('.m-icon').exists()).toBe(true)
      expect(btn.text()).toBe('')
    })
    // Labels move into tooltips.
    const tooltips = wrapper.findAll('.m-tooltip')
    expect(tooltips).toHaveLength(3)
    expect(tooltips.map((t) => t.find('.m-tooltip-text').text())).toEqual([
      'approve',
      'reject',
      'refer_back',
    ])
  })

  it('renders the status icon and no decision buttons when status is not pending', () => {
    const wrapper = mount(ApprovalDecisionAction, {
      props: { ...defaultProps, status: 'approved', compact: true },
      global: globalStubs,
    })
    expect(wrapper.findAll('.m-button')).toHaveLength(0)
    expect(wrapper.find('.status-icon').exists()).toBe(true)
  })

  it('defaults the compact prop to false', () => {
    const wrapper = mount(ApprovalDecisionAction, { props: defaultProps, global: globalStubs })
    expect(wrapper.props('compact')).toBe(false)
  })

  describe('what it hands to the decision buttons', () => {
    it('gives all three the same approver, with approverId derived from id', () => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, approver: { id: 7, name: 'Ann' } },
        global: globalStubs,
      })
      BUTTONS.forEach((name) => {
        expect(wrapper.findComponent({ name }).props('item'), name).toEqual({
          id: 7,
          name: 'Ann',
          approverId: 7,
        })
      })
    })

    // approverId is always recomputed from id, so a stale one on the approver
    // is overwritten rather than passed through.
    it('overrides an approverId already present on the approver', () => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, approver: { id: 7, approverId: 999 } },
        global: globalStubs,
      })
      expect(wrapper.findComponent({ name: 'ApproveBtn' }).props('item').approverId).toBe(7)
    })

    it('passes the approval settings to all three', () => {
      const approvalSettings = { noteRequiredToReject: true, allowAddNote: false }
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, approvalSettings },
        global: globalStubs,
      })
      BUTTONS.forEach((name) => {
        expect(wrapper.findComponent({ name }).props('approvalSettings'), name).toEqual(
          approvalSettings
        )
      })
    })

    it('still renders all three wrappers when the status is not pending', () => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, status: 'approved' },
        global: globalStubs,
      })
      BUTTONS.forEach((name) => {
        expect(wrapper.findComponent({ name }).exists(), name).toBe(true)
      })
    })
  })

  describe('refresh passthrough', () => {
    it.each(['ApproveBtn', 'RejectBtn', 'ReferBackBtn'])(
      're-emits refresh when %s emits it',
      async (name) => {
        const wrapper = mount(ApprovalDecisionAction, {
          props: defaultProps,
          global: globalStubs,
        })
        wrapper.findComponent({ name }).vm.$emit('refresh')
        await wrapper.vm.$nextTick()
        expect(wrapper.emitted('refresh')).toHaveLength(1)
      }
    )

    it('emits refresh once per child emit, not once per child', async () => {
      const wrapper = mount(ApprovalDecisionAction, { props: defaultProps, global: globalStubs })
      wrapper.findComponent({ name: 'ApproveBtn' }).vm.$emit('refresh')
      wrapper.findComponent({ name: 'RejectBtn' }).vm.$emit('refresh')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('refresh')).toHaveLength(2)
    })

    it('carries no payload', async () => {
      const wrapper = mount(ApprovalDecisionAction, { props: defaultProps, global: globalStubs })
      wrapper.findComponent({ name: 'ApproveBtn' }).vm.$emit('refresh', 'ignored')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('refresh')[0]).toEqual([])
    })
  })

  describe('delegator-info slot', () => {
    it('renders caller-supplied delegator content', () => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: defaultProps,
        slots: { 'delegator-info': '<span class="delegator">delegated by Ann</span>' },
        global: globalStubs,
      })
      expect(wrapper.find('.delegator').text()).toBe('delegated by Ann')
    })

    it('renders nothing there when the slot is not supplied', () => {
      const wrapper = mount(ApprovalDecisionAction, { props: defaultProps, global: globalStubs })
      expect(wrapper.find('.delegator').exists()).toBe(false)
    })

    it('renders the slot even when the status is not pending', () => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, status: 'rejected' },
        slots: { 'delegator-info': '<span class="delegator">x</span>' },
        global: globalStubs,
      })
      expect(wrapper.find('.delegator').exists()).toBe(true)
    })
  })

  describe('Refer Back placement', () => {
    it('keeps Refer Back upfront — e.g. the approval detail page header', () => {
      const wrapper = mount(ApprovalDecisionAction, { props: defaultProps, global: globalStubs })
      expect(wrapper.findAll('.m-button')).toHaveLength(3)
      expect(wrapper.text()).toContain('refer_back')
    })

    it('leaves Refer Back to the host menu when referBackInMenu is set', () => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, referBackInMenu: true },
        global: globalStubs,
      })
      expect(wrapper.findAll('.m-button')).toHaveLength(2)
      expect(wrapper.text()).not.toContain('refer_back')
    })
  })

  // Only the compact icon buttons use the inline tag style; full-text buttons use classes.
  describe('themed compact button styles', () => {
    const compactProps = { ...defaultProps, compact: true }

    it('builds a style from the success, error and warning colours', () => {
      mount(ApprovalDecisionAction, { props: compactProps, global: globalStubs })
      const used = getTagStyleFromColor.mock.calls.map((c) => c[0])
      expect(used).toEqual(expect.arrayContaining(['#89c540', '#f04e3e', '#f5bc18']))
    })

    it('passes the current theme through to the style helper', () => {
      mount(ApprovalDecisionAction, { props: compactProps, global: globalStubs })
      expect(getTagStyleFromColor).toHaveBeenCalled()
      getTagStyleFromColor.mock.calls.forEach((c) => expect(c[1]).toBe('default'))
    })

    it('renders the full-text buttons solid, without the tinted style', () => {
      const wrapper = mount(ApprovalDecisionAction, { props: defaultProps, global: globalStubs })
      wrapper.findAll('.m-button').forEach((b) => expect(b.classes()).toContain('button-action-sm'))
      expect(getTagStyleFromColor).not.toHaveBeenCalled()
    })
  })

  describe('on the approval page', () => {
    beforeEach(() => {
      mockInApproval = true
    })

    it('renders tinted icon + text decision buttons at the size the header passes', () => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, size: 'md' },
        global: globalStubs,
      })
      const buttons = wrapper.findAll('.m-button')
      expect(buttons).toHaveLength(3)
      buttons.forEach((b) => expect(b.classes()).toContain('button-action-md'))
      expect(buttons.map((b) => b.find('.m-icon').attributes('data-icon'))).toEqual([
        'check',
        'times',
        'undo',
      ])
      const icons = wrapper.findAllComponents({ name: 'MIcon' })
      icons.forEach((icon) => expect(icon.props('size')).toBe('md'))
    })

    it('keeps approver-row buttons compact when no size is passed', () => {
      const wrapper = mount(ApprovalDecisionAction, { props: defaultProps, global: globalStubs })
      wrapper.findAll('.m-button').forEach((b) => {
        expect(b.classes()).toContain('button-action-sm')
        expect(b.classes()).not.toContain('button-action-md')
      })
      expect(wrapper.find('.m-icon').exists()).toBe(false)
    })

    it.each([
      ['approved', 'button-success', 'check'],
      ['pre_approved', 'button-success', 'check'],
      ['rejected', 'button-error', 'times'],
      ['referred_back', 'button-warning', 'undo'],
    ])('shows %s as a tinted %s button instead of the status tag', (status, toneClass, icon) => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, status, size: 'md' },
        global: globalStubs,
      })
      const decided = wrapper.find('.m-button')
      expect(decided.classes()).toEqual(expect.arrayContaining(['button-action-md', toneClass]))
      expect(decided.find('.m-icon').attributes('data-icon')).toBe(icon)
      expect(decided.text()).toBe(status)
      expect(wrapper.find('.status-icon').exists()).toBe(false)
    })

    it('keeps the status tag for a status with no button tone', () => {
      const wrapper = mount(ApprovalDecisionAction, {
        props: { ...defaultProps, status: 'ignored' },
        global: globalStubs,
      })
      expect(wrapper.find('.status-icon').exists()).toBe(true)
    })
  })
})
