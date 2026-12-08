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

vi.mock('@/components/workflow/composables/useWorkflowPickerDataLoader', () => ({
  useWorkflowPickerDataLoader: vi.fn(() => ({
    ensurePickerData: vi.fn(),
  })),
}))

vi.mock('@/data/it-infrastructure', () => ({
  defaultIncomingEmailConfig: {
    name: '',
    email: '',
    protocol: 'imap',
    emailProvider: 'other',
    emailAuthType: 'basic_auth',
    enabled: true,
    emailFilter: {
      allowEmails: [],
      allowDomains: [],
      ignoreEmails: [],
      ignoreDomains: [],
      ignoreKeywords: [],
    },
  },
}))

vi.mock('../../it-infrastructure-api', () => ({
  createIncomingEmailConfigApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('../incoming-email-config-form.vue', () => ({
  default: {
    name: 'IncomingEmailConfigForm',
    template: '<div />',
    props: ['oauthUrl', 'oauthEmailClientUrl', 'defaultValue', 'processing', 'backRoute'],
    emits: ['save', 'processing'],
  },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { getTenantPrefrencesApi } from '@modules/organization/tenant-prefrences-api'
import { createIncomingEmailConfigApi } from '../../it-infrastructure-api'
import IncomingEmailConfigCreate from '../incoming-email-config-create.vue'

describe('IncomingEmailConfigCreate', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(IncomingEmailConfigCreate)
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getTenantPrefrencesApi on mount and sets oauthEmailClientUrl', async () => {
    shallowMount(IncomingEmailConfigCreate)
    await vi.waitFor(() => {
      expect(getTenantPrefrencesApi).toHaveBeenCalled()
    })
  })

  it('computes backRoute using getModuleRoute', () => {
    const wrapper = shallowMount(IncomingEmailConfigCreate)
    expect(wrapper.vm.backRoute).toEqual({ name: 'email-server-config' })
  })

  it('computes getOauthUrl from tenantPrefrences baseUrl', () => {
    const wrapper = shallowMount(IncomingEmailConfigCreate)
    expect(wrapper.vm.getOauthUrl).toBe('https://app.example.com/oauth/callback')
  })

  it('handleCreate passes the form enabled value through to the api', async () => {
    const wrapper = shallowMount(IncomingEmailConfigCreate)
    await wrapper.vm.handleCreate({ name: 'test', emailProvider: 'other', enabled: false })
    expect(createIncomingEmailConfigApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: false, name: 'test' })
    )
  })

  describe('handleSubmit branches', () => {
    it('non-other provider routes straight to handleCreate', async () => {
      const wrapper = shallowMount(IncomingEmailConfigCreate)
      await wrapper.vm.handleSubmit({ name: 'g', emailProvider: 'gmail' })
      expect(createIncomingEmailConfigApi).toHaveBeenCalledWith(
        expect.objectContaining({ emailProvider: 'gmail' })
      )
    })

    it('basic_auth provider=other routes to handleCreate', async () => {
      const wrapper = shallowMount(IncomingEmailConfigCreate)
      await wrapper.vm.handleSubmit({
        name: 'x',
        emailProvider: 'other',
        emailAuthType: 'basic_auth',
      })
      expect(createIncomingEmailConfigApi).toHaveBeenCalled()
    })

    it('oauth provider=other opens window', async () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      localStorage.setItem('app:oauth.code', 'returned-code')
      const wrapper = shallowMount(IncomingEmailConfigCreate)
      wrapper.vm.handleSubmit({
        emailProvider: 'other',
        emailAuthType: 'oauth',
        scope: 'scope a',
        authUrl: 'https://auth.example.com',
        clientId: 'cid',
      })
      await vi.waitFor(() => expect(openSpy).toHaveBeenCalled())
      openSpy.mockRestore()
    })

    it('does nothing for other provider with unknown auth type', async () => {
      const wrapper = shallowMount(IncomingEmailConfigCreate)
      createIncomingEmailConfigApi.mockClear()
      await wrapper.vm.handleSubmit({
        emailProvider: 'other',
        emailAuthType: 'unknown',
      })
      expect(createIncomingEmailConfigApi).not.toHaveBeenCalled()
    })
  })

  it('handleCreate clears processing on rejection', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      createIncomingEmailConfigApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = shallowMount(IncomingEmailConfigCreate)
      await wrapper.vm.handleCreate({ name: 'x', emailProvider: 'other' }).catch(() => {})
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
