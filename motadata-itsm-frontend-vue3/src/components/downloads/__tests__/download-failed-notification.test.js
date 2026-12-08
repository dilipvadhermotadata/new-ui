import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DownloadFailedNotification from '../download-failed-notification.vue'

describe('DownloadFailedNotification', () => {
  it('renders without errors', () => {
    const wrapper = mount(DownloadFailedNotification, {
      props: { trackingId: 123, title: 'Export Failed' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('displays title and trackingId', () => {
    const wrapper = mount(DownloadFailedNotification, {
      props: { trackingId: 'abc-456', title: 'Download Error' },
    })
    expect(wrapper.text()).toContain('Download Error')
    expect(wrapper.text()).toContain('abc-456')
  })

  it('applies text-white and text-left classes', () => {
    const wrapper = mount(DownloadFailedNotification, {
      props: { trackingId: 1, title: 'Failed' },
    })
    expect(wrapper.classes()).toContain('text-left')
    expect(wrapper.find('span').classes()).toContain('text-white')
  })
})
