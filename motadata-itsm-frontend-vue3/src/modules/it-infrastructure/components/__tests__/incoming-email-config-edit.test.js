import { describe, it, expect, vi, beforeEach } from 'vitest'

const routerMock = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))

vi.mock('vue-router', () => ({
  useRouter: () => routerMock,
  useRoute: () => ({ params: { id: '42' } }),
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

vi.mock('../../it-infrastructure-api', () => ({
  getIncomingEmailConfigApi: vi.fn().mockResolvedValue({
    id: 42,
    name: 'Test Config',
    emailProvider: 'other',
    emailAuthType: 'basic_auth',
  }),
  updateIncomingEmailConfigApi: vi.fn().mockResolvedValue({ id: 42 }),
}))

vi.mock('../incoming-email-config-form.vue', () => ({
  default: {
    name: 'IncomingEmailConfigForm',
    template: '<div />',
    props: ['oauthUrl', 'oauthEmailClientUrl', 'defaultValue', 'processing', 'backRoute'],
    emits: ['save', 'processing'],
  },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { getTenantPrefrencesApi } from '@modules/organization/tenant-prefrences-api'
import {
  getIncomingEmailConfigApi,
  updateIncomingEmailConfigApi,
} from '../../it-infrastructure-api'
import IncomingEmailConfigEdit from '../incoming-email-config-edit.vue'

describe('IncomingEmailConfigEdit', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(IncomingEmailConfigEdit)
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches tenant preferences and email config on mount', async () => {
    shallowMount(IncomingEmailConfigEdit)
    await vi.waitFor(() => {
      expect(getTenantPrefrencesApi).toHaveBeenCalled()
      expect(getIncomingEmailConfigApi).toHaveBeenCalledWith('42')
    })
  })

  it('computes backRoute using getModuleRoute', () => {
    const wrapper = shallowMount(IncomingEmailConfigEdit)
    expect(wrapper.vm.backRoute).toEqual({ name: 'email-server-config' })
  })

  it('computes getOauthUrl from tenantPrefrences baseUrl', () => {
    const wrapper = shallowMount(IncomingEmailConfigEdit)
    expect(wrapper.vm.getOauthUrl).toBe('https://app.example.com/oauth/callback')
  })

  it('handleUpdate calls updateIncomingEmailConfigApi with data', async () => {
    const wrapper = shallowMount(IncomingEmailConfigEdit)
    await wrapper.vm.handleUpdate({ id: 42, name: 'Updated' })
    expect(updateIncomingEmailConfigApi).toHaveBeenCalledWith({ id: 42, name: 'Updated' })
  })

  describe('submit flow', () => {
    const mountLoaded = async () => {
      const wrapper = shallowMount(IncomingEmailConfigEdit)
      await flushPromises()
      return wrapper
    }

    it('renders the form once loaded and updates processing from the form', async () => {
      const wrapper = await mountLoaded()
      const form = wrapper.findComponent({ name: 'IncomingEmailConfigForm' })
      expect(form.exists()).toBe(true)
      expect(form.props('oauthEmailClientUrl')).toBe('https://oauth.example.com')
      await form.vm.$emit('processing', true)
      expect(form.props('processing')).toBe(true)
    })

    it('redirects to 404 when the config fails to load', async () => {
      getIncomingEmailConfigApi.mockRejectedValueOnce(new Error('nope'))
      await mountLoaded()
      expect(routerMock.replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('updates directly for a non-other provider and navigates back', async () => {
      localStorage.setItem('app:oauth.code', 'x')
      const wrapper = await mountLoaded()
      await wrapper
        .findComponent({ name: 'IncomingEmailConfigForm' })
        .vm.$emit('save', { id: 42, emailProvider: 'gmail' })
      await flushPromises()
      expect(updateIncomingEmailConfigApi).toHaveBeenCalledWith({ id: 42, emailProvider: 'gmail' })
      expect(localStorage.getItem('app:oauth.code')).toBeNull()
      expect(routerMock.push).toHaveBeenCalledWith({ name: 'email-server-config' })
      expect(wrapper.vm.processing).toBe(false)
    })

    it('updates directly for other provider with basic auth', async () => {
      const wrapper = await mountLoaded()
      await wrapper.vm.handleSubmit({ id: 1, emailProvider: 'other', emailAuthType: 'basic_auth' })
      await flushPromises()
      expect(updateIncomingEmailConfigApi).toHaveBeenCalledTimes(1)
    })

    it('does nothing for an unknown auth type', async () => {
      const wrapper = await mountLoaded()
      await wrapper.vm.handleSubmit({ id: 1, emailProvider: 'other', emailAuthType: 'x' })
      expect(updateIncomingEmailConfigApi).not.toHaveBeenCalled()
    })

    it('opens the oauth window, waits for the code and updates with it', async () => {
      vi.useFakeTimers()
      const close = vi.fn()
      const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close })
      const wrapper = await mountLoaded()
      const done = wrapper.vm.handleSubmit({
        id: 1,
        emailProvider: 'other',
        emailAuthType: 'oauth',
        authUrl: 'https://auth',
        clientId: 'cid',
        scope: 'a b',
      })
      await done
      expect(wrapper.vm.processing).toBe(true)
      expect(openSpy.mock.calls[0][0]).toContain('https://auth?client_id=cid')
      expect(openSpy.mock.calls[0][0]).toContain('scope=a%20b')
      await vi.advanceTimersByTimeAsync(2000)
      localStorage.setItem('app:oauth.code', 'CODE')
      await vi.advanceTimersByTimeAsync(2000)
      vi.useRealTimers()
      await flushPromises()
      expect(close).toHaveBeenCalled()
      expect(updateIncomingEmailConfigApi).toHaveBeenCalledWith(
        expect.objectContaining({ code: 'CODE' })
      )
      expect(wrapper.vm.processing).toBe(false)
      openSpy.mockRestore()
    })
  })
})
