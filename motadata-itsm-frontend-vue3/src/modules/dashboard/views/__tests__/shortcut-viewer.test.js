import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getShortcutPreviewApi: vi.fn().mockResolvedValue({
      items: [{ name: 'col1', value: 1 }],
      shortcutDetails: { name: 'My Shortcut' },
      total: 1,
    }),
  })),
}))

import ShortcutViewer from '../shortcut-viewer.vue'

describe('ShortcutViewer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes fetchShortCutPreview as a function', () => {
    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    expect(typeof wrapper.vm.fetchShortCutPreview).toBe('function')
  })

  it('starts with empty shortcutColumns', () => {
    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    expect(wrapper.vm.shortcutColumns).toEqual([])
  })

  it('starts with empty shortcutDetails', () => {
    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    expect(wrapper.vm.shortcutDetails).toEqual({})
  })

  it('backLink points to dashboard route', () => {
    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    expect(wrapper.vm.backLink).toMatchObject({ name: 'dashboard' })
  })

  it('fetchShortCutPreview builds columns from item keys', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [{ id: 1, name: 'test' }],
      shortcutDetails: { name: 'SC' },
      total: 1,
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getShortcutPreviewApi })

    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    await wrapper.vm.fetchShortCutPreview()

    expect(wrapper.vm.shortcutColumns).toEqual([
      { name: 'id', key: 'id' },
      { name: 'name', key: 'name' },
    ])
    expect(wrapper.vm.shortcutDetails).toEqual({ name: 'SC' })
  })

  it('fetchShortCutPreview adds generated id when items have no id', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [{ name: 'test' }],
      shortcutDetails: { name: 'SC' },
      total: 1,
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getShortcutPreviewApi })

    const { generateId } = await import('@/utils/id')
    vi.mocked(generateId).mockReturnValue('new-id')

    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    const result = await wrapper.vm.fetchShortCutPreview()
    expect(result.items[0].id).toBe('new-id')
  })

  it('fetchShortCutPreview forwards limit and offset to the API', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [],
      shortcutDetails: {},
      total: 0,
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getShortcutPreviewApi })

    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    await wrapper.vm.fetchShortCutPreview(25, 50)

    // test route has no params/query, so id and filter dates are undefined
    expect(getShortcutPreviewApi).toHaveBeenCalledWith(
      undefined,
      undefined,
      { startDate: undefined, endDate: undefined },
      25,
      50
    )
  })

  it('fetchShortCutPreview returns empty columns when no items', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [],
      shortcutDetails: {},
      total: 0,
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getShortcutPreviewApi })

    const wrapper = shallowMountWithPlugins(ShortcutViewer)
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.shortcutColumns).toEqual([])
  })
})
