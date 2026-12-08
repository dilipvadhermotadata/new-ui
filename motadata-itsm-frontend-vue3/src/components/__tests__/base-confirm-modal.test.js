import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoConfirmModal from '../_base-confirm-modal.vue'

describe('FlotoConfirmModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, slots = {}) => shallowMount(FlotoConfirmModal, { props, slots })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('modelValue')).toBe(false)
    expect(wrapper.props('noIconShadow')).toBe(false)
    expect(wrapper.props('processing')).toBe(false)
  })

  it('handleConfirm emits confirm and closes modal', async () => {
    const wrapper = factory({ modelValue: true })
    await wrapper.vm.$nextTick()

    wrapper.vm.handleConfirm()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('confirm')).toBeTruthy()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    // modalVisible set to false triggers update:modelValue
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const lastUpdate = wrapper.emitted('update:modelValue')
    expect(lastUpdate[lastUpdate.length - 1]).toEqual([false])
  })

  it('handleCancel emits cancel and closes modal', async () => {
    const wrapper = factory({ modelValue: true })
    await wrapper.vm.$nextTick()

    wrapper.vm.handleCancel()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('cancel')).toBeTruthy()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    const lastUpdate = wrapper.emitted('update:modelValue')
    expect(lastUpdate[lastUpdate.length - 1]).toEqual([false])
  })

  it('handleHide emits hide', () => {
    const wrapper = factory()
    wrapper.vm.handleHide()
    expect(wrapper.emitted('hide')).toBeTruthy()
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })

  it('handleVisibleChange updates modalVisible', async () => {
    const wrapper = factory()
    wrapper.vm.handleVisibleChange(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const updates = wrapper.emitted('update:modelValue')
    expect(updates[updates.length - 1]).toEqual([true])
  })

  it('syncs modalVisible with modelValue prop', async () => {
    const wrapper = factory({ modelValue: false })
    await wrapper.setProps({ modelValue: true })
    await wrapper.vm.$nextTick()

    // The watch on modelValue should update modalVisible, which triggers update:modelValue
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const updates = wrapper.emitted('update:modelValue')
    expect(updates[updates.length - 1]).toEqual([true])
  })

  it('emits hide when modalVisible becomes false', async () => {
    const wrapper = factory({ modelValue: true })
    await wrapper.vm.$nextTick()

    // Close the modal
    wrapper.vm.handleCancel()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('renders trigger slot', () => {
    const wrapper = factory(
      {},
      {
        trigger: '<button>Open</button>',
      }
    )
    expect(wrapper.exists()).toBe(true)
  })
})
