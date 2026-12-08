import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '7' }, query: {}, meta: {}, name: 'movement-view' }),
}))
const fetchForm = vi.fn()
vi.mock('@/state/form/helpers', () => ({ useFormMethods: () => ({ fetchForm }) }))
vi.mock('@/constants', () => ({ default: { ASSET_MOVEMENT: 'asset_movement' } }))
vi.mock('@/modules/asset-management/components/asset-movement-detail.vue', () => ({
  default: {
    name: 'AssetMovementDetail',
    props: { moduleName: String, resourceId: [String, Number], isPage: Boolean },
    template: '<div />',
  },
}))

import AssetMovementView from '../../../views/asset-movement/asset-movement-view.vue'

describe('AssetMovementView', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the movement from the route as a full page', () => {
    const detail = mount(AssetMovementView, {
      global: { stubs: { FlotoFixedView: { template: '<div><slot /></div>' } } },
    }).findComponent({ name: 'AssetMovementDetail' })
    expect(detail.props()).toMatchObject({
      moduleName: 'asset_movement',
      resourceId: '7',
      isPage: true,
    })
  })

  // Top-level route: the form would otherwise not be loaded on a direct reload.
  it('fetches the movement form for custom fields', () => {
    mount(AssetMovementView, {
      global: { stubs: { FlotoFixedView: { template: '<div><slot /></div>' } } },
    })
    expect(fetchForm).toHaveBeenCalledWith('asset_movement')
  })
})
