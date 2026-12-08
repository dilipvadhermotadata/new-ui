import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// Use async factory so we get a real Vue Ref. The source destructures
// `enabledGdprCompliance` and uses it directly in v-if — that only auto-unwraps
// when it's a real ref, not a plain { value } object.
const { gdprRef } = vi.hoisted(() => ({ gdprRef: null }))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  const r = ref(false)
  // expose for test mutation
  globalThis.__gdprRef__ = r
  return {
    usePreferenceComputed: () => ({ enabledGdprCompliance: r }),
  }
})

vi.mock('@modules/organization/components/tenant-preferences-form.vue', () => ({
  default: { name: 'TenatPrefrencesForm', template: '<div class="stub-TenantForm" />', props: ['type', 'availableFields'] },
}))
vi.mock('../../components/privacy-setting/user-consent-form.vue', () => ({
  default: { name: 'UserConsentForm', template: '<div class="stub-UserConsent" />' },
}))
vi.mock('../../components/privacy-setting/pii-field-list.vue', () => ({
  default: { name: 'PiiFieldList', template: '<div class="stub-Pii" />' },
}))

import PrivacySetting from '../privacy-setting.vue'

const tabStubs = {
  AdminPage: { template: '<div><slot /></div>' },
  FlotoFixedView: { template: '<div><slot /></div>' },
  MTab: { template: '<div><slot /></div>', props: ['activeKey'] },
  MTabPane: { template: '<div><slot /></div>', props: ['tab'] },
}

describe('PrivacySetting view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    globalThis.__gdprRef__.value = false
  })

  it('renders without errors', () => {
    expect(shallowMount(PrivacySetting).exists()).toBe(true)
  })

  it('has default currentTab of privacy_regulations', () => {
    const wrapper = shallowMount(PrivacySetting)
    expect(wrapper.vm.currentTab).toBe('privacy_regulations')
  })

  it('renders TenatPrefrencesForm with type=privacy_regulations and gdprCompliance field', () => {
    const wrapper = mount(PrivacySetting, { global: { stubs: tabStubs } })
    const form = wrapper.findComponent({ name: 'TenatPrefrencesForm' })
    expect(form.exists()).toBe(true)
    expect(form.props('type')).toBe('privacy_regulations')
    expect(form.props('availableFields')).toEqual(['gdprCompliance'])
  })

  it('renders UserConsentForm only when currentTab=user_consent', async () => {
    const wrapper = mount(PrivacySetting, { global: { stubs: tabStubs } })
    expect(wrapper.findComponent({ name: 'UserConsentForm' }).exists()).toBe(false)
    wrapper.vm.$.setupState.currentTab = 'user_consent'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'UserConsentForm' }).exists()).toBe(true)
  })

  it('does NOT render PiiFieldList when GDPR compliance is disabled', () => {
    globalThis.__gdprRef__.value = false
    const wrapper = mount(PrivacySetting, { global: { stubs: tabStubs } })
    expect(wrapper.findComponent({ name: 'PiiFieldList' }).exists()).toBe(false)
  })

  it('renders PiiFieldList when GDPR compliance is enabled', () => {
    globalThis.__gdprRef__.value = true
    const wrapper = mount(PrivacySetting, { global: { stubs: tabStubs } })
    expect(wrapper.findComponent({ name: 'PiiFieldList' }).exists()).toBe(true)
  })

  it('currentTab is reactive', async () => {
    const wrapper = mount(PrivacySetting, { global: { stubs: tabStubs } })
    wrapper.vm.$.setupState.currentTab = 'pii_fields'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('pii_fields')
  })
})
