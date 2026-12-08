import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

const mockGetNotificationsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockRemoveNotificationsApi = vi.fn().mockResolvedValue({})
const mockMarkAsReadNotificationsApi = vi.fn().mockResolvedValue({})
const mockMarkAllAsReadNotificationsApi = vi.fn().mockResolvedValue({})
const mockClearAllNotificationsApi = vi.fn().mockResolvedValue({})

vi.mock('../notification-support-api', () => ({
  getNotificationsApi: (...args) => mockGetNotificationsApi(...args),
  removeNotificationsApi: (...args) => mockRemoveNotificationsApi(...args),
  markAsReadNotificationsApi: (...args) => mockMarkAsReadNotificationsApi(...args),
  markAllAsReadNotificationsApi: (...args) => mockMarkAllAsReadNotificationsApi(...args),
  clearAllNotificationsApi: (...args) => mockClearAllNotificationsApi(...args),
}))

vi.mock('../notification-setting.vue', () => ({
  default: {
    name: 'NotificationSetting',
    template: '<div class="notification-setting" />',
  },
}))

vi.mock('../single-item.vue', () => ({
  default: {
    name: 'Item',
    props: ['item', 'type'],
    emits: ['remove', 'markAsRead'],
    template: '<div class="single-item" />',
  },
}))

import NotificationSupport from '../notification-support.vue'

describe('NotificationSupport', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(NotificationSupport)
    expect(wrapper.exists()).toBe(true)
  })

  it('count defaults to 0', () => {
    const wrapper = mount(NotificationSupport)
    expect(wrapper.props('count')).toBe(0)
  })

  it('isOpen initializes as false', () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
  })

  it('notificationItems initializes as empty array', () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    expect(state.notificationItems).toEqual([])
  })

  it('handleOpen sets isOpen to true', () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.handleOpen()
    expect(state.isOpen).toBe(true)
  })

  it('handleOpen emits onUpdateCount', () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.handleOpen()
    expect(wrapper.emitted('onUpdateCount')).toBeTruthy()
  })

  it('getNotifications calls getNotificationsApi and updates notificationItems', async () => {
    mockGetNotificationsApi.mockResolvedValue({
      items: [{ id: 1, message: 'test' }],
      total: 1,
    })
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'all'
    const result = await state.getNotifications(20, 0)
    expect(mockGetNotificationsApi).toHaveBeenCalledWith(20, 0)
    expect(state.notificationItems).toHaveLength(1)
    expect(result.items).toHaveLength(1)
  })

  it('deleteNotifications calls removeNotificationsApi', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    const item = { id: 5 }
    await state.deleteNotifications(item)
    expect(mockRemoveNotificationsApi).toHaveBeenCalledWith(item)
  })

  it('updateNotifications calls markAsReadNotificationsApi', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    const item = { id: 3 }
    await state.updateNotifications(item)
    expect(mockMarkAsReadNotificationsApi).toHaveBeenCalledWith(item)
  })

  it('read dot in All toggles through the update function and keeps the item', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'all'
    const updateFn = vi.fn().mockResolvedValue({})
    const removeItem = vi.fn()
    const item = { id: 1, read: true }
    await state.markAsRead(item, updateFn, removeItem)
    expect(updateFn).toHaveBeenCalledWith(item)
    expect(removeItem).not.toHaveBeenCalled()
  })

  it('markAllAsRead calls markAllAsReadNotificationsApi', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.crudContainer = { refresh: vi.fn() }
    await state.markAllAsRead()
    expect(mockMarkAllAsReadNotificationsApi).toHaveBeenCalled()
  })

  it('clearAllNotification calls clearAllNotificationsApi', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.crudContainer = { refresh: vi.fn() }
    await state.clearAllNotification()
    expect(mockClearAllNotificationsApi).toHaveBeenCalled()
  })

  it('opening an unread notification in All marks it read in place', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'all'
    const updateFn = vi.fn().mockResolvedValue({})
    const removeItem = vi.fn()
    const item = { id: 4, read: false }
    await state.markAsReadOnOpen(item, updateFn, removeItem)
    expect(updateFn).toHaveBeenCalledWith(item)
    expect(removeItem).not.toHaveBeenCalled()
  })

  it('opening an already read notification sends nothing', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    const updateFn = vi.fn()
    await state.markAsReadOnOpen({ id: 4, read: true }, updateFn, vi.fn())
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('reading a notification in Unread removes it from the list', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'unread'
    const updateFn = vi.fn().mockResolvedValue({})
    const removeItem = vi.fn()
    const item = { id: 9, read: false }
    await state.markAsReadOnOpen(item, updateFn, removeItem)
    expect(updateFn).toHaveBeenCalledWith(item)
    expect(removeItem).toHaveBeenCalledWith(item)
  })

  it('Unread load more starts earlier by the number of items read since the first page', async () => {
    mockGetNotificationsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'unread'
    await state.getNotifications(20, 0)
    for (const id of [1, 2, 3, 4, 5]) {
      await state.markAsReadOnOpen({ id, read: false }, vi.fn().mockResolvedValue({}), vi.fn())
    }
    await state.getNotifications(20, 20)
    expect(mockGetNotificationsApi).toHaveBeenLastCalledWith(20, 15, false)
  })

  it('All load more starts earlier by the number of items deleted since the first page', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'all'
    await state.getNotifications(20, 0)
    await state.deleteNotifications({ id: 1 })
    await state.deleteNotifications({ id: 2 })
    await state.getNotifications(20, 20)
    expect(mockGetNotificationsApi).toHaveBeenLastCalledWith(20, 18)
  })

  it('Unread load more counts both reads and deletes', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'unread'
    await state.getNotifications(20, 0)
    await state.markAsReadOnOpen({ id: 1, read: false }, vi.fn().mockResolvedValue({}), vi.fn())
    await state.deleteNotifications({ id: 2 })
    await state.getNotifications(20, 20)
    expect(mockGetNotificationsApi).toHaveBeenLastCalledWith(20, 18, false)
  })

  it('a failed delete does not shift the next page', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'all'
    await state.getNotifications(20, 0)
    mockRemoveNotificationsApi.mockRejectedValueOnce(new Error('fail'))
    await expect(state.deleteNotifications({ id: 1 })).rejects.toThrow('fail')
    await state.getNotifications(20, 20)
    expect(mockGetNotificationsApi).toHaveBeenLastCalledWith(20, 20)
  })

  it('a fresh first page resets the shift', async () => {
    const wrapper = mount(NotificationSupport)
    const state = wrapper.vm.$.setupState
    state.activeTab = 'all'
    await state.getNotifications(20, 0)
    await state.deleteNotifications({ id: 1 })
    await state.getNotifications(20, 0)
    await state.getNotifications(20, 20)
    expect(mockGetNotificationsApi).toHaveBeenLastCalledWith(20, 20)
  })
})
