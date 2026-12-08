import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template: '<div class="stub-Menu"><slot name="approval" /><slot name="reject" /></div>',
    props: ['actions'],
    methods: { hide: vi.fn() },
  },
}))

vi.mock('../variance-approval-drawer.vue', () => ({
  default: {
    name: 'VarianceApprovalDrawer',
    template: '<div class="stub-Approval"><slot /></div>',
    props: ['items', 'resource', 'resourceId', 'variance', 'selectedItemsId', 'bulkAction'],
    methods: { triggerHistory: vi.fn() },
    emits: ['refresh'],
  },
}))
vi.mock('../variance-rejection-drawer.vue', () => ({
  default: {
    name: 'VarianceRejectionDrawer',
    template: '<div class="stub-Rejection"><slot /></div>',
    props: ['items', 'resource', 'resourceId', 'variance', 'selectedItemsId', 'bulkAction'],
    methods: { triggerHistory: vi.fn() },
    emits: ['refresh'],
  },
}))

import BulkActions from '../bulk-actions.vue'

const baseProps = {
  items: [{ id: 1 }],
  selectedItemIds: [1],
  toggleSelectAll: vi.fn(),
  refreshList: vi.fn(),
  variance: [{ id: 7 }],
  resourceId: 42,
  resource: { id: 42, name: 'Server-A' },
}

const mountComponent = (overrides = {}) =>
  shallowMount(BulkActions, { props: { ...baseProps, ...overrides } })

describe('asset/baseline/summary-tab/bulk-actions.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts and exposes unselectAll', () => {
    const w = mountComponent()
    expect(w.exists()).toBe(true)
    expect(typeof w.vm.unselectAll).toBe('function')
  })

  it('exposes the two action keys: approval and reject', () => {
    const w = mountComponent()
    expect(w.vm.$.setupState.actions).toEqual(['approval', 'reject'])
  })

  it('passes selectedItemIds and resource through to drawers', () => {
    const w = mountComponent()
    const approval = w.findComponent({ name: 'VarianceApprovalDrawer' })
    expect(approval.props('selectedItemsId')).toEqual([1])
    expect(approval.props('resourceId')).toBe(42)
    expect(approval.props('resource')).toEqual({ id: 42, name: 'Server-A' })
    expect(approval.props('variance')).toEqual([{ id: 7 }])
  })

  it('triggerApproval hides menu and opens approval drawer', () => {
    const w = mountComponent()
    const hide = vi.fn()
    const triggerHistory = vi.fn()
    w.vm.$.setupState.bulkActionMenu = { hide }
    w.vm.$.setupState.approvalDrawer = { triggerHistory }
    w.vm.$.setupState.triggerApproval()
    expect(hide).toHaveBeenCalled()
    expect(triggerHistory).toHaveBeenCalled()
  })

  it('triggerReject hides menu and opens rejection drawer', () => {
    const w = mountComponent()
    const hide = vi.fn()
    const triggerHistory = vi.fn()
    w.vm.$.setupState.bulkActionMenu = { hide }
    w.vm.$.setupState.rejectionDrawer = { triggerHistory }
    w.vm.$.setupState.triggerReject()
    expect(hide).toHaveBeenCalled()
    expect(triggerHistory).toHaveBeenCalled()
  })

  it('triggerApproval safely handles null refs (optional chaining)', () => {
    const w = mountComponent()
    w.vm.$.setupState.bulkActionMenu = null
    w.vm.$.setupState.approvalDrawer = null
    expect(() => w.vm.$.setupState.triggerApproval()).not.toThrow()
  })

  it('triggerReject safely handles null refs', () => {
    const w = mountComponent()
    w.vm.$.setupState.bulkActionMenu = null
    w.vm.$.setupState.rejectionDrawer = null
    expect(() => w.vm.$.setupState.triggerReject()).not.toThrow()
  })

  it('unselectAll calls the injected toggleSelectAll', () => {
    const toggleSelectAll = vi.fn()
    const w = mountComponent({ toggleSelectAll })
    w.vm.unselectAll()
    expect(toggleSelectAll).toHaveBeenCalled()
  })

  it('forwards refresh emit from VarianceApprovalDrawer', async () => {
    const w = mountComponent()
    const approval = w.findComponent({ name: 'VarianceApprovalDrawer' })
    await approval.vm.$emit('refresh')
    expect(w.emitted('refresh')).toBeTruthy()
  })

  it('forwards refresh emit from VarianceRejectionDrawer', async () => {
    const w = mountComponent()
    const rejection = w.findComponent({ name: 'VarianceRejectionDrawer' })
    await rejection.vm.$emit('refresh')
    expect(w.emitted('refresh')).toBeTruthy()
  })
})
