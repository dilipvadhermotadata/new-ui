import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import MessageConfirmModal from '../message-confirm-modal.vue'

const mountComp = (props = {}) =>
  mount(MessageConfirmModal, {
    props: { open: false, ...props },
    global: {
      mocks: { $t: (k) => k },
    },
  })

describe('MessageConfirmModal', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('open prop defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('open')).toBe(false)
  })

  it('does not render content when open is false', () => {
    const wrapper = mountComp({ open: false })
    expect(wrapper.find('.message-comfirm-modal').exists()).toBe(false)
  })

  it('renders content when open is true', () => {
    const wrapper = mountComp({ open: true })
    expect(wrapper.find('.message-comfirm-modal').exists()).toBe(true)
  })

  it('emits hide when cancel button is clicked', async () => {
    const wrapper = mountComp({ open: true })
    await wrapper.find('#no-btn').trigger('click')
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('emits confirm and hide when confirm button is clicked', async () => {
    const wrapper = mountComp({ open: true })
    await wrapper.find('#yes-btn').trigger('click')
    expect(wrapper.emitted('confirm')).toBeTruthy()
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('renders icon slot', () => {
    const wrapper = mount(MessageConfirmModal, {
      props: { open: true },
      slots: { icon: '<span class="custom-icon">!</span>' },
      global: { mocks: { $t: (k) => k } },
    })
    expect(wrapper.find('.custom-icon').exists()).toBe(true)
  })

  it('renders message slot', () => {
    const wrapper = mount(MessageConfirmModal, {
      props: { open: true },
      slots: { message: '<span class="msg-text">Are you sure?</span>' },
      global: { mocks: { $t: (k) => k } },
    })
    expect(wrapper.find('.msg-text').exists()).toBe(true)
  })
})
