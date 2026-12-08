import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../../../api/snmp-properties-api', () => ({
  bulkUpdateSnmpPropertiesApi: vi.fn().mockResolvedValue({}),
}))

import EditTableNameDrawer from '../edit-table-name-drawer.vue'

const mountDrawer = () =>
  shallowMount(EditTableNameDrawer, {
    props: { tableName: 'ifTable', deviceId: 1, properties: [{ id: 1 }, { id: 2 }] },
  })

describe('EditTableNameDrawer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // BugHunt #367: the drawer stays mounted, so the previous edit leaked into the next bulk update
  it('resets tableName to the current table when the drawer is reopened', () => {
    const wrapper = mountDrawer()
    const state = wrapper.vm.$.setupState

    state.trigger()
    vi.advanceTimersByTime(400)
    state.formData.tableName = 'someOtherTable'
    state.isDrawerOpen = false

    state.trigger()
    vi.advanceTimersByTime(400)

    expect(state.formData.tableName).toBe('ifTable')
    expect(state.isDrawerOpen).toBe(true)
  })

  it('follows a changed tableName prop on the next open', async () => {
    const wrapper = mountDrawer()
    const state = wrapper.vm.$.setupState

    await wrapper.setProps({ tableName: 'renamedTable' })
    state.trigger()
    vi.advanceTimersByTime(400)

    expect(state.formData.tableName).toBe('renamedTable')
  })
})
