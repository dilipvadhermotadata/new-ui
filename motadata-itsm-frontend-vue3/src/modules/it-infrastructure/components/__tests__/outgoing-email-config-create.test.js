import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: { id: '1' } }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: vi.fn().mockResolvedValue({
    oauthEmailClientUrl: 'https://oauth.example.com',
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    tenantPrefrences: { value: { baseUrl: { value: 'https://app.example.com' } } },
  })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'email-server-config' })),
  })),
}))

vi.mock('@data/it-infrastructure', () => ({
  defaultOutgoingEmailConfig: {
    name: '',
    email: '',
    protocol: 'smtp',
    emailProvider: 'other',
    emailAuthType: 'basic_auth',
    enabled: true,
  },
}))

vi.mock('../../it-infrastructure-api', () => ({
  createOutgoingEmailConfigApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('../outgoing-email-config-form.vue', () => ({
  default: {
    name: 'OutgoingEmailConfigForm',
    template: '<div />',
    props: ['oauthUrl', 'oauthEmailClientUrl', 'defaultValue', 'processing', 'backRoute'],
    emits: ['save', 'processing'],
  },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { getTenantPrefrencesApi } from '@modules/organization/tenant-prefrences-api'
import { createOutgoingEmailConfigApi } from '../../it-infrastructure-api'
import OutgoingEmailConfigCreate from '../outgoing-email-config-create.vue'

describe('OutgoingEmailConfigCreate', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(OutgoingEmailConfigCreate)
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getTenantPrefrencesApi on mount', async () => {
    shallowMount(OutgoingEmailConfigCreate)
    await vi.waitFor(() => {
      expect(getTenantPrefrencesApi).toHaveBeenCalled()
    })
  })

  it('computes backRoute using getModuleRoute', () => {
    const wrapper = shallowMount(OutgoingEmailConfigCreate)
    expect(wrapper.vm.backRoute).toEqual({ name: 'email-server-config' })
  })

  it('computes getOauthUrl from tenantPrefrences baseUrl', () => {
    const wrapper = shallowMount(OutgoingEmailConfigCreate)
    expect(wrapper.vm.getOauthUrl).toBe('https://app.example.com/oauth/callback')
  })

  it('handleCreate calls createOutgoingEmailConfigApi with enabled:true', async () => {
    const wrapper = shallowMount(OutgoingEmailConfigCreate)
    await wrapper.vm.handleCreate({ name: 'test-smtp', emailProvider: 'other' })
    expect(createOutgoingEmailConfigApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, name: 'test-smtp' })
    )
  })

  describe('handleSubmit branches', () => {
    it('non-other provider goes straight to handleCreate', async () => {
      const wrapper = shallowMount(OutgoingEmailConfigCreate)
      await wrapper.vm.handleSubmit({ name: 'g', emailProvider: 'gmail' })
      expect(createOutgoingEmailConfigApi).toHaveBeenCalledWith(
        expect.objectContaining({ emailProvider: 'gmail' })
      )
    })

    it('basic_auth provider=other goes to handleCreate', async () => {
      const wrapper = shallowMount(OutgoingEmailConfigCreate)
      await wrapper.vm.handleSubmit({ name: 'o', emailProvider: 'other', emailAuthType: 'basic_auth' })
      expect(createOutgoingEmailConfigApi).toHaveBeenCalled()
    })

    it('oauth provider=other opens window and waits for code', async () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      const removeItemSpy = vi.spyOn(localStorage, 'removeItem')
      const setItemSpy = vi.spyOn(localStorage, 'setItem')
      // Pre-seed code so getCode() resolves on first poll
      localStorage.setItem('app:oauth.code', 'returned-code')

      const wrapper = shallowMount(OutgoingEmailConfigCreate)
      wrapper.vm.handleSubmit({
        emailProvider: 'other',
        emailAuthType: 'oauth',
        scope: 'scope a',
        authUrl: 'https://auth.example.com',
        clientId: 'cid',
      })
      await vi.waitFor(() => expect(openSpy).toHaveBeenCalled())
      openSpy.mockRestore()
      removeItemSpy.mockRestore()
      setItemSpy.mockRestore()
    })
  })

  it('handleCreate sets enabled:true and calls API', async () => {
    const wrapper = shallowMount(OutgoingEmailConfigCreate)
    await wrapper.vm.handleCreate({ name: 'x', emailProvider: 'other' })
    expect(createOutgoingEmailConfigApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'x', enabled: true })
    )
  })

  it('handleCreate clears processing on rejection', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      createOutgoingEmailConfigApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = shallowMount(OutgoingEmailConfigCreate)
      await wrapper.vm.handleCreate({ name: 'x', emailProvider: 'other' }).catch(() => {})
      // Two ticks for .finally to run
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
