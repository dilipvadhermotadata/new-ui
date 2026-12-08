/**
 * Lazy-virtualization gate contract.
 *
 * The dashbard-virtualization branch made every dashboard widget defer its
 * data fetch until it scrolls into view (via useLazyVisibility -> hasBeenVisible).
 * These tests pin that gate down with a CONTROLLABLE visibility ref so we can
 * assert both halves of the contract: nothing fetches while off-screen, and the
 * fetch (or real content) appears the moment the widget becomes visible.
 *
 * The observer mechanics themselves live in
 * src/composables/__tests__/useLazyVisibility.test.js — here we only test wiring.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

// ── Shared, test-controlled visibility ref ──────────────────────
const holder = vi.hoisted(() => ({ visible: null }))
vi.mock('@/composables/useLazyVisibility', async () => {
  const { ref } = await vi.importActual('vue')
  holder.visible = ref(false)
  return {
    useLazyVisibility: () => ({ isVisible: holder.visible, hasBeenVisible: holder.visible }),
  }
})

// ── Dashboard API spies ─────────────────────────────────────────
const spies = vi.hoisted(() => ({
  getKpiPreviewApi: vi.fn(),
  updateKpiApi: vi.fn(),
  getWidgetPreviewApi: vi.fn(),
  updateWidgetApi: vi.fn(),
  downloadWidgetApi: vi.fn(),
  getShortcutPreviewApi: vi.fn(),
  updateShortcutApi: vi.fn(),
}))
vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: () => spies,
}))

// ── Misc deps the three views pull in ───────────────────────────
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/utils/auth', () => ({ isCxoTechnician: () => false }))
vi.mock('@/utils/id', () => ({ generateId: () => 'gen-id' }))
vi.mock('@/components/chart/helper', () => ({
  WidgetTypeConstants: { PIE: 'pie', VERTICAL_BAR: 'verticalBar', LINE: 'line' },
}))
vi.mock('@/components/chart/chart-series-builder', () => ({ default: () => null }))
vi.mock('@/modules/dashboard/components/widget-form.vue', () => ({
  default: { name: 'WidgetForm', template: '<div />' },
}))
vi.mock('@/modules/dashboard/components/shortcut-form.vue', () => ({
  default: { name: 'ShortcutForm', template: '<div />' },
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', TASK: 'task', USER: 'user' },
}))

import KpiView from '../kpi-view.vue'
import WidgetView from '../widget-view.vue'
import ShortcutView from '../shortcut-view.vue'

async function scrollIntoView() {
  holder.visible.value = true
  await nextTick()
  await Promise.resolve()
}

const filters = { timeType: 'today' }

// Track + tear down wrappers between tests. The visibility ref is shared across
// instances, so a wrapper left mounted from a prior test would also react when
// we flip visibility, double-firing getData. Unmounting keeps each test isolated.
let mounted = []
const track = (wrapper) => {
  mounted.push(wrapper)
  return wrapper
}

beforeEach(() => {
  if (holder.visible) holder.visible.value = false
  Object.values(spies).forEach((s) => s.mockReset())
  spies.getKpiPreviewApi.mockResolvedValue({ value: 1, kpi: {} })
  spies.getWidgetPreviewApi.mockResolvedValue({
    widget: { id: 5, visulizationType: 'line' },
    data: { noData: true },
  })
  spies.getShortcutPreviewApi.mockResolvedValue({ items: [], total: 0, shortcutDetails: {} })
})

afterEach(() => {
  mounted.forEach((w) => w.unmount())
  mounted = []
})

describe('KpiView lazy gate', () => {
  const mountKpi = () =>
    track(shallowMountWithPlugins(KpiView, { props: { dashlet: { id: 3, name: 'K' }, filters } }))

  it('does not fetch while off-screen', async () => {
    mountKpi()
    await nextTick()
    expect(spies.getKpiPreviewApi).not.toHaveBeenCalled()
  })

  it('fetches as soon as it scrolls into view', async () => {
    mountKpi()
    expect(spies.getKpiPreviewApi).not.toHaveBeenCalled()

    await scrollIntoView()

    expect(spies.getKpiPreviewApi).toHaveBeenCalledTimes(1)
    expect(spies.getKpiPreviewApi).toHaveBeenCalledWith(3, filters)
  })

  it('does not refetch on filter change while still off-screen', async () => {
    const wrapper = mountKpi()
    await wrapper.setProps({ filters: { timeType: 'this_week' } })
    await nextTick()
    expect(spies.getKpiPreviewApi).not.toHaveBeenCalled()
  })
})

describe('WidgetView lazy gate', () => {
  const mountWidget = (props = {}) =>
    track(shallowMountWithPlugins(WidgetView, { props: { dashlet: { id: 5, name: 'W' }, filters, ...props } }))

  it('does not fetch while off-screen', async () => {
    mountWidget()
    await nextTick()
    expect(spies.getWidgetPreviewApi).not.toHaveBeenCalled()
  })

  it('fetches once visible', async () => {
    mountWidget()
    await scrollIntoView()
    expect(spies.getWidgetPreviewApi).toHaveBeenCalledTimes(1)
    expect(spies.getWidgetPreviewApi).toHaveBeenCalledWith(5, filters)
  })

  it('isOutOfSync does not trigger a fetch while off-screen', async () => {
    const wrapper = mountWidget({ isOutOfSync: false })
    await wrapper.setProps({ isOutOfSync: true })
    await nextTick()
    expect(spies.getWidgetPreviewApi).not.toHaveBeenCalled()
  })
})

describe('ShortcutView lazy gate', () => {
  const mountShortcut = () =>
    track(
      shallowMountWithPlugins(ShortcutView, {
        props: { shortcut: { id: 1, shortCutType: 'request' }, filters },
      })
    )

  // No shimmer off-screen: it animates its background on every frame, and a board full
  // of them repaints continuously while the tiles in view are trying to load.
  it('renders an inert placeholder (no skeleton, no CRUD list) while off-screen', async () => {
    const wrapper = mountShortcut()
    await nextTick()
    expect(wrapper.findComponent({ name: 'FlotoTableSkeleton' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(false)
  })

  it('swaps the skeleton for the CRUD list once visible', async () => {
    const wrapper = mountShortcut()
    await scrollIntoView()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoTableSkeleton' }).exists()).toBe(false)
  })
})
