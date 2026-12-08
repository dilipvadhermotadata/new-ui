import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({ default: () => '31 Aug 2026, 06:05 PM' }))

vi.mock('@/state/user-group', () => ({
  useUserGroupStore: () => ({
    init: () => Promise.resolve(),
    getTechnicianGroupById: (id) => ({ 1: { name: 'Network Team' } })[id],
    getRequesterGroupById: (id) => ({ 9: { name: 'Finance' } })[id],
  }),
}))

vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({ technician: { value: () => ({ name: 'Rakesh Rathod' }) } }),
  useTechnicianMethods: () => ({ fetchTechnicians: vi.fn() }),
}))

const NotificationItem = (await import('../notification-item.vue')).default

const notification = {
  owner: 7,
  createdAt: 1756636800000,
  subject: '[INC-30]: Request for New Laptop',
  emails: ['john@motadata.com'],
  content: '<p>Demo</p>',
  technicianGroups: [1],
  requesterGroups: [],
  attachments: [],
}

// ResourceRowCard puts its title in MTooltip's #trigger, which the global stub never renders.
const MTooltip = { template: '<span><slot name="trigger" /><slot /></span>' }

const mountItem = (overrides = {}) =>
  mount(NotificationItem, {
    props: { notification: { ...notification, ...overrides } },
    global: { stubs: { MTooltip } },
  })

const rows = (wrapper) =>
  wrapper
    .findAll('.field-row')
    .map((r) => [r.find('.field-row-label').text(), r.find('.field-row-value-col').text()])

describe('NotificationItem', () => {
  it('shows the sender, timestamp and subject while collapsed', () => {
    const wrapper = mountItem()
    expect(wrapper.find('.rrc__title').text()).toBe('Rakesh Rathod')
    expect(wrapper.find('.rrc__trailing').text()).toBe('31 Aug 2026, 06:05 PM')
    expect(wrapper.find('.rrc__subtitle').text()).toBe('[INC-30]: Request for New Laptop')
    expect(wrapper.find('.rrc__body').exists()).toBe(false)
  })

  it('falls back to a dash when the notification carries no subject', () => {
    expect(mountItem({ subject: '' }).find('.rrc__subtitle').text()).toBe('—')
  })

  it('expands and collapses on the card head', async () => {
    const wrapper = mountItem()
    await wrapper.find('.rrc__head').trigger('click')
    expect(wrapper.find('.rrc__body').exists()).toBe(true)
    expect(wrapper.find('.rrc').classes()).toContain('is-open')

    await wrapper.find('.rrc__head').trigger('click')
    expect(wrapper.find('.rrc__body').exists()).toBe(false)
  })

  // The subject stays on the head when open too — it is the card's identity in
  // the list, not a stand-in for the Subject row.
  it('keeps the subject summary visible once expanded', async () => {
    const wrapper = mountItem()
    await wrapper.find('.rrc__head').trigger('click')
    expect(wrapper.find('.rrc__subtitle').text()).toBe('[INC-30]: Request for New Laptop')
  })

  it('resolves group ids to names and dashes the empty ones', async () => {
    const wrapper = mountItem()
    await wrapper.find('.rrc__head').trigger('click')
    expect(rows(wrapper)).toEqual([
      ['to', 'john@motadata.com'],
      ['subject', '[INC-30]: Request for New Laptop'],
      ['technician_group', 'Network Team'],
      ['requester_group', '—'],
    ])
  })

  it('renders the attachments block only when there are attachments', async () => {
    const without = mountItem()
    await without.find('.rrc__head').trigger('click')
    expect(without.findAll('.ni-block')).toHaveLength(1)

    const withFiles = mountItem({ attachments: [{ id: 1, realName: 'a.pdf' }] })
    await withFiles.find('.rrc__head').trigger('click')
    expect(withFiles.findAll('.ni-block')).toHaveLength(2)
  })
})
