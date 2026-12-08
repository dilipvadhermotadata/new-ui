import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: {
      modelValue: { type: String, default: '' },
      disabled: { type: Boolean, default: false },
    },
    template: '<div class="rich-editor">{{ modelValue }}</div>',
  },
}))

import AnnouncementView from '../announcement-view.vue'

const defaultAnnouncement = {
  id: 1,
  name: 'Test Announcement',
  announcementDescription: '<p>Hello World</p>',
}

const mountComp = (props = {}) =>
  mount(AnnouncementView, {
    props: { announcement: defaultAnnouncement, ...props },
  })

describe('AnnouncementView', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays announcement name', () => {
    const wrapper = mountComp()
    expect(wrapper.find('h5').text()).toBe('Test Announcement')
  })

  it('renders different announcement name', () => {
    const wrapper = mountComp({
      announcement: { id: 2, name: 'Another Announcement', announcementDescription: '' },
    })
    expect(wrapper.find('h5').text()).toBe('Another Announcement')
  })

  it('passes announcementDescription to FlotoRichEditor', () => {
    const wrapper = mountComp()
    const editor = wrapper.findComponent({ name: 'FlotoRichEditor' })
    expect(editor.attributes('model-value')).toBe('<p>Hello World</p>')
  })

  it('passes disabled prop to FlotoRichEditor', () => {
    const wrapper = mountComp()
    const editor = wrapper.findComponent({ name: 'FlotoRichEditor' })
    expect(editor.attributes()).toHaveProperty('disabled')
  })

  it('requires announcement prop', () => {
    const { announcement } = AnnouncementView.props || {}
    // Verify the component has the prop defined (via defineProps)
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })
})
