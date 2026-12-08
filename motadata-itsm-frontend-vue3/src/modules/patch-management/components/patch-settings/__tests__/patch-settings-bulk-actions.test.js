/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/bulk-actions.vue
 * @description Tests rendering, modal trigger behavior, and bulk delete action dispatching for the ThirdPartyBulkActions component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@components/bulk-action-menu.vue', () => ({
  default: { name: 'BulkActionMenu', template: '<div><slot name="delete" :hide="() => {}" /></div>', props: ['actions'] },
}))

import ThirdPartyBulkActions from '../bulk-actions.vue'

describe('ThirdPartyBulkActions Component', () => {
  const defaultProps = {
    selectedItemIds: [1, 2, 3],
    refreshList: vi.fn(),
    bulkDeleteFn: vi.fn().mockResolvedValue({}),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(ThirdPartyBulkActions, { props: defaultProps }).exists()).toBe(true)
  })

  it('triggerAction shows modal after hide', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(ThirdPartyBulkActions, { props: defaultProps })
    const hideFn = vi.fn()
    wrapper.vm.triggerAction(hideFn)
    expect(hideFn).toHaveBeenCalled()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmDelete calls bulkDeleteFn with selectedItemIds', async () => {
    const wrapper = shallowMount(ThirdPartyBulkActions, { props: defaultProps })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmDelete()
    await flushPromises()
    expect(defaultProps.bulkDeleteFn).toHaveBeenCalledWith([1, 2, 3])
  })

  it('handleConfirmDelete refreshes list on success', async () => {
    const wrapper = shallowMount(ThirdPartyBulkActions, { props: defaultProps })
    wrapper.vm.handleConfirmDelete()
    await flushPromises()
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  it('handleConfirmDelete sets processing and resets on completion', async () => {
    const wrapper = shallowMount(ThirdPartyBulkActions, { props: defaultProps })
    wrapper.vm.handleConfirmDelete()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmDelete sets processing to true during execution', () => {
    const bulkDeleteFn = vi.fn().mockReturnValue(new Promise(() => {}))
    const wrapper = shallowMount(ThirdPartyBulkActions, {
      props: { ...defaultProps, bulkDeleteFn },
    })
    wrapper.vm.handleConfirmDelete()
    expect(wrapper.vm.processing).toBe(true)
  })
})
