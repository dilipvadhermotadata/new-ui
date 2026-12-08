import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: {
    EMAIL_INCOMING_ADMIN_AUDIT: 'email_incoming',
    EMAIL_OUTGOING_ADMIN_AUDIT: 'email_outgoing',
  },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))
vi.mock('../../admin-audit/scheduled-operation-audit-history.vue', () => ({
  default: { template: '<div />', name: 'ScheduledOperationAuditHistory' },
}))

import ScheduledOperationAuditList from '../../admin-audit/scheduled-operation-audit-list.vue'

const fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })

describe('ScheduledOperationAuditList component', () => {
  it('renders without errors', () => {
    expect(shallowMount(ScheduledOperationAuditList, { props: { fetchFn } }).exists()).toBe(true)
  })

  it('has 6 table columns', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    expect(wrapper.vm.tableColumns).toHaveLength(6)
  })

  it('isDisabled returns true for email_incoming model', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    expect(wrapper.vm.isDisabled('email_incoming')).toBe(true)
  })

  it('isDisabled returns true for email_outgoing model', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    expect(wrapper.vm.isDisabled('email_outgoing')).toBe(true)
  })

  it('isDisabled returns false for other models', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    expect(wrapper.vm.isDisabled('request')).toBe(false)
  })

  it('isDisabled returns false for null/undefined model', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    expect(wrapper.vm.isDisabled(null)).toBe(false)
    expect(wrapper.vm.isDisabled(undefined)).toBe(false)
  })

  it('formatDate uses the datetime filter', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    expect(wrapper.vm.$.setupState.formatDate(99)).toBe('date-99')
  })

  it('refresh exposes via defineExpose and forwards to listRef.refresh', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    const refreshSpy = vi.fn()
    wrapper.vm.$.setupState.listRef = { refresh: refreshSpy }
    wrapper.vm.refresh()
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('refresh is a safe no-op when listRef is null', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    wrapper.vm.$.setupState.listRef = null
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })

  it('tableColumns keys are operation/childModel/startDate/endDate/successRecords/failureRecords', () => {
    const wrapper = shallowMount(ScheduledOperationAuditList, { props: { fetchFn } })
    expect(wrapper.vm.tableColumns.map((c) => c.key)).toEqual([
      'operation',
      'childModel',
      'startDate',
      'endDate',
      'successRecords',
      'failureRecords',
    ])
  })

  describe('full mount: slot template branches', () => {
    const stubsFor = (item) => ({
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        template: `<div>
          <slot name="operation" :item="item" />
          <slot name="childModel" :item="item" />
          <slot name="startDate" :item="item" />
          <slot name="endDate" :item="item" />
          <slot name="successRecords" :item="item" />
          <slot name="failureRecords" :item="item" />
        </div>`,
        data() {
          return { item }
        },
      },
      ScheduledOperationAuditHistory: {
        name: 'ScheduledOperationAuditHistory',
        template: '<div class="hist" />',
        props: ['id', 'totalRecords', 'disabled', 'success'],
      },
    })

    it('renders --- placeholders for missing childModel/successRecords/failureRecords', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ScheduledOperationAuditList, {
        props: { fetchFn },
        global: { stubs: stubsFor({ operation: 'export', startDate: 1, endDate: 2 }) },
      })
      expect(w.html()).toContain('---')
    })

    it('renders ScheduledOperationAuditHistory when records present', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ScheduledOperationAuditList, {
        props: { fetchFn },
        global: {
          stubs: stubsFor({
            id: 5,
            operation: 'export',
            childModel: 'request',
            startDate: 1,
            endDate: 2,
            successRecords: 10,
            failureRecords: 2,
          }),
        },
      })
      expect(
        w.findAllComponents({ name: 'ScheduledOperationAuditHistory' }).length
      ).toBeGreaterThan(0)
    })
  })
})
