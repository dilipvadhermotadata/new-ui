import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import BaseNoData from '../_base-no-data.vue'

describe('FlotoNoData', () => {
  const globalMocks = {
    $t: (key) => key,
  }

  function mountComponent(options = {}) {
    return shallowMount(BaseNoData, {
      global: {
        mocks: globalMocks,
        stubs: {
          MNoData: {
            name: 'MNoData',
            template: '<div class="stub-MNoData"><slot /></div>',
          },
        },
      },
      ...options,
    })
  }

  it('renders flotomate type by default', () => {
    const wrapper = mountComponent()
    // flotomate type renders MRow as root
    expect(wrapper.find('.stub-MRow').exists()).toBe(true)
  })

  it('does not render the non-flotomate div when type is flotomate', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.stub-MNoData').exists()).toBe(false)
  })

  it('renders non-flotomate type with MNoData', () => {
    const wrapper = mountComponent({
      props: { type: 'other' },
    })
    expect(wrapper.find('.stub-MNoData').exists()).toBe(true)
    expect(wrapper.find('.stub-MRow').exists()).toBe(false)
  })

  it('renders default message text for flotomate type', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('no_data_message')
  })

  it('renders custom message slot for flotomate type', () => {
    const wrapper = mountComponent({
      slots: { message: 'Custom no data message' },
    })
    expect(wrapper.text()).toContain('Custom no data message')
  })

  it('renders action slot for flotomate type', () => {
    const wrapper = mountComponent({
      slots: { action: '<button class="retry-btn">Retry</button>' },
    })
    expect(wrapper.find('.retry-btn').exists()).toBe(true)
  })

  it('renders h4 by default for flotomate type', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('h4').exists()).toBe(true)
    expect(wrapper.find('h5').exists()).toBe(false)
  })

  it('renders h5 when size attr is small for flotomate type', () => {
    const wrapper = mountComponent({
      attrs: { size: 'small' },
    })
    expect(wrapper.find('h5').exists()).toBe(true)
    expect(wrapper.find('h2').exists()).toBe(false)
  })

  it('passes slot content to MNoData for non-flotomate type', () => {
    const wrapper = mountComponent({
      props: { type: 'other' },
      slots: { default: 'No items found' },
    })
    expect(wrapper.find('.stub-MNoData').text()).toContain('No items found')
  })
})
