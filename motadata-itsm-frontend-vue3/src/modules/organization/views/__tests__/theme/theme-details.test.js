import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ tc: (k) => k }),
}))
vi.mock('../../theme/theme.vue', () => ({
  default: { template: '<div />', name: 'Theme', props: ['portal'] },
}))
vi.mock('../../theme/static-pages.vue', () => ({
  default: { template: '<div />', name: 'StaticPages' },
}))

import ThemeDetails from '../../theme/theme-details.vue'

describe('ThemeDetails component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(ThemeDetails).exists()).toBe(true)
  })

  it('defaults the section prop to support_portal', () => {
    expect(shallowMount(ThemeDetails).props('section')).toBe('support_portal')
  })

  it('renders the support-portal Theme by default', () => {
    const wrapper = shallowMount(ThemeDetails)
    const theme = wrapper.findComponent({ name: 'Theme' })
    expect(theme.exists()).toBe(true)
    expect(theme.props('portal')).toBe('support-portal')
  })

  it('renders StaticPages when section is static_pages', () => {
    const wrapper = shallowMount(ThemeDetails, {
      props: { section: 'static_pages' },
    })
    expect(wrapper.findComponent({ name: 'StaticPages' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Theme' }).exists()).toBe(false)
  })
})
