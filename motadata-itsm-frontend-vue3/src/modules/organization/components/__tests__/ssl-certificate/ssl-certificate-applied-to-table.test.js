import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../../composables/useSslCertificateDisplay', () => ({
  useSslCertificateDisplay: () => ({
    serviceTypeLabel: (t) => `label(${t})`,
    formatDateTime: (v) => (v ? `dt(${v})` : '-'),
    tagStyle: (color) => ({ background: color }),
  }),
}))

import AppliedToTable from '../../ssl-certificate/ssl-certificate-applied-to-table.vue'

const mountTable = (props = {}) => mount(AppliedToTable, { props: { appliedTo: [], ...props } })

const rowCells = (wrapper) =>
  wrapper.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))

describe('SslCertificateAppliedToTable', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('row derivation', () => {
    it('always renders both application services in a fixed order, even with no data', () => {
      const cells = rowCells(mountTable())
      expect(cells).toHaveLength(2)
      expect(cells[0][0]).toBe('label(web_server)')
      expect(cells[1][0]).toBe('label(rdp)')
    })

    it('keeps the fixed order regardless of the order the server returns', () => {
      const wrapper = mountTable({
        appliedTo: [
          { serviceType: 'rdp', status: 'active', appliedAt: 20 },
          { serviceType: 'web_server', status: 'failed', appliedAt: 10 },
        ],
      })
      const cells = rowCells(wrapper)
      expect(cells[0][0]).toBe('label(web_server)')
      expect(cells[1][0]).toBe('label(rdp)')
    })

    it('renders a Not Configured placeholder for a service the server omitted', () => {
      const wrapper = mountTable({
        appliedTo: [{ serviceType: 'web_server', status: 'active', appliedAt: 10 }],
      })
      const cells = rowCells(wrapper)
      expect(cells[1][1]).toContain('not_configured')
      expect(cells[1][2]).toBe('-')
    })

    it('ignores service types outside the known application services', () => {
      const wrapper = mountTable({
        appliedTo: [{ serviceType: 'smtp', status: 'active', appliedAt: 1 }],
      })
      expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    })
  })

  describe('status rendering', () => {
    it.each([
      ['active', 'active', 'check-circle'],
      ['failed', 'failed', 'exclamation-triangle'],
      [null, 'not_configured', 'dot-circle'],
    ])('renders %s status with its label and icon', (status, label, icon) => {
      const wrapper = mountTable({ appliedTo: [{ serviceType: 'web_server', status }] })
      const firstRow = wrapper.findAll('tbody tr')[0]
      expect(firstRow.text()).toContain(label)
      expect(firstRow.html()).toContain(icon)
    })
  })

  describe('last applied', () => {
    it('formats a real appliedAt timestamp', () => {
      const wrapper = mountTable({
        appliedTo: [{ serviceType: 'web_server', status: 'active', appliedAt: 12345 }],
      })
      expect(rowCells(wrapper)[0][2]).toBe('dt(12345)')
    })

    it('renders a dash when the service has never been applied', () => {
      const wrapper = mountTable({
        appliedTo: [{ serviceType: 'web_server', status: 'active', appliedAt: 0 }],
      })
      expect(rowCells(wrapper)[0][2]).toBe('-')
    })
  })

  describe('retry action', () => {
    it('offers Retry only on a failed service', () => {
      const wrapper = mountTable({
        appliedTo: [
          { serviceType: 'web_server', status: 'failed' },
          { serviceType: 'rdp', status: 'active' },
        ],
      })
      const rows = wrapper.findAll('tbody tr')
      expect(rows[0].findComponent({ name: 'MButton' }).exists()).toBe(true)
      expect(rows[1].findComponent({ name: 'MButton' }).exists()).toBe(false)
    })

    it('renders a dash instead of an action for non-failed services', () => {
      const wrapper = mountTable({ appliedTo: [{ serviceType: 'web_server', status: 'active' }] })
      expect(rowCells(wrapper)[0][3]).toBe('-')
    })

    it('emits retry with the row serviceType when clicked', async () => {
      const wrapper = mountTable({ appliedTo: [{ serviceType: 'web_server', status: 'failed' }] })
      await wrapper.findAll('tbody tr')[0].findComponent({ name: 'MButton' }).trigger('click')
      expect(wrapper.emitted('retry')).toEqual([['web_server']])
    })

    it('emits the rdp serviceType from the second row, not the first', async () => {
      const wrapper = mountTable({
        appliedTo: [
          { serviceType: 'web_server', status: 'active' },
          { serviceType: 'rdp', status: 'failed' },
        ],
      })
      await wrapper.findAll('tbody tr')[1].findComponent({ name: 'MButton' }).trigger('click')
      expect(wrapper.emitted('retry')).toEqual([['rdp']])
    })

    it('marks only the retrying service button as loading', () => {
      const wrapper = mountTable({
        appliedTo: [
          { serviceType: 'web_server', status: 'failed' },
          { serviceType: 'rdp', status: 'failed' },
        ],
        retrying: 'rdp',
      })
      const buttons = wrapper.findAll('tbody tr').map((r) => r.findComponent({ name: 'MButton' }))
      expect(buttons[0].attributes('loading')).toBe('false')
      expect(buttons[1].attributes('loading')).toBe('true')
    })

    it('marks nothing as loading when no retry is in flight', () => {
      const wrapper = mountTable({
        appliedTo: [{ serviceType: 'web_server', status: 'failed' }],
        retrying: '',
      })
      expect(
        wrapper.findAll('tbody tr')[0].findComponent({ name: 'MButton' }).attributes('loading')
      ).toBe('false')
    })
  })

  describe('column layout', () => {
    it('centres the Action column header and cells', () => {
      const wrapper = mountTable({ appliedTo: [{ serviceType: 'web_server', status: 'failed' }] })
      const headers = wrapper.findAll('thead td')
      expect(headers[3].classes()).toContain('text-center')
      expect(wrapper.findAll('tbody tr')[0].findAll('td')[3].classes()).toContain('text-center')
    })

    it('leaves every column auto-width — no fixed w-* utilities', () => {
      const wrapper = mountTable()
      const headerClasses = wrapper
        .findAll('thead td')
        .flatMap((td) => td.classes())
        .join(' ')
      expect(headerClasses).not.toMatch(/\bw-\d+\b/)
    })
  })
})
