import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mount } from '@vue/test-utils'
import DeleteButton from '../../action-buttons/delete.vue'

const stubs = {
  MTooltip: { template: '<div><slot name="trigger" /></div>' },
  MIcon: true,
  FlotoAnchorLink: { template: '<a @click="$emit(\'click\')"><slot /></a>' },
  FlotoConfirmModal: { template: '<div></div>', props: ['open', 'processing'] },
  MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
}

describe('ControlDeleteBtn', () => {
  it('renders without errors', () => {
    const wrapper = mount(DeleteButton, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('has default prop values', () => {
    const wrapper = mount(DeleteButton, { global: { stubs } })
    expect(wrapper.props('okText')).toBe('')
    expect(wrapper.props('cancelText')).toBe('')
  })

  it('accepts okText and cancelText props', () => {
    const wrapper = mount(DeleteButton, {
      props: { okText: 'Confirm', cancelText: 'Dismiss' },
      global: { stubs },
    })
    expect(wrapper.props('okText')).toBe('Confirm')
    expect(wrapper.props('cancelText')).toBe('Dismiss')
  })

  it('emits show when triggerRemoveAction is called', async () => {
    vi.useFakeTimers()
    const wrapper = mount(DeleteButton, { global: { stubs } })
    await wrapper.vm.$.setupState.triggerRemoveAction()
    expect(wrapper.emitted('show')).toBeTruthy()
    vi.useRealTimers()
  })

  it('emits cancel when handleCancel is called', async () => {
    const wrapper = mount(DeleteButton, { global: { stubs } })
    await wrapper.vm.$.setupState.handleCancel()
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('emits click when handleConfirm is called', async () => {
    const wrapper = mount(DeleteButton, { global: { stubs } })
    await wrapper.vm.$.setupState.handleConfirm()
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('showConfirmModal defaults to false', () => {
    const wrapper = mount(DeleteButton, { global: { stubs } })
    expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
  })

  it('processing defaults to false', () => {
    const wrapper = mount(DeleteButton, { global: { stubs } })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
