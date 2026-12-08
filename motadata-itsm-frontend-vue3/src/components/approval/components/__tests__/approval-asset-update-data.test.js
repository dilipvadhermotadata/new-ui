import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/id', () => ({ generateId: () => 'test-id' }))
vi.mock('../../approval-api', () => ({
  getMakercheckerUpdateDataApi: vi.fn().mockResolvedValue({
    entityModel: 'asset',
    makerCheckerUpdateData: [
      { key: 'name', oldValue: 'old', newValue: 'new', currentValue: '---' },
    ],
  }),
}))

import ApprovalAssetUpdateData from '../approval-asset-update-data.vue'

describe('ApprovalAssetUpdateData', () => {
  it('renders without errors', () => {
    const wrapper = mount(ApprovalAssetUpdateData, {
      props: { stageId: 1 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('requires stageId prop', () => {
    const wrapper = mount(ApprovalAssetUpdateData, {
      props: { stageId: 42 },
    })
    expect(wrapper.props('stageId')).toBe(42)
  })
})
