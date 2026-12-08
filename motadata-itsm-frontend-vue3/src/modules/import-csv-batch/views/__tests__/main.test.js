import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/csv-batch/asset' }),
}))

import Main from '../main.vue'

describe('import-csv-batch main.vue', () => {
  it('renders the FlotoModule shell with a RouterView', () => {
    const wrapper = mount(Main, {
      global: {
        stubs: {
          RouterView: { name: 'RouterView', template: '<div class="router-view-stub" />' },
        },
      },
    })
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
    expect(wrapper.find('.router-view-stub').exists()).toBe(true)
  })
})
