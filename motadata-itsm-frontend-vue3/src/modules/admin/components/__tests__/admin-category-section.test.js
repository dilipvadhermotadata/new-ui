/**
 * Test type: Component
 * Covers: admin/components/admin-category-section.vue
 *   - `open` prop drives the collapse active-key (controlled by the parent)
 *   - a collapse change re-emits `toggle` for the parent accordion
 * (Behaviour added on branch improvement/TFS-42750: parent owns open state.)
 */
import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import AdminCategorySection from '../admin-category-section.vue'

const MCollapse = {
  name: 'MCollapse',
  props: ['activeKey'],
  emits: ['change'],
  template: '<div @click="$emit(\'change\')"><slot /></div>',
}

const category = { key: 'cat', heading: 'Category', items: [] }

const mountSection = (props = {}) =>
  shallowMount(AdminCategorySection, {
    props: { category, ...props },
    global: {
      stubs: {
        MCollapse,
        MCollapsePanel: { template: '<div><slot name="header" /><slot /></div>' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        AdminModuleCard: { template: '<div />' },
      },
    },
  })

describe('admin/components/admin-category-section.vue', () => {
  it('expands the panel when open=true', () => {
    const wrapper = mountSection({ open: true })
    expect(wrapper.findComponent(MCollapse).props('activeKey')).toEqual(['panel'])
  })

  it('collapses the panel when open=false', () => {
    const wrapper = mountSection({ open: false })
    expect(wrapper.findComponent(MCollapse).props('activeKey')).toEqual([])
  })

  it('re-emits toggle when the collapse changes', async () => {
    const wrapper = mountSection({ open: false })
    await wrapper.findComponent(MCollapse).trigger('click')
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })
})
