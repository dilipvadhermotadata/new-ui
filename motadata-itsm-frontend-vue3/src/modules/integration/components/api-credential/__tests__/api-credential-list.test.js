import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    tenantPrefrences: { value: { baseUrl: { value: 'https://app.example.com' } } },
  })),
}))
vi.mock('../option-map', () => ({
  apiAuthTypeOptions: vi.fn(() => [{ text: 'Basic Auth', key: 'basic_auth', value: 'basic_auth' }]),
}))
vi.mock('../../../api-credential-api', () => ({
  getApiCredentialsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteApiCredentialApi: vi.fn().mockResolvedValue({}),
  updateApiCredentialApi: vi.fn().mockResolvedValue({ id: 1 }),
  createApiCredentialApi: vi.fn().mockResolvedValue({ id: 2 }),
}))
vi.mock('../api-credential-form.vue', () => ({
  default: { name: 'ApiCredentialForm', template: '<div />' },
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />', props: ['modelValue', 'disabled'] },
}))

import ApiCredentialList from '../api-credential-list.vue'
import { createApiCredentialApi, updateApiCredentialApi } from '../../../api-credential-api'

describe('ApiCredentialList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function createWrapper() {
    return shallowMount(ApiCredentialList)
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('initializes searchTerm as empty string', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.searchTerm).toBe('')
  })

  it('initializes submitProcessing as false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.submitProcessing).toBe(false)
  })

  it('has correct table columns', () => {
    const wrapper = createWrapper()
    const cols = wrapper.vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toContain('name')
    expect(cols.map((c) => c.key)).toContain('apiAuthType')
    expect(cols.map((c) => c.key)).toContain('actions')
  })

  it('oauthUrl computed returns baseUrl + /oauth/callback', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.oauthUrl).toBe('https://app.example.com/oauth/callback')
  })

  it('getApiCredentials calls API with search term', async () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.searchTerm = 'test'
    await wrapper.vm.$.setupState.getApiCredentials(10, 0)
    const { getApiCredentialsApi } = await import('../../../api-credential-api')
    expect(getApiCredentialsApi).toHaveBeenCalledWith({ name: 'test' }, 10, 0)
  })

  it('addApiCredential passes enabled:true', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.addApiCredential({ name: 'cred', apiAuthType: 'basic_auth' })
    expect(createApiCredentialApi).toHaveBeenCalledWith(expect.objectContaining({ enabled: true }))
  })

  it('updateApiCredential calls updateApiCredentialApi', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.updateApiCredential({ id: 1, name: 'updated' })
    expect(updateApiCredentialApi).toHaveBeenCalledWith({ id: 1, name: 'updated' })
  })

  it('formDrawerHide resets submitProcessing', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.submitProcessing = true
    wrapper.vm.$.setupState.formDrawerHide()
    expect(wrapper.vm.$.setupState.submitProcessing).toBe(false)
  })

  it('handleSubmit with non-oauth calls submitFn directly', async () => {
    const wrapper = createWrapper()
    const submitFn = vi.fn()
    const validate = vi.fn()
    await wrapper.vm.$.setupState.handleSubmit(
      { apiAuthType: 'basic_auth' },
      submitFn,
      vi.fn(),
      false,
      validate
    )
    expect(submitFn).toHaveBeenCalled()
  })

  it('deleteApiCredential calls deleteApiCredentialApi with id', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.deleteApiCredential({ id: 42 })
    const { deleteApiCredentialApi } = await import('../../../api-credential-api')
    expect(deleteApiCredentialApi).toHaveBeenCalledWith(42)
  })

  it('handleSubmit oauth path opens window and resolves code', async () => {
    const wrapper = createWrapper()
    const submitFn = vi.fn()
    const resetForm = vi.fn()
    const validate = vi.fn().mockResolvedValue(true)
    const closeMock = vi.fn()
    window.open = vi.fn().mockReturnValue({ close: closeMock })
    localStorage.setItem('app:oauth.code', 'CODE123')
    await wrapper.vm.$.setupState.handleSubmit(
      { apiAuthType: 'oauth', scope: 's', authUrl: 'http://x', clientId: 'cid' },
      submitFn,
      resetForm,
      false,
      validate
    )
    // wait microtasks
    await new Promise((r) => setTimeout(r, 10))
    expect(validate).toHaveBeenCalled()
    expect(window.open).toHaveBeenCalled()
    localStorage.removeItem('app:oauth.code')
  })

  it('apiAuthTypeOptionsList is exposed', () => {
    const wrapper = createWrapper()
    expect(Array.isArray(wrapper.vm.$.setupState.apiAuthTypeOptionsList)).toBe(true)
  })
  describe('v-model bindings', () => {
    // MInput lives in FlotoCrudContainer's #add-controls slot; the global stub
    // renders no slots, so override it locally to expose the search box.
    const crudStub = {
      name: 'FlotoCrudContainer',
      template:
        '<div><slot name="add-controls" :create="() => {}" :refreshList="() => {}" /></div>',
    }

    it('MInput: update:modelValue writes searchTerm into the fetch payload', async () => {
      const wrapper = shallowMount(ApiCredentialList, {
        global: { stubs: { FlotoCrudContainer: crudStub } },
      })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'jira')
      expect(wrapper.vm.$.setupState.searchTerm).toBe('jira')
      await wrapper.vm.$.setupState.getApiCredentials(10, 0)
      const { getApiCredentialsApi } = await import('../../../api-credential-api')
      expect(getApiCredentialsApi).toHaveBeenLastCalledWith({ name: 'jira' }, 10, 0)
    })
  })
})
