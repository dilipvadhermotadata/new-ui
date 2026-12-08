import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetScheduledOperationAuditHistoryApi = vi.fn().mockResolvedValue([])

vi.mock('@modules/organization/admin-audit-api.js', () => ({
  getScheduledOperationAuditHistoryApi: (...a) => mockGetScheduledOperationAuditHistoryApi(...a),
}))

import ScheduledOperationAuditHistory from '../../admin-audit/scheduled-operation-audit-history.vue'

function mount(props = {}) {
  return shallowMount(ScheduledOperationAuditHistory, {
    props: { totalRecords: 5, ...props },
  })
}

describe('ScheduledOperationAuditHistory component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('showDrawer defaults to false', () => {
    expect(mount().vm.showDrawer).toBe(false)
  })

  it('tableColumns has name and subject keys', () => {
    const wrapper = mount()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('subject')
  })

  it('triggerAction emits trigger event', () => {
    const wrapper = mount()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('triggerAction opens drawer when not disabled (after timeout)', async () => {
    const wrapper = mount({ disabled: false })
    wrapper.vm.triggerAction()
    await new Promise((r) => setTimeout(r, 450))
    expect(wrapper.vm.showDrawer).toBe(true)
  })

  it('triggerAction does not open drawer when disabled', async () => {
    const wrapper = mount({ disabled: true })
    wrapper.vm.triggerAction()
    await new Promise((r) => setTimeout(r, 450))
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('hideDrawer sets showDrawer to false', () => {
    const wrapper = mount()
    wrapper.vm.showDrawer = true
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('getScheduledOperationAuditHistory calls API with correct args', () => {
    const wrapper = mount({ id: 42, success: true })
    wrapper.vm.getScheduledOperationAuditHistory(10, 0)
    expect(mockGetScheduledOperationAuditHistoryApi).toHaveBeenCalledWith(
      42,
      { success: true },
      10,
      0
    )
  })
})
