import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const {
  errorNotification,
  successNotification,
  testCredentialsApi,
  getCredentialsApi,
  deleteCredentialsApi,
  createCredentialsApi,
  updateCredentialsApi,
} = vi.hoisted(() => ({
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
  testCredentialsApi: vi.fn(() => Promise.resolve({})),
  getCredentialsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteCredentialsApi: vi.fn(() => Promise.resolve()),
  createCredentialsApi: vi.fn(() => Promise.resolve({ id: 1 })),
  updateCredentialsApi: vi.fn(() => Promise.resolve({ id: 2 })),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: vi.fn(() => ({ errorNotification, successNotification })),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    tenantPrefrences: { value: { baseUrl: { value: 'http://localhost' } } },
  })),
}))
const licenseState = vi.hoisted(() => ({ saas: false }))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: vi.fn(() => ({ isSaasApplication: ref(licenseState.saas) })),
  }
})
vi.mock('@constants', () => ({ default: { CREDENTIAL: 'credential' } }))
vi.mock('../../components/discovery-component/credentials-form.vue', () => ({
  default: {
    template: '<div class="cred-form" />',
    name: 'CredentialsForm',
    props: ['formData', 'resetForm', 'oauthUrl', 'scope'],
  },
}))
vi.mock('../../components/discovery-component/test-connection-btn.vue', () => ({
  default: {
    template: '<div class="test-btn" />',
    name: 'TestConnectionBtn',
    props: [
      'validate',
      'validateSilently',
      'testConnection',
      'item',
      'credentialType',
      'processing',
    ],
  },
}))
vi.mock('../../api/credentials-api', () => ({
  getCredentialsApi,
  deleteCredentialsApi,
  createCredentialsApi,
  updateCredentialsApi,
  testCredentialsApi,
}))

import CredentialsList from '../../views/credentials-list.vue'

const localStubs = {
  AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
  FlotoCrudContainer: { name: 'FlotoCrudContainer', template: '<div><slot /></div>' },
}

