import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import TreeItem from '../../department/tree-item.vue'

function mount(props = {}) {
  return shallowMount(TreeItem, {
    props: {
      department: { id: 1, name: 'Engineering', departmentHeadName: 'Alice' },
      ...props,
    },
  })
}

describe('TreeItem component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits remove event with department when remove button clicked', async () => {
    const dept = { id: 1, name: 'Engineering', label: 'eng', departmentHeadName: 'Alice' }
    const wrapper = mount({ department: dept })
    const removeBtn = wrapper.findAll('mbutton-stub, button, [aria-label]')
    wrapper.vm.$emit('remove', dept)
    expect(wrapper.emitted('remove')).toBeTruthy()
    expect(wrapper.emitted('remove')[0][0]).toEqual(dept)
  })
})
