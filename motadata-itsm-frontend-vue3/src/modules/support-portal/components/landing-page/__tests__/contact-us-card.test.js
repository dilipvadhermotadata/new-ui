import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const brandingRef = ref({
  contactNumber: '+1-800-555-0000',
  email: 'support@example.com',
})

vi.mock('@state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: brandingRef,
  }),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ContactUsCard from '../contact-us-card.vue'

const stubs = {
  MDivider: true,
  MIcon: true,
}

function mountComponent() {
  return shallowMount(ContactUsCard, { global: { stubs } })
}

describe('ContactUsCard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('component name is ContactUsCard', () => {
    expect(mountComponent().vm.$options.name).toBe('ContactUsCard')
  })

  it('renders the contact number when branding.contactNumber is set', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('+1-800-555-0000')
  })

  it('renders the email when branding.email is set', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('support@example.com')
  })

  it('renders tel link with contactNumber', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('tel:+1-800-555-0000')
  })

  it('renders mailto link with email', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('mailto:support@example.com')
  })

  it('has branding value from composable with contactNumber', () => {
    const wrapper = mountComponent()
    // branding is a ref, access via .value in setupState
    const brandingValue = wrapper.vm.$.setupState.branding
    expect(brandingValue.contactNumber).toBe('+1-800-555-0000')
  })

  it('has branding value from composable with email', () => {
    const wrapper = mountComponent()
    const brandingValue = wrapper.vm.$.setupState.branding
    expect(brandingValue.email).toBe('support@example.com')
  })
})