const factory = () =>
  shallowMount(CredentialsList, {
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('CredentialsList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('defaultItem has discoveryType wmi', () => {
    expect(factory().vm.defaultItem.discoveryType).toBe('wmi')
  })

  it('tableColumns has expected keys', () => {
    const keys = factory().vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('discoveryType')
    expect(keys).toContain('actions')
  })

  it('oauthUrl is computed from tenantPrefrences', () => {
    expect(factory().vm.oauthUrl).toContain('oauth/callback')
  })

  it('testProcessing initializes as false', () => {
    expect(factory().vm.testProcessing).toBe(false)
  })

  it('submitProcessing initializes as false', () => {
    expect(factory().vm.submitProcessing).toBe(false)
  })

  it('searchTerm initializes as empty string', () => {
    expect(factory().vm.searchTerm).toBe('')
  })

  it('scope contains chromeos readonly', () => {
    expect(factory().vm.scope).toContain('chromeos.readonly')
  })

  it('getCredentials calls API with limit/offset', async () => {
    const wrapper = factory()
    await wrapper.vm.getCredentials(25, 0)
    expect(getCredentialsApi).toHaveBeenCalledWith({}, 25, 0)
  })

  it('deleteCredentials calls delete API with id', async () => {
    const wrapper = factory()
    await wrapper.vm.deleteCredentials({ id: 7 })
    expect(deleteCredentialsApi).toHaveBeenCalledWith(7)
  })

  it('createCredentials calls create API and resets submitProcessing', async () => {
    const wrapper = factory()
    const promise = wrapper.vm.createCredentials({ name: 'C1' })
    expect(wrapper.vm.submitProcessing).toBe(true)
    await promise
    expect(createCredentialsApi).toHaveBeenCalledWith({ name: 'C1', enabled: true })
    expect(wrapper.vm.submitProcessing).toBe(false)
  })

  it('updateCredentials calls update API and resets submitProcessing', async () => {
    const wrapper = factory()
    const promise = wrapper.vm.updateCredentials({ name: 'C2' })
    expect(wrapper.vm.submitProcessing).toBe(true)
    await promise
    expect(updateCredentialsApi).toHaveBeenCalledWith({ name: 'C2' })
    expect(wrapper.vm.submitProcessing).toBe(false)
  })

  it('testConnection invokes testFn via testCredentialsApi', async () => {
    testCredentialsApi.mockResolvedValueOnce({ discovered: true })
    const wrapper = factory()
    wrapper.vm.testConnection({ item: { id: 1 }, ipAddress: '127.0.0.1' })
    expect(wrapper.vm.testProcessing).toBe(true)
    await flushPromises()
    expect(testCredentialsApi).toHaveBeenCalled()
    expect(wrapper.vm.testProcessing).toBe(false)
  })

  it('handleSubmit calls submit directly for non-oauth types', async () => {
    const wrapper = factory()
    const submitFn = vi.fn()
    await wrapper.vm.handleSubmit({ discoveryType: 'wmi' }, submitFn, vi.fn(), false, vi.fn())
    expect(submitFn).toHaveBeenCalled()
  })

  it('handleSubmit validates and opens oauth window for oauth discoveryType', async () => {
    vi.useFakeTimers()
    const wrapper = factory()
    const submitFn = vi.fn()
    const validate = vi.fn(() => Promise.resolve(true))
    const resetForm = vi.fn()
    const item = {
      discoveryType: 'oauth',
      scope: 'scopeval',
      authUrl: 'http://auth',
      clientId: 'cid',
    }
    const winClose = vi.fn()
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: winClose })
    wrapper.vm.handleSubmit(item, submitFn, resetForm, false, validate)
    // Let validate().then() run, which clears localStorage and opens oauth window
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
    // Set the code so the next getCode resolves
    window.localStorage.setItem('app:oauth.code', 'oauth-token')
    // Advance the setTimeout(2000) in wait()
    await vi.advanceTimersByTimeAsync(2100)
    await Promise.resolve()
    await Promise.resolve()
    expect(validate).toHaveBeenCalled()
    expect(openSpy).toHaveBeenCalled()
    openSpy.mockRestore()
    window.localStorage.removeItem('app:oauth.code')
    vi.useRealTimers()
  })

  describe('testConnection forwards pollerId', () => {
    it('passes pollerId to testFn', async () => {
      testCredentialsApi.mockResolvedValueOnce({ discovered: true })
      const wrapper = shallowMount(CredentialsList, {
        global: { plugins: [createPinia()] },
      })
      wrapper.vm.testConnection({
        item: { id: 1, discoveryType: 'snmp' },
        ipAddress: '10.0.0.1',
        pollerId: 7,
      })
      await Promise.resolve()
      await Promise.resolve()
      expect(testCredentialsApi).toHaveBeenCalledWith(
        expect.objectContaining({
          credentialRest: { id: 1, discoveryType: 'snmp' },
          ipAddress: '10.0.0.1',
          pollerId: 7,
        })
      )
    })
  })

  describe('testFn (uses useNotifications composable)', () => {
    it('calls errorNotification when API responds with discovered=false', async () => {
      testCredentialsApi.mockResolvedValueOnce({ discovered: false, errorMsg: 'auth failed' })
      const wrapper = factory()
      await wrapper.vm.testFn({ id: 1 })
      expect(errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'auth failed' })
      )
      expect(successNotification).not.toHaveBeenCalled()
    })

    it('falls back to "---" when no errorMsg in failure response', async () => {
      testCredentialsApi.mockResolvedValueOnce({ discovered: false })
      const wrapper = factory()
      await wrapper.vm.testFn({ id: 2 })
      expect(errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: '---' })
      )
    })

    it('calls successNotification when API responds with discovered=true', async () => {
      testCredentialsApi.mockResolvedValueOnce({ discovered: true })
      const wrapper = factory()
      await wrapper.vm.testFn({ id: 3 })
      expect(successNotification).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'connection_success' })
      )
      expect(errorNotification).not.toHaveBeenCalled()
    })
  })
})

