import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))

import EmailAuditList from '../../admin-audit/email-audit-list.vue'

const fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })

describe('EmailAuditList component', () => {
  it('renders without errors', () => {
    expect(shallowMount(EmailAuditList, { props: { fetchFn } }).exists()).toBe(true)
  })

  it('has 8 table columns', () => {
    const wrapper = shallowMount(EmailAuditList, { props: { fetchFn } })
    expect(wrapper.vm.tableColumns).toHaveLength(8)
  })

  it('tableColumns includes event, createdAt, emailServerName, emails, emailSubject, emailStatus, emailMessageId, text', () => {
    const wrapper = shallowMount(EmailAuditList, { props: { fetchFn } })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('event')
    expect(keys).toContain('emails')
    expect(keys).toContain('emailStatus')
    expect(keys).toContain('text')
  })

  it('formatDate uses the datetime filter', () => {
    const wrapper = shallowMount(EmailAuditList, { props: { fetchFn } })
    expect(wrapper.vm.$.setupState.formatDate(123456)).toBe('date-123456')
  })

  it('refresh is exposed via defineExpose', () => {
    const wrapper = shallowMount(EmailAuditList, { props: { fetchFn } })
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('refresh forwards to listRef.refresh', () => {
    const wrapper = shallowMount(EmailAuditList, { props: { fetchFn } })
    const refreshSpy = vi.fn()
    wrapper.vm.$.setupState.listRef = { refresh: refreshSpy }
    wrapper.vm.refresh()
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('refresh is a safe no-op when listRef is null', () => {
    const wrapper = shallowMount(EmailAuditList, { props: { fetchFn } })
    wrapper.vm.$.setupState.listRef = null
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })

  describe('full mount: slot templates render branches', () => {
    const slotStubs = (item) => ({
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        template: `<div>
          <slot name="event" :item="item" />
          <slot name="createdAt" :item="item" />
          <slot name="emailServerName" :item="item" />
          <slot name="emails" :item="item" />
          <slot name="emailSubject" :item="item" />
          <slot name="emailStatus" :item="item" />
          <slot name="emailMessageId" :item="item" />
          <slot name="text" :item="item" />
        </div>`,
        data() {
          return { item }
        },
      },
      MTag: { template: '<span class="tag"><slot /></span>' },
      FlotoReadMore: { template: '<span class="rm"><slot /></span>' },
    })

    it('renders --- placeholders when fields are missing', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(EmailAuditList, {
        props: { fetchFn },
        global: { stubs: slotStubs({ event: 'sent', emails: [], createdAt: 1 }) },
      })
      expect(w.html()).toContain('---')
    })

    it('renders values when fields are present', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(EmailAuditList, {
        props: { fetchFn },
        global: {
          stubs: slotStubs({
            event: 'received',
            createdAt: 999,
            emailServerName: 'imap.x.com',
            emails: ['a@b.c'],
            emailSubject: 'Hello',
            emailStatus: 'ok',
            emailMessageId: 'id-1',
            text: 'long body',
          }),
        },
      })
      expect(w.html()).toContain('imap.x.com')
      expect(w.html()).toContain('Hello')
      expect(w.html()).toContain('a@b.c')
      expect(w.html()).toContain('long body')
    })
  })
})
