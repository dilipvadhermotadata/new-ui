import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { getRemoteOfficesApi } = vi.hoisted(() => ({ getRemoteOfficesApi: vi.fn() }))

vi.mock('@/modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: (...a) => getRemoteOfficesApi(...a),
}))

import RemoteOfficeStatus from '../remote-office-status.vue'
import StatusBreakdownList from '../status-breakdown-list.vue'

describe('analytics-tab/remote-office-status.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getRemoteOfficesApi.mockResolvedValue({ items: [] })
  })

  it('mounts with empty defaults', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus)
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('officeOptions falls back to id-only labels when remoteOfficeList is empty', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus, {
      props: { remoteOfficeIds: [1, 2] },
    })
    await flushPromises()
    expect(w.vm.$.setupState.officeOptions).toEqual([
      { key: 1, text: 'office_with_id' },
      { key: 2, text: 'office_with_id' },
    ])
  })

  it('officeOptions uses fetched office names when available', async () => {
    getRemoteOfficesApi.mockResolvedValueOnce({ items: [{ id: 1, name: 'HQ' }] })
    const w = shallowMountWithPlugins(RemoteOfficeStatus, {
      props: { remoteOfficeIds: [1] },
    })
    await flushPromises()
    expect(w.vm.$.setupState.officeOptions).toEqual([{ key: 1, text: 'HQ' }])
  })

  it('currentOfficeData reads from remoteOfficeSummary[modelValue].statusdata', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus, {
      props: {
        modelValue: 'office-1',
        remoteOfficeSummary: { 'office-1': { statusdata: { total: 10, success: 7 } } },
      },
    })
    await flushPromises()
    expect(w.vm.$.setupState.currentOfficeData).toEqual({ total: 10, success: 7 })
  })

  it('currentOfficeData defaults to {} when modelValue not in summary', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus, { props: { modelValue: 'missing' } })
    await flushPromises()
    expect(w.vm.$.setupState.currentOfficeData).toEqual({})
  })

  it('emits "update:modelValue" with first office key when modelValue is empty', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus, {
      props: { remoteOfficeIds: [5, 6] },
    })
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0]).toEqual([5])
  })

  it('emits new "update:modelValue" when current value falls outside options list', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus, {
      props: { modelValue: 999, remoteOfficeIds: [5] },
    })
    await flushPromises()
    const lastEmit = w.emitted('update:modelValue').slice(-1)[0]
    expect(lastEmit).toEqual([5])
  })

  it('refetches offices when remoteOfficeIds changes', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus, {
      props: { remoteOfficeIds: [1] },
    })
    await flushPromises()
    getRemoteOfficesApi.mockClear()
    await w.setProps({ remoteOfficeIds: [2, 3] })
    await flushPromises()
    expect(getRemoteOfficesApi).toHaveBeenCalled()
  })

  it('getRemoteOffices early-returns when ids missing', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus)
    await flushPromises()
    getRemoteOfficesApi.mockClear()
    await w.vm.$.setupState.getRemoteOffices([])
    expect(getRemoteOfficesApi).not.toHaveBeenCalled()
  })

  it('getRemoteOffices recovers from API error to empty list', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus)
    await flushPromises()
    getRemoteOfficesApi.mockRejectedValueOnce(new Error('boom'))
    const r = await w.vm.$.setupState.getRemoteOffices([1])
    expect(r).toEqual({ items: [] })
    expect(w.vm.$.setupState.remoteOfficeList).toEqual([])
  })

  // The "Other" row lives in the breakdown list now, so the card opens the
  // drawer in response to that child's event rather than its own handler.
  it('opens the breakdown drawer when the list emits open-other', async () => {
    const w = shallowMountWithPlugins(RemoteOfficeStatus)
    await flushPromises()
    expect(w.vm.$.setupState.otherStatusDrawerVisible).toBe(false)
    w.findComponent(StatusBreakdownList).vm.$emit('open-other')
    await flushPromises()
    expect(w.vm.$.setupState.otherStatusDrawerVisible).toBe(true)
  })
})
