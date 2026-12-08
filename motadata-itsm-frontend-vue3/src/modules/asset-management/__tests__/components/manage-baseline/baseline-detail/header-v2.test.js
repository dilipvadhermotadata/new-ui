/**
 * Test type: Component
 * Covers: modules/asset-management/components/manage-baseline/baseline-detail/header-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const getModuleRoute = vi.fn((module, name, opts) => ({ name, params: opts.params }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))
vi.mock('@/components/detail-card/detail-header-v2.vue', () => ({
  default: {
    name: 'DetailHeaderV2',
    props: ['resource', 'moduleName', 'routeName', 'routeAction', 'pillText', 'titleText'],
    template: '<div><slot name="before-title" /><slot name="actions" /></div>',
  },
}))

import HeaderV2 from '@/modules/asset-management/components/manage-baseline/baseline-detail/header-v2.vue'

const FlotoLinkStub = { name: 'FlotoLink', props: ['to'], template: '<a class="edit-link" />' }

function mountHeader(resource = {}, slots = {}) {
  return mount(HeaderV2, {
    slots,
    props: {
      resource: { id: 3, name: 'BSL-3', displayName: 'Laptops', status: 'draft', ...resource },
      moduleName: 'baseline',
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        FlotoLink: FlotoLinkStub,
      },
    },
  })
}

describe('BaselineDetailHeaderV2', () => {
  it('shows the baseline name as the pill and its display name as the title', () => {
    const shared = mountHeader().findComponent({ name: 'DetailHeaderV2' })
    expect(shared.props()).toMatchObject({
      pillText: 'BSL-3',
      titleText: 'Laptops',
      moduleName: 'baseline',
    })
  })

  it('points the copy link at the baseline-view route', () => {
    const shared = mountHeader().findComponent({ name: 'DetailHeaderV2' })
    expect(shared.props('routeName')).toBe('asset-management')
    expect(shared.props('routeAction')).toBe('baseline-view')
  })

  it('links edit to the baseline edit route while not published', () => {
    const link = mountHeader().findComponent(FlotoLinkStub)
    expect(link.props('to')).toEqual({ name: 'baseline-edit', params: { id: 3 } })
    expect(getModuleRoute).toHaveBeenCalledWith('asset-management', 'baseline-edit', {
      params: { id: 3 },
    })
  })

  it('hides edit on a published baseline', () => {
    expect(mountHeader({ status: 'published' }).find('.edit-link').exists()).toBe(false)
  })

  it('renders the host before-title and actions slots', () => {
    const w = mountHeader(
      {},
      { 'before-title': '<span class="back" />', actions: '<span class="publish" />' }
    )
    expect(w.find('.back').exists()).toBe(true)
    expect(w.find('.publish').exists()).toBe(true)
  })
})
