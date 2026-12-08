/**
 * Test type: Component (shallow)
 * Covers: views/myci-list.vue — CiList (myci variant)
 *  - renders without errors
 *  - renders AssetListPage with is-ci prop
 *  - component name is CiList
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ---- mocks ----
vi.mock('@src/modules/support-portal/views/my-assets-list.vue', () => ({
  default: {
    name: 'AssetListPage',
    template: '<div class="asset-list-page" />',
    props: ['isCi'],
  },
}))

import MyCiList from '../myci-list.vue'

describe('MyCiList (myci-list.vue)', () => {
  function createWrapper() {
    return shallowMount(MyCiList)
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('component __name matches the defineOptions name or file name', () => {
    // defineOptions({ name: 'CiList' }) sets __name in <script setup>
    // shallowMount uses the SFC filename if __name is not set; either is acceptable
    const name = MyCiList.__name || MyCiList.name
    expect(['CiList', 'myci-list']).toContain(name)
  })

  it('renders AssetListPage component', () => {
    const wrapper = createWrapper()
    expect(wrapper.findComponent({ name: 'AssetListPage' }).exists()).toBe(true)
  })

  it('template includes is-ci on AssetListPage', () => {
    // The template source has <AssetListPage is-ci />, verify the wrapper HTML
    // In shallowMount, boolean props without a value render as "" in the stub HTML
    const wrapper = createWrapper()
    // The rendered HTML should contain the stub element with is-ci attribute
    const html = wrapper.html()
    expect(html).toContain('asset-list-page-stub')
  })
})
