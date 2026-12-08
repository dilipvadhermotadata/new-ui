import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../../ssl-certificate-api', () => ({
  getSslAuditApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `dt(${v})`) }))
vi.mock('@/filters/timeago', () => ({ default: vi.fn((v) => `ago(${v})`) }))

import { getSslAuditApi } from '../../../ssl-certificate-api'
import SslAuditLogDrawer from '../../ssl-certificate/ssl-audit-log-drawer.vue'

const mountDrawer = (props = {}, opts = {}) =>
  mount(SslAuditLogDrawer, { props: { open: true, ...props }, ...opts })

// The global FlotoDrawer stub renders only the default slot, so the header never mounts.
const FlotoDrawerWithTitle = {
  name: 'FlotoDrawer',
  props: ['open'],
  template: '<div class="stub-FlotoDrawer"><slot name="title" /><slot /></div>',
}
const state = (wrapper) => wrapper.vm.$.setupState

describe('SslAuditLogDrawer', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the drawer with :open, not the removed AntD v3 :visible', () => {
    const drawer = mountDrawer().findComponent({ name: 'FlotoDrawer' })
    expect(drawer.attributes('open')).toBe('true')
    expect(drawer.attributes('visible')).toBeUndefined()
  })

  it('re-emits update:open so the parent controls visibility', () => {
    const wrapper = mountDrawer()
    wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('update:open', false)
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('titles the drawer and explains its scope', () => {
    const text = mountDrawer(
      {},
      { global: { stubs: { FlotoDrawer: FlotoDrawerWithTitle } } }
    ).text()
    expect(text).toContain('ssl_audit_log')
    expect(text).toContain('all_certificate_activity')
  })

  describe('fetch function', () => {
    // FlotoCrudContainer calls fetch-fn as (limit, offset, sort).
    it('forwards limit and offset positionally to the audit API', async () => {
      const wrapper = mountDrawer()
      await state(wrapper).fetchAuditItems(25, 50)
      expect(getSslAuditApi).toHaveBeenCalledWith(25, 50)
    })

    it('returns the API result unchanged for the crud container', async () => {
      getSslAuditApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
      const result = await mountDrawer().vm.$.setupState.fetchAuditItems(20, 0)
      expect(result).toEqual({ items: [{ id: 1 }], total: 1 })
    })
  })

  describe('timestamp formatting', () => {
    it('formats an absolute date', () => {
      expect(state(mountDrawer()).formatDate(123)).toBe('dt(123)')
    })

    it('formats a relative time', () => {
      expect(state(mountDrawer()).formatTimeAgo(123)).toBe('ago(123)')
    })
  })

  it('uses the non-table crud container so #list-items is valid', () => {
    const container = mountDrawer().findComponent({ name: 'FlotoCrudContainer' })
    expect(container.attributes('as-table')).toBe('false')
  })
})
