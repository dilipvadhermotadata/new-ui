/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/action-menu-items/delete.vue
 * @description Tests rendering, default prop values, delete confirmation modal flow, and delete API call dispatching for the DeleteAction component.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

import DeleteAction from '../delete.vue'

describe('DeleteAction Component', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(DeleteAction)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays delete text', () => {
    const wrapper = shallowMount(DeleteAction)
    expect(wrapper.text()).toContain('delete')
  })

  it('defaults itemType to server_list', () => {
    const wrapper = shallowMount(DeleteAction)
    expect(wrapper.props('itemType')).toBe('server_list')
  })

  it('emits trigger when triggerAction is called', () => {
    const wrapper = shallowMount(DeleteAction)
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('shows modal after 400ms delay', () => {
    const wrapper = shallowMount(DeleteAction)
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('calls handleDeleteItems on confirm', async () => {
    const handleDeleteItems = vi.fn().mockResolvedValue({})
    const wrapper = shallowMount(DeleteAction, {
      props: { handleDeleteItems },
    })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(handleDeleteItems).toHaveBeenCalled()
  })

  it('emits done on confirm', () => {
    const wrapper = shallowMount(DeleteAction)
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })
})
