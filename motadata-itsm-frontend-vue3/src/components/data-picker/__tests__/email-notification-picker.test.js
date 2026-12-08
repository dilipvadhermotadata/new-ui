import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/email-notification/email-notification-api', () => ({
  getNotificationsApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Ticket Created', enabled: true },
      { id: 2, name: 'Ticket Closed', enabled: true },
      { id: 3, name: 'Disabled Notif', enabled: false },
    ],
  }),
}))

import EmailNotificationPicker from '@components/data-picker/email-notification-picker.vue'
import { getNotificationsApi } from '@/modules/email-notification/email-notification-api'

describe('EmailNotificationPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) =>
    mount(EmailNotificationPicker, {
      props: { moduleName: 'request', ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('fetches notifications on mount', async () => {
    wrap()
    await flushPromises()
    expect(getNotificationsApi).toHaveBeenCalled()
  })

  it('filters out disabled notifications', async () => {
    const w = wrap()
    await flushPromises()
    expect(w.vm.$.setupState.options).toHaveLength(2)
  })

  it('maps items with text=name, key=id', async () => {
    const w = wrap()
    await flushPromises()
    expect(w.vm.$.setupState.options[0]).toMatchObject({ text: 'Ticket Created', key: 1 })
  })

  it('passes serviceCatalogId as refId', async () => {
    wrap({ serviceCatalogId: 42 })
    await flushPromises()
    expect(getNotificationsApi).toHaveBeenCalledWith(
      { moduleName: 'request' },
      undefined,
      undefined,
      { refId: 42 }
    )
  })
})
