/**
 * Test type: Component
 * Covers: modules/asset-management/views/manage-baseline/manage-baseline-view.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const back = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ back }),
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/modules/asset-management/components/manage-baseline/manage-baseline-detail.vue', () => ({
  default: { name: 'ManageBaselineDetail', props: ['resourceId'], template: '<div />' },
}))

import ManageBaselineView from '@/modules/asset-management/views/manage-baseline/manage-baseline-view.vue'

describe('ManageBaselineView', () => {
  it('opens the detail for the route id as a page', () => {
    const detail = mount(ManageBaselineView).findComponent({ name: 'ManageBaselineDetail' })
    expect(detail.props('resourceId')).toBe('1')
    expect(detail.attributes('is-page')).toBeDefined()
  })

  it('goes back when the detail reports a delete', () => {
    const w = mount(ManageBaselineView)
    w.findComponent({ name: 'ManageBaselineDetail' }).vm.$emit('delete')
    expect(back).toHaveBeenCalled()
  })
})
