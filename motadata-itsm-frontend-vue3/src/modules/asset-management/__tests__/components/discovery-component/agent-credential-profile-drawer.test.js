import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/utils/copy-to-clipboard', () => ({ copyToClipboard: vi.fn() }))

import AgentCredentialProfileDrawer from '@/modules/asset-management/components/discovery-component/agent-credential-profile-drawer.vue'

describe('AgentCredentialProfileDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentCredentialProfileDrawer, {
      props: {
        formData: { name: 'Test Profile', description: 'Test', id: 1, basicAuth: 'Basic dGVzdA==' },
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('copyBaseAuthorization ref is false initially', () => {
    expect(wrapper.vm.copyBaseAuthorization).toBe(false)
  })

  it('copiedBaseAuthorization copies to clipboard and sets flag', () => {
    wrapper.vm.copiedBaseAuthorization()
    expect(wrapper.vm.copyBaseAuthorization).toBe(true)
  })

  it('renders without id (no auth key section)', () => {
    const w = shallowMount(AgentCredentialProfileDrawer, {
      props: { formData: { name: 'New Profile' } },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    expect(wrapper.props('formData').name).toBe('Test Profile')
  })
})
