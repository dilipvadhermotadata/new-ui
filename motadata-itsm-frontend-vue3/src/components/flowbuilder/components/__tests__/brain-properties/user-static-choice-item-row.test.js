import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'row-guid'),
}))

import UserStaticChoiceItemRow from '../../brain-properties/user-static-choice-item-row.vue'

describe('UserStaticChoiceItemRow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(UserStaticChoiceItemRow, {
      props: { item: { guid: 'g1', objKey: 'k1', objValue: 'v1' }, remove: vi.fn() },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls remove when delete link is clicked', async () => {
    const removeFn = vi.fn()
    const wrapper = shallowMount(UserStaticChoiceItemRow, {
      props: { item: { guid: 'g1', objKey: 'k1', objValue: 'v1' }, remove: removeFn },
    })
    await wrapper.find('[aria-label="delete"]').trigger('click')
    expect(removeFn).toHaveBeenCalled()
  })
})
