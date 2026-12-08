/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/action-menu-items/upgrade.vue
 * @description Tests rendering, trigger event emission, and upgrade action confirmation modal behavior for the Upgrade component.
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

import Upgrade from '../upgrade.vue'

describe('Upgrade Component', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(Upgrade)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays upgrade text', () => {
    const wrapper = shallowMount(Upgrade)
    expect(wrapper.text()).toContain('upgrade')
  })

  it('emits trigger when triggerAction is called', () => {
    const wrapper = shallowMount(Upgrade)
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('shows modal after 400ms delay', () => {
    const wrapper = shallowMount(Upgrade)
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('calls handleUpgradeItems on confirm', async () => {
    const handleUpgradeItems = vi.fn().mockResolvedValue({})
    const wrapper = shallowMount(Upgrade, {
      props: { handleUpgradeItems },
    })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(handleUpgradeItems).toHaveBeenCalled()
  })

  it('emits done on confirm', () => {
    const wrapper = shallowMount(Upgrade)
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })
})
