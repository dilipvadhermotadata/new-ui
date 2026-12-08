import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoAvatarName from '../_base-avatar-name.vue'

describe('FlotoAvatarName', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John Doe' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has avatar-name-container class', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John Doe' },
    })
    expect(wrapper.find('.avatar-name-container').exists()).toBe(true)
  })

  it('shows name text', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'Jane Smith' },
    })
    expect(wrapper.find('.name-text').text()).toBe('Jane Smith')
  })

  it('shows MTooltip when showTooltip is true', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John Doe', showTooltip: true },
    })
    const tooltip = wrapper.findComponent({ name: 'MTooltip' })
    expect(tooltip.exists()).toBe(true)
  })

  it('does not show MTooltip when showTooltip is false', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John Doe', showTooltip: false },
    })
    const tooltip = wrapper.findComponent({ name: 'MTooltip' })
    expect(tooltip.exists()).toBe(false)
  })

  it('renders FlotoUserAvatar with undefined avatar when useIcon is true', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John', useIcon: true, avatar: 'some-avatar.png' },
    })
    const userAvatar = wrapper.findComponent({ name: 'FlotoUserAvatar' })
    expect(userAvatar.exists()).toBe(true)
    expect(userAvatar.attributes('avatar')).toBeUndefined()
  })

  it('renders FlotoUserAvatar with avatar prop when useIcon is false', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John', useIcon: false, avatar: 'avatar.png' },
    })
    const userAvatar = wrapper.findComponent({ name: 'FlotoUserAvatar' })
    expect(userAvatar.attributes('avatar')).toBe('avatar.png')
  })

  it('passes size prop to FlotoUserAvatar', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John', size: 'large' },
    })
    const userAvatar = wrapper.findComponent({ name: 'FlotoUserAvatar' })
    expect(userAvatar.attributes('size')).toBe('large')
  })

  it('has default size of small', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John' },
    })
    const userAvatar = wrapper.findComponent({ name: 'FlotoUserAvatar' })
    expect(userAvatar.attributes('size')).toBe('small')
  })

  it('renders availability-status slot content', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John' },
      slots: {
        'availability-status': '<span class="status-dot">Online</span>',
      },
    })
    expect(wrapper.find('.status-dot').exists()).toBe(true)
  })

  it('renders default slot content in load-indicator', () => {
    const wrapper = shallowMount(FlotoAvatarName, {
      props: { name: 'John' },
      slots: {
        default: '<span class="load-info">5 tasks</span>',
      },
    })
    expect(wrapper.find('.load-info').exists()).toBe(true)
  })
})
