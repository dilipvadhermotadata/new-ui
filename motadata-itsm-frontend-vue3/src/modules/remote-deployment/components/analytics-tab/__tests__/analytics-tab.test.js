import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { getPatchAnalyticsApi, getRemoteOfficesApi } = vi.hoisted(() => ({
  getPatchAnalyticsApi: vi.fn(),
  getRemoteOfficesApi: vi.fn(),
}))

vi.mock('@/modules/patch/patch-api', () => ({
  getPatchAnalyticsApi: (...a) => getPatchAnalyticsApi(...a),
}))
vi.mock('@/modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: (...a) => getRemoteOfficesApi(...a),
}))

import AnalyticsTab from '../analytics-tab.vue'

// Complete analytics shape: the component's onMounted REPLACES the default ref with whatever the
// API returns, so every key the template reads has to be present.
const fullShape = (over = {}) => ({
  remoteOfficeIds: [1, 2],
  platformSummary: {},
  severitySummary: {},
  categorySummary: {},
  remoteOfficeSummary: {},
  executionStatusWiseCount: { statusdata: {}, successRate: 0 },
  categories: [],
  totalDevices: 0,
  success_rate: 0,
  ...over,
})

describe('analytics-tab/analytics-tab.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getPatchAnalyticsApi.mockResolvedValue(fullShape())
    getRemoteOfficesApi.mockResolvedValue({ items: [{ id: 1, name: 'A' }] })
  })

  const mountTab = () =>
    shallowMountWithPlugins(AnalyticsTab, {
      props: { resourceId: 1, moduleName: 'patch_remote_deployment' },
    })

  it('mounts and fetches analytics on mount', async () => {
    mountTab()
    await flushPromises()
    expect(getPatchAnalyticsApi).toHaveBeenCalledWith('patch_remote_deployment', 1)
  })

  it('survives getPatchAnalyticsApi rejection without throwing (loading still flips)', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      getPatchAnalyticsApi.mockRejectedValueOnce(new Error('boom'))
      expect(() => mountTab()).not.toThrow()
      await flushPromises()
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('leaves the remote office lookup to RemoteOfficeStatus', async () => {
    mountTab()
    await flushPromises()
    expect(getRemoteOfficesApi).not.toHaveBeenCalled()
  })

  it('mounts cleanly when API returns empty remoteOfficeIds', async () => {
    getPatchAnalyticsApi.mockResolvedValueOnce(fullShape({ remoteOfficeIds: [] }))
    expect(() => mountTab()).not.toThrow()
    await flushPromises()
  })

  it('mounts cleanly when API returns no remoteOfficeIds key', async () => {
    const noIds = fullShape()
    delete noIds.remoteOfficeIds
    getPatchAnalyticsApi.mockResolvedValueOnce(noIds)
    expect(() => mountTab()).not.toThrow()
    await flushPromises()
  })

  it('shows the severity card for patch deployments only', async () => {
    const patch = mountTab()
    await flushPromises()
    expect(patch.findComponent({ name: 'SeverityStatusCard' }).exists()).toBe(true)
    expect(patch.findComponent({ name: 'PlatformStatusCard' }).exists()).toBe(true)

    const pkg = shallowMountWithPlugins(AnalyticsTab, {
      props: { resourceId: 1, moduleName: 'packages_remote_deployment' },
    })
    await flushPromises()
    expect(pkg.findComponent({ name: 'SeverityStatusCard' }).exists()).toBe(false)
    expect(pkg.findComponent({ name: 'CategoryPatchStatus' }).exists()).toBe(false)
    expect(pkg.findComponent({ name: 'PlatformStatusCard' }).exists()).toBe(true)
  })

  it('accepts string resourceId without throwing', async () => {
    expect(() =>
      shallowMountWithPlugins(AnalyticsTab, {
        props: { resourceId: '42', moduleName: 'patch_remote_deployment' },
      })
    ).not.toThrow()
    await flushPromises()
  })

  // OS + severity cards share one wrapping row, each sized by its tile count.
  it('sizes the OS and severity cards by tile count so light cards share a row', async () => {
    const block = { statusdata: { total: 1 }, successRate: 100 }
    getPatchAnalyticsApi.mockResolvedValueOnce(
      fullShape({
        platformSummary: { windows: block, mac: block },
        severitySummary: { critical: block },
      })
    )
    const w = mountTab()
    await flushPromises()
    const os = w.findComponent({ name: 'PlatformStatusCard' })
    const sev = w.findComponent({ name: 'SeverityStatusCard' })
    expect(os.element.parentElement).toBe(sev.element.parentElement)
    expect(os.element.parentElement.classList).toContain('flex-wrap')
    expect(os.attributes('style')).toContain('flex: 2 1 704px')
    expect(sev.attributes('style')).toContain('flex: 1 1 368px')
  })
})
