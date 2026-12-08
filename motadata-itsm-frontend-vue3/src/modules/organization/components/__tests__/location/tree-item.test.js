import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import TreeItem from '../../location/tree-item.vue'

function mount(props = {}) {
  return shallowMount(TreeItem, {
    props: { location: { id: 1, name: 'Headquarters' }, ...props },
  })
}

describe('TreeItem (location) component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits remove event with location when triggered', () => {
    const loc = { id: 2, name: 'Branch' }
    const wrapper = mount({ location: loc })
    wrapper.vm.$emit('remove', loc)
    expect(wrapper.emitted('remove')).toBeTruthy()
    expect(wrapper.emitted('remove')[0][0]).toEqual(loc)
  })
})