describe('CredentialsList slots', () => {
  const fns = {
    create: vi.fn(),
    edit: vi.fn(),
    remove: vi.fn(),
    submit: vi.fn(),
    cancel: vi.fn(),
    validate: vi.fn(() => Promise.resolve()),
    validateSilently: vi.fn(),
    resetForm: vi.fn(),
  }
  const makeCrud = (item) => ({
    name: 'FlotoCrudContainer',
    emits: ['form-hide'],
    render() {
      const scope = { ...fns, item, processing: false }
      return h(
        'div',
        Object.entries(this.$slots).map(([n, slot]) => h('div', { 'data-slot': n }, slot(scope)))
      )
    },
  })
  const mountWith = (item) =>
    mount(CredentialsList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: makeCrud(item),
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          FlotoAnchorLink: {
            emits: ['click'],
            template: '<a @click="$emit(\'click\')"><slot /></a>',
          },
          FlotoDeleteBtn: { name: 'FlotoDeleteBtn', template: '<i class="del" />' },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    Object.values(fns).forEach((f) => f.mockClear())
    licenseState.saas = false
    localStorage.clear()
  })

  it('renders create/import controls and wires create', async () => {
    const w = mountWith({ id: 1, name: 'N', discoveryType: 'wmi', description: 'D' })
    expect(w.text()).toContain('import_credentials')
    await w.find('[data-slot="add-controls"] button').trigger('click')
    expect(fns.create).toHaveBeenCalled()
  })

  it('renders header text for edit vs create', () => {
    expect(
      mountWith({ id: 1, discoveryType: 'wmi' }).find('[data-slot="form-header"]').text()
    ).toContain('value_credentials')
    expect(
      mountWith({ discoveryType: 'wmi' }).find('#credential-docs-link').attributes('href')
    ).toBeTruthy()
  })

  it('passes form data and oauth settings to the credentials form', () => {
    const item = { id: 1, discoveryType: 'wmi' }
    const form = mountWith(item).findComponent({ name: 'CredentialsForm' })
    expect(form.props('formData')).toEqual(item)
    expect(form.props('oauthUrl')).toBe('http://localhost/oauth/callback')
    expect(form.props('scope')).toContain('chromeos.readonly')
  })

  it('renders the test connection button for supported types unless SaaS', async () => {
    const { TEST_CONNECTION_TYPES } = await import('../../helpers/credentials-config')
    const type = TEST_CONNECTION_TYPES[0]
    const w = mountWith({ id: 1, discoveryType: type })
    expect(w.findComponent({ name: 'TestConnectionBtn' }).props('credentialType')).toBe(type)
    expect(
      mountWith({ id: 1, discoveryType: 'not-a-type' })
        .findComponent({ name: 'TestConnectionBtn' })
        .exists()
    ).toBe(false)
    licenseState.saas = true
    expect(
      mountWith({ id: 1, discoveryType: type })
        .findComponent({ name: 'TestConnectionBtn' })
        .exists()
    ).toBe(false)
  })

  it('save submits non-oauth items directly and cancel is wired', async () => {
    const w = mountWith({ discoveryType: 'wmi' })
    expect(w.find('#update-save-btn').text()).toBe('save')
    await w.find('#update-save-btn').trigger('click')
    expect(fns.submit).toHaveBeenCalled()
    await w.find('#cancel-btn').trigger('click')
    expect(fns.cancel).toHaveBeenCalled()
    expect(mountWith({ id: 2, discoveryType: 'wmi' }).find('#update-save-btn').text()).toBe(
      'update'
    )
  })

  it('renders row cells and wires edit/remove', async () => {
    const w = mountWith({
      id: 1,
      name: 'Nm',
      discoveryType: 'wmi',
      description: 'Desc',
      canDelete: true,
    })
    expect(w.find('[data-slot="name"]').text()).toBe('Nm')
    expect(w.find('[data-slot="discoveryType"]').text()).toBe('wmi')
    expect(w.find('[data-slot="description"]').text()).toBe('Desc')
    await w.find('[data-slot="name"] a').trigger('click')
    await w.find('[data-slot="actions"] button').trigger('click')
    expect(fns.edit).toHaveBeenCalledTimes(2)
    expect(w.find('.del').classes()).not.toContain('invisible')
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(fns.remove).toHaveBeenCalled()
    expect(mountWith({ id: 1, discoveryType: 'wmi' }).find('.del').classes()).toContain('invisible')
  })

  it('resets testProcessing when the form is hidden', async () => {
    const w = mountWith({ discoveryType: 'wmi' })
    w.vm.$.setupState.testProcessing = true
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('form-hide')
    expect(w.vm.$.setupState.testProcessing).toBe(false)
  })

  it('oauth save closes the popup and submits once the code arrives', async () => {
    vi.useFakeTimers()
    const w = mountWith({
      id: 1,
      discoveryType: 'oauth',
      scope: 'a b',
      authUrl: 'http://auth',
      clientId: 'cid',
    })
    const close = vi.fn()
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close })
    await w.find('#update-save-btn').trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(openSpy.mock.calls[0][0]).toContain('client_id=cid')
    expect(openSpy.mock.calls[0][0]).toContain('scope=a%20b')
    localStorage.setItem('app:oauth.code', 'tok')
    await vi.advanceTimersByTimeAsync(2100)
    expect(fns.resetForm).toHaveBeenCalledWith(expect.objectContaining({ code: 'tok' }))
    expect(close).toHaveBeenCalled()
    expect(fns.submit).toHaveBeenCalled()
    expect(w.vm.$.setupState.submitProcessing).toBe(false)
    openSpy.mockRestore()
    vi.useRealTimers()
  })

  it('clears the oauth code after create and update, even on failure', async () => {
    const w = mountWith({ discoveryType: 'wmi' })
    localStorage.setItem('app:oauth.code', 'x')
    createCredentialsApi.mockRejectedValueOnce(new Error('bad'))
    await expect(w.vm.createCredentials({})).rejects.toThrow('bad')
    expect(localStorage.getItem('app:oauth.code')).toBeNull()
    expect(w.vm.$.setupState.submitProcessing).toBe(false)
    localStorage.setItem('app:oauth.code', 'y')
    await w.vm.updateCredentials({ id: 1 })
    expect(localStorage.getItem('app:oauth.code')).toBeNull()
  })
})
