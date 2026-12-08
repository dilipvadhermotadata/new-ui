/**
 * Test type: Component
 * Covers: modules/asset-management/components/manage-baseline/manage-baseline-detail.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
const replace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'route' })) })),
}))
const getBaselineApi = vi.fn()
const updateManageBaselineApi = vi.fn((d) => Promise.resolve({ ...d, updated: true }))
const runAutoAssignmentProcessApi = vi.fn(() => Promise.resolve())
vi.mock('@/modules/asset-management/api/manage-baseline-api', () => ({
  getBaselineApi: (...a) => getBaselineApi(...a),
  updateManageBaselineApi: (...a) => updateManageBaselineApi(...a),
  runAutoAssignmentProcessApi: (...a) => runAutoAssignmentProcessApi(...a),
}))

import ManageBaselineDetail from '@/modules/asset-management/components/manage-baseline/manage-baseline-detail.vue'

async function mountDetail(baseline = {}) {
  getBaselineApi.mockResolvedValue({ id: 1, status: 'draft', enableAutomation: false, ...baseline })
  const wrapper = shallowMount(ManageBaselineDetail, {
    props: { resourceId: 1 },
    global: { renderStubDefaultSlot: true },
  })
  await flushPromises()
  return wrapper
}

describe('ManageBaselineDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', async () => {
    const wrapper = await mountDetail()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toEqual({ description: true })
  })

  it('loads the baseline and renders the V2 shell for the baseline model', async () => {
    const w = await mountDetail()
    expect(w.vm.loading).toBe(false)
    const shell = w.findComponent({ name: 'DetailV2' })
    expect(shell.props()).toMatchObject({ moduleName: 'baseline', disabled: false })
  })

  it('declares the Attribute and Auto Assignment tabs, read-only', async () => {
    const w = await mountDetail()
    expect(w.vm.allowedTabs.map((t) => [t.id, t.componentProps.disabled])).toEqual([
      ['baselineAttributeTab', true],
      ['baselineAutoAssignmentTab', true],
    ])
    expect(w.vm.activeTabKey).toBe('baselineAttributeTab')
  })

  it('asks before publishing, then saves on a forced update', async () => {
    const w = await mountDetail()
    w.vm.handlePublishBaseline()
    expect(w.vm.showConfirmPublishBasementModal).toBe(true)
    expect(updateManageBaselineApi).not.toHaveBeenCalled()
    await w.vm.update({ status: 'published' }, true)
    expect(updateManageBaselineApi).toHaveBeenCalledWith({ id: 1, status: 'published' })
    expect(w.vm.baseline.updated).toBe(true)
  })

  it('reloads on an empty update', async () => {
    const w = await mountDetail()
    await w.vm.update({})
    expect(getBaselineApi).toHaveBeenCalledTimes(2)
  })

  it('runs the auto-assignment process for this baseline', async () => {
    const w = await mountDetail({ status: 'published', enableAutomation: true })
    w.vm.handleRunAutoAssignmentProcess()
    expect(runAutoAssignmentProcessApi).toHaveBeenCalledWith(1)
  })

  it('bumps the tab render key only when the active tab is asked for', async () => {
    const w = await mountDetail()
    await w.vm.refreshBaseline(['other'])
    expect(w.vm.tabsRerenderCount).toBe(1)
    await w.vm.refreshBaseline(['baselineAttributeTab'], true)
    expect(w.vm.tabsRerenderCount).toBe(2)
    expect(w.vm.loading).toBe(false)
  })

  it('clears the refresh loader even when the reload fails', async () => {
    const w = await mountDetail()
    getBaselineApi.mockRejectedValueOnce(new Error('x'))
    await w.vm.refreshBaseline([], true).catch(() => {})
    expect(w.vm.loading).toBe(false)
  })

  it('reloads when the route id changes', async () => {
    const w = await mountDetail()
    await w.setProps({ resourceId: 2 })
    await flushPromises()
    expect(getBaselineApi).toHaveBeenLastCalledWith(2)
  })

  it('returns to the baseline list when loading fails', async () => {
    getBaselineApi.mockRejectedValue(new Error('gone'))
    shallowMount(ManageBaselineDetail, {
      props: { resourceId: 1 },
      global: { renderStubDefaultSlot: true },
    })
    await flushPromises()
    expect(replace).toHaveBeenCalledWith({ name: 'route' })
  })
})
