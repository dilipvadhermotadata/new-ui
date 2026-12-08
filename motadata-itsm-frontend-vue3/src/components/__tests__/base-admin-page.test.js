import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ matched: [], params: {}, path: '/' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: vi.fn((k) => k) }),
}))

vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({ REQUEST: 'request' }),
}))

vi.mock('./admin-header.vue', () => ({
  default: {
    name: 'AdminHeader',
    template: '<div><slot /><slot name="breadcrumb" /></div>',
    props: ['breadcrumb', 'hideBreadcrumb'],
  },
}))

vi.mock('path-to-regexp', () => ({
  match: vi.fn(() => vi.fn(() => false)),
}))

import AdminPage from '../_base-admin-page.vue'

describe('AdminPage (_base-admin-page)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(AdminPage, {
      props,
      slots: {
        default: '<div class="admin-slot">Page Content</div>',
      },
      global: { renderStubDefaultSlot: true },
      ...opts,
    })

  // admin-ui.less gates the Safari layout rules (Bug 47505) on this marker
  it('marks its root so admin-section layout rules can target list pages', () => {
    const wrapper = mount(AdminPage, {
      global: { stubs: { FlotoFixedView: { template: '<div><slot /></div>' } } },
    })
    expect(wrapper.classes()).toContain('floto-admin-page')
    expect(wrapper.classes()).not.toContain('floto-admin-page--fixed')
  })

  it('marks remove-scroll pages as fixed-height so the Safari chain break applies only there', () => {
    const wrapper = mount(AdminPage, {
      props: { removeScroll: true },
      global: { stubs: { FlotoFixedView: { template: '<div><slot /></div>' } } },
    })
    expect(wrapper.classes()).toContain('floto-admin-page--fixed')
  })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoFixedView', () => {
    const wrapper = factory()
    const fixedView = wrapper.findComponent({ name: 'FlotoFixedView' })
    expect(fixedView.exists()).toBe(true)
  })

  // AdminHeader is commented out in the component during migration; it is not rendered.
  it('does not render AdminHeader while it is commented out', () => {
    const wrapper = factory()
    const header = wrapper.findComponent({ name: 'AdminHeader' })
    expect(header.exists()).toBe(false)
  })

  it('renders FlotoScrollView when removeScroll is false', () => {
    const wrapper = factory({ removeScroll: false })
    const scrollView = wrapper.findComponent({ name: 'FlotoScrollView' })
    expect(scrollView.exists()).toBe(true)
  })

  it('does not render FlotoScrollView when removeScroll is true', () => {
    const wrapper = factory({ removeScroll: true })
    const scrollView = wrapper.findComponent({ name: 'FlotoScrollView' })
    expect(scrollView.exists()).toBe(false)
  })

  // MDivider is commented out in the component during migration; showDivider is inert.
  it('does not render MDivider while it is commented out', () => {
    const wrapper = factory({ showDivider: true })
    const divider = wrapper.findComponent({ name: 'MDivider' })
    expect(divider.exists()).toBe(false)
  })

  // FlotoBackButton lives inside the commented-out AdminHeader; backLink is inert.
  it('does not render FlotoBackButton while AdminHeader is commented out', () => {
    const wrapper = factory({ backLink: '/admin' })
    const backBtn = wrapper.findComponent({ name: 'FlotoBackButton' })
    expect(backBtn.exists()).toBe(false)
  })

  it('renders slot content', () => {
    const wrapper = factory()
    expect(wrapper.find('.admin-slot').exists()).toBe(true)
  })
})
