/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-configuration/detail/header-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/detail-card/detail-header-v2.vue', () => ({
  default: {
    name: 'DetailHeaderV2',
    props: ['resource', 'moduleName', 'routeName', 'routeAction', 'pillText', 'titleText'],
    template: '<div><slot name="before-title" /><slot name="actions" /></div>',
  },
}))

import HeaderV2 from '@/modules/asset-management/components/asset-configuration/detail/header-v2.vue'

function mountHeader(slots = {}) {
  return mount(HeaderV2, {
    slots,
    props: {
      resource: { id: 5, name: 'AC-5', displayName: 'Block USB' },
      moduleName: 'asset_configuration',
    },
  })
}

describe('AssetConfigurationDetailHeaderV2', () => {
  it('shows the legacy pill and title, and links back to this route for copy-link', () => {
    expect(mountHeader().findComponent({ name: 'DetailHeaderV2' }).props()).toMatchObject({
      pillText: 'AC-5',
      titleText: 'Block USB',
      routeName: 'asset-management',
      routeAction: 'asset-configuration-view',
      moduleName: 'asset_configuration',
    })
  })

  it('forwards before-title and actions', () => {
    const w = mountHeader({ 'before-title': '<a class="back" />', actions: '<b class="menu" />' })
    expect(w.find('.back').exists()).toBe(true)
    expect(w.find('.menu').exists()).toBe(true)
  })

  // Legacy changed status only through the action menu.
  it('adds no status picker or edit link of its own', () => {
    const w = mountHeader()
    expect(w.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
  })
})
