import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import SidebarV2 from '@/modules/ticket/components/detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return shallowMount(SidebarV2, {
    props: {
      resource: { id: 1 },
      resourceId: 1,
      moduleName: 'request',
      ...props,
    },
  })
}

const panelIds = (wrapper) => wrapper.vm.$.setupState.panels.map((p) => p.id)

describe('SidebarV2 — portal (requester) mode', () => {
  it('shows all four panels for the technician detail', () => {
    expect(panelIds(mountSidebar({ isPortal: false }))).toEqual([
      'properties',
      'activity',
      'ai',
      'notifications',
    ])
  })

  it('shows only the read-only Properties panel for the requester portal', () => {
    expect(panelIds(mountSidebar({ isPortal: true }))).toEqual(['properties'])
  })
})
