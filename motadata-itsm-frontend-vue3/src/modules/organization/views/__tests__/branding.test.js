import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const mockRoute = { query: {} }
vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
}))
vi.mock('../branding-details.vue', () => ({
  default: { template: '<div />', name: 'BrandingDetails' },
}))
vi.mock('../theme/theme-details.vue', () => ({
  default: { template: '<div />', name: 'ThemeDetails' },
}))

import BrandingView from '../branding.vue'

function mount() {
  return shallowMount(BrandingView)
}

describe('Branding view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('defaults to details tab', () => {
    expect(mount().vm.currentTabKey).toBe('details')
  })

  it('reads _setup query param and sets currentTabKey on mount', async () => {
    const setup = encodeURIComponent(btoa(JSON.stringify({ defaultData: { currentTab: 'theme' } })))
    mockRoute.query = { _setup: setup }
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.currentTabKey).toBe('theme')
    mockRoute.query = {}
  })

  it('ignores invalid _setup query param gracefully', async () => {
    mockRoute.query = { _setup: 'not-valid-base64' }
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.currentTabKey).toBe('details')
    mockRoute.query = {}
  })
})
