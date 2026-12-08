/**
 * Test type: Component
 * Covers: modules/asset/components/quantity-allocation-tab.vue — available-quantity
 * chip and the shared quantity/allocation view toggle
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../components/quantity-container/quantity-list.vue', () => ({
  default: { name: 'QuantityList', template: '<div />' },
}))
vi.mock('../../components/allocation-container/allocation-list.vue', () => ({
  default: { name: 'AllocationList', template: '<div />' },
}))

import QuantityAllocationTab from '../../components/quantity-allocation-tab.vue'

const chipStyle = (resource) =>
  shallowMount(QuantityAllocationTab, { props: { resourceId: 1, resource } })
    .find('.qa-quantity-count')
    .attributes('style')

describe('QuantityAllocationTab available-quantity chip', () => {
  // One colour per stock level across the meta row, Overview and this chip.
  it.each([
    [{ availableQuantity: 98, totalQuantity: 700, minQuantity: 100 }, '--secondary-yellow'],
    [{ availableQuantity: 0 }, '--secondary-red'],
    [{ availableQuantity: 500 }, '--secondary-green'],
  ])('tints the count with the shared stock colour (%o)', (resource, token) => {
    expect(chipStyle(resource)).toContain(token)
  })

  it('stays neutral while availability is unknown', () => {
    expect(chipStyle({})).toBeUndefined()
  })
})

describe('QuantityAllocationTab view toggle', () => {
  const mountTab = () =>
    shallowMount(QuantityAllocationTab, { props: { resourceId: 1, resource: {} } })

  it('drives the two panes through the shared CustomTabs pill strip', () => {
    const toggle = mountTab().findComponent({ name: 'CustomTabs' })
    expect(toggle.exists()).toBe(true)
    expect(toggle.props('bare')).toBe(true)
    expect(toggle.props('modelValue')).toBe('quantity')
    expect(toggle.props('tabs').map((o) => o.key)).toEqual(['quantity', 'allocation'])
  })

  it('switches from the quantity list to the allocation list when the toggle changes', async () => {
    const wrapper = mountTab()
    expect(wrapper.findComponent({ name: 'QuantityList' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'AllocationList' }).exists()).toBe(false)
    await wrapper.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'allocation')
    expect(wrapper.findComponent({ name: 'QuantityList' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'AllocationList' }).exists()).toBe(true)
  })
})
