/**
 * Test type: Component
 * Covers: modules/os-deployment/components/detail/header-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/detail-card/detail-header-v2.vue', () => ({
  default: {
    name: 'DetailHeaderV2',
    props: ['resource', 'moduleName', 'routeName', 'routeAction', 'pillText', 'titleText'],
    template:
      '<div><span class="before"><slot name="before-title" /></span><span class="prefix"><slot name="pill-prefix" /></span><span class="actions"><slot name="actions" /></span></div>',
  },
}))

import HeaderV2 from '@/modules/os-deployment/components/detail/header-v2.vue'

function mountHeader(slots = {}) {
  return mount(HeaderV2, {
    props: {
      resource: { id: 7, name: 'ODT-7', displayName: 'Win 11 rollout' },
      moduleName: 'os_deployment',
    },
    slots,
    global: { stubs: { MIcon: { name: 'MIcon', props: ['name'], template: '<i />' } } },
  })
}

describe('OsDeploymentDetailHeaderV2', () => {
  it('shows the deployment id as the pill and its display name as the title', () => {
    const header = mountHeader().findComponent({ name: 'DetailHeaderV2' })
    expect(header.props('pillText')).toBe('ODT-7')
    expect(header.props('titleText')).toBe('Win 11 rollout')
  })

  it('resolves the copy link to the deployment detail route', () => {
    const header = mountHeader().findComponent({ name: 'DetailHeaderV2' })
    expect(header.props('routeName')).toBe('os-deployment')
    expect(header.props('routeAction')).toBe('deployment-detail')
    expect(header.props('moduleName')).toBe('os_deployment')
  })

  it('keeps the legacy monitor glyph inside the pill', () => {
    const w = mountHeader()
    expect(w.find('.prefix').findComponent({ name: 'MIcon' }).props('name')).toBe('monitor-cog')
  })

  it('forwards the back button and the action slots', () => {
    const w = mountHeader({
      'before-title': '<a class="back" />',
      actions: '<button class="act" />',
    })
    expect(w.find('.before .back').exists()).toBe(true)
    expect(w.find('.actions .act').exists()).toBe(true)
  })
})
