import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getShortcutPreviewApi: vi.fn().mockResolvedValue({
      items: [],
      total: 0,
      shortcutDetails: { id: 1, name: 'My Shortcut', canEdit: true },
    }),
    updateShortcutApi: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />', props: ['name', 'subject'] },
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    TASK: 'task',
    USER: 'user',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
  },
}))

import { useDashboardApi } from '@/modules/dashboard/composables/useDashboardApi'
import ShortcutView from '../shortcut-view.vue'

const defaultShortcut = { id: 1, shortCutType: 'request' }
const defaultFilters = { timeType: 'today' }

describe('ShortcutView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutPreviewApi: vi.fn().mockResolvedValue({
        items: [],
        total: 0,
        shortcutDetails: { id: 1, name: 'My Shortcut', canEdit: true },
      }),
      updateShortcutApi: vi.fn().mockResolvedValue({}),
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: defaultShortcut, filters: defaultFilters },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('fetchShortCutPreview calls getShortcutPreviewApi and sets shortcutDetails', async () => {
    const getShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [{ id: 1, subject: 'Test' }],
      shortcutDetails: { id: 1, name: 'SC', canEdit: true },
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutPreviewApi,
      updateShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: defaultShortcut, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(getShortcutPreviewApi).toHaveBeenCalledWith(1, 'request', defaultFilters, 10, undefined)
    expect(wrapper.vm.shortcutDetails.name).toBe('SC')
  })

  it('fetchShortCutPreview uses request columns for request shortCutType', async () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1, shortCutType: 'request' }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.shortcutColumns.some((c) => c.key === 'requestSubject')).toBe(true)
  })

  it('fetchShortCutPreview uses task columns for task shortCutType', async () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1, shortCutType: 'task' }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.shortcutColumns.some((c) => c.key === 'taskSubject')).toBe(true)
  })

  it('fetchShortCutPreview builds dynamic columns when no shortCutType', async () => {
    const getShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [{ name: 'A', count: 1 }],
      shortcutDetails: { id: 1 },
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutPreviewApi,
      updateShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1 }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.shortcutColumns.map((c) => c.key)).toEqual(['name', 'count'])
  })

  it('currentModuleName returns task for task type', () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1, shortCutType: 'task' }, filters: defaultFilters },
    })
    expect(wrapper.vm.currentModuleName).toBe('task')
  })

  it('currentModuleName returns request for request type', () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1, shortCutType: 'request' }, filters: defaultFilters },
    })
    expect(wrapper.vm.currentModuleName).toBe('request')
  })

  it('viewAllLink returns my-tasks route for task type when items exist', async () => {
    const getShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [{ id: 1 }],
      shortcutDetails: {},
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutPreviewApi,
      updateShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1, shortCutType: 'task' }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.viewAllLink.name).toBe('my-tasks')
  })

  it('shouldShowViewIcon is false when disabled=true', () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: defaultShortcut, filters: defaultFilters, disabled: true },
    })
    expect(wrapper.vm.shouldShowViewIcon).toBe(false)
  })

  it('filters watch increments renderCount', async () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: defaultShortcut, filters: { timeType: 'today' } },
    })
    const before = wrapper.vm.renderCount
    await wrapper.setProps({ filters: { timeType: 'yesterday' } })
    expect(wrapper.vm.renderCount).toBe(before + 1)
  })

  it('isOutOfSync watch increments renderCount when true', async () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: defaultShortcut, filters: defaultFilters, isOutOfSync: false },
    })
    const before = wrapper.vm.renderCount
    await wrapper.setProps({ isOutOfSync: true })
    expect(wrapper.vm.renderCount).toBe(before + 1)
  })

  it('showWidgetForm emits edit so the board opens the shared create/edit modal', () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: defaultShortcut, filters: defaultFilters },
    })
    wrapper.vm.$.setupState.shortcutDetails = { id: 1, name: 'SC', canEdit: true }
    wrapper.vm.$.setupState.showWidgetForm()
    const [{ item, preview }] = wrapper.emitted('edit')[0]
    expect(item).toEqual({ id: 1, name: 'SC', canEdit: true, type: 'shortcut' })
    expect(item).not.toBe(wrapper.vm.$.setupState.shortcutDetails)
    expect(preview).toEqual(defaultShortcut)
  })

  it('shouldShowViewIcon is false when error has 403 response', () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: defaultShortcut, filters: defaultFilters, disabled: false },
    })
    wrapper.vm.$.setupState.error = { response: { status: 403 } }
    expect(wrapper.vm.shouldShowViewIcon).toBe(false)
  })

  it('viewAllLink returns approval route for approval shortCutType', async () => {
    const getShortcutPreviewApi = vi
      .fn()
      .mockResolvedValue({ items: [{ id: 1 }], shortcutDetails: {} })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutPreviewApi,
      updateShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1, shortCutType: 'approval' }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.viewAllLink?.name).toBe('my-approval')
  })

  it('viewAllLink returns online_technician route for online_technician shortCutType', async () => {
    const getShortcutPreviewApi = vi
      .fn()
      .mockResolvedValue({ items: [{ id: 1 }], shortcutDetails: {} })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutPreviewApi,
      updateShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 7, shortCutType: 'online_technician' }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.viewAllLink?.name).toBe('user-sessions')
  })

  it('viewAllLink returns dashboard.view-shortcut for unknown shortCutType', async () => {
    const getShortcutPreviewApi = vi
      .fn()
      .mockResolvedValue({ items: [{ id: 1 }], shortcutDetails: {} })
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutPreviewApi,
      updateShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 3, shortCutType: 'custom_query' }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.viewAllLink?.name).toBe('dashboard.view-shortcut')
  })

  it('fetchShortCutPreview uses approval columns for approval shortCutType', async () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1, shortCutType: 'approval' }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.$.setupState.shortcutColumns.some((c) => c.key === 'approvalType')).toBe(true)
  })

  it('fetchShortCutPreview uses online_technician columns for online_technician shortCutType', async () => {
    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: { id: 1, shortCutType: 'online_technician' }, filters: defaultFilters },
    })
    await wrapper.vm.fetchShortCutPreview()
    expect(wrapper.vm.$.setupState.shortcutColumns.some((c) => c.key === 'logonName')).toBe(true)
  })

  it('fetchShortCutPreview sets error on API failure', async () => {
    const err = new Error('api fail')
    vi.mocked(useDashboardApi).mockReturnValue({
      getShortcutPreviewApi: vi.fn().mockRejectedValue(err),
      updateShortcutApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(ShortcutView, {
      props: { shortcut: defaultShortcut, filters: defaultFilters },
    })
    try {
      await wrapper.vm.fetchShortCutPreview()
    } catch (e) {}
    expect(wrapper.vm.$.setupState.error).toBe(err)
  })
})
