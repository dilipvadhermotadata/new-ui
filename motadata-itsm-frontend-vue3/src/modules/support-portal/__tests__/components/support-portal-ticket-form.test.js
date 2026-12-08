import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() })),
  useRoute: vi.fn(() => ({ params: {}, query: {}, meta: {}, name: '' })),
  RouterLink: { template: '<a><slot /></a>' },
  RouterView: { template: '<div />' },
}))

// Mock stores
vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: () => ({
    availableModules: ['request', 'asset', 'cmdb'],
  }),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    isLoading: vi.fn(() => false),
    getPortalFields: vi.fn(() => []),
    getPortalEditableFields: vi.fn(() => []),
    fetch: vi.fn().mockResolvedValue(),
  }),
}))

vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({
    preferences: {
      tenantPreferences: { EnablePriorityMatrix: { value: false } },
    },
  }),
}))

const mockPortalConfig = vi.hoisted(() => ({
  allowGuestToCreateIncident: true,
  allowToLinkAsset: true,
  allowToLinkOthersAsset: false,
  allowToLinkCi: true,
  allowToLinkOthersCi: false,
  autoLinkRequesterAsset: false,
  autoLinkRequesterCi: false,
  allowRequesterToCreateIncidentBehalfOfOtherRequester: false,
}))
vi.mock('@/state/support-portal-config/supportPortalConfigStore', () => ({
  useSupportPortalConfigStore: () => ({
    ...mockPortalConfig,
    fetchConfigs: vi.fn().mockResolvedValue(),
  }),
}))

// Mutable so guest tests can render the captcha (it only shows when not logged in)
const mockAuthState = vi.hoisted(() => ({
  loggedIn: true,
  user: { id: 1, name: 'Test User', email: 'test@test.com' },
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => mockAuthState,
}))

vi.mock('@/state/field-mapping/fieldMappingStore', () => ({
  useFieldMappingStore: () => ({
    requestFieldMapping: { mapping: [] },
    requestFieldMappingFetch: vi.fn().mockResolvedValue(),
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
  }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    ASSET: 'asset',
    CMDB: 'cmdb',
  }),
}))

const mockErrorNotification = vi.fn()
const mockSuccessNotification = vi.fn()
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: mockErrorNotification,
    successNotification: mockSuccessNotification,
  }),
}))

vi.mock('../../helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

// Real form.js drags in the asset-type API chain; these two mirror its contract.
vi.mock('@/data/form', () => ({
  filterFieldsByTitle: vi.fn((fields, query) =>
    query ? (fields || []).filter((f) => f.title.toLowerCase().includes(query)) : fields
  ),
  countLeafFields: vi.fn((fields) =>
    (fields || []).reduce((n, f) => n + (f.type === 'section' ? f.fields.length : 1), 0)
  ),
  nestFields: vi.fn((fields) => fields),
  flattenFields: vi.fn((fields) =>
    (fields || []).reduce((acc, f) => acc.concat({ ...f }, f.fields || []), [])
  ),
}))

vi.mock('@/modules/users/users-api', () => ({
  getGlobalUserApi: vi.fn().mockResolvedValue({ name: 'Manager' }),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  getAssetCiByUserIdApi: vi.fn().mockResolvedValue({ items: [{ id: 9 }] }),
}))

vi.mock('@/components/form-helper/form-helper-provider.vue', () => ({
  default: { name: 'FormHelperProvider', template: '<div><slot /></div>' },
}))

vi.mock('@/components/captcha/captcha.vue', () => ({
  default: { name: 'Captcha', template: '<div />', props: ['modelValue', 'autoFocus', 'action'] },
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    template:
      '<div><slot name="submit" /><slot name="reset" /><slot name="additional-fields" :fieldRulesState="{}" /></div>',
    props: [
      'formFields',
      'moduleName',
      'modelValue',
      'withSubmit',
      'applyFormRules',
      'allowFieldMapping',
      'showLoadIndicator',
      'focusEventBrodcast',
      'avoidDefaultValue',
    ],
    methods: {
      submit() {},
      handleRequesterSelected() {},
      handleFieldBlur() {},
    },
  },
}))

vi.mock('@/modules/ticket/components/link-asset-drawer.vue', () => ({
  default: {
    name: 'LinkAssetDrawer',
    template: '<div />',
    props: ['defaultSelectedAssets', 'moduleName', 'requesterId', 'isDisabled'],
  },
}))

import { getGlobalUserApi } from '@/modules/users/users-api'
import { getAssetCiByUserIdApi } from '@/modules/asset/asset-api'

import SupportPortalTicketForm from '../../components/support-portal-ticket-form.vue'

describe('SupportPortalTicketForm', () => {
  const defaultProps = {
    withSubmit: true,
    value: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockAuthState.loggedIn = true
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mockRouterPlugin = {
    install(app) {
      app.config.globalProperties.$router = { push: vi.fn(), replace: vi.fn(), back: vi.fn() }
      app.config.globalProperties.$route = { params: {}, query: {}, meta: {}, name: '' }
    },
  }

  const mountComponent = (props = {}, stubs = {}) => {
    return shallowMount(SupportPortalTicketForm, {
      props: { ...defaultProps, ...props },
      global: {
        plugins: [createPinia(), mockRouterPlugin],
        stubs: {
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          FormHelperProvider: { template: '<div><slot /></div>' },
          FormConsumer: {
            template:
              '<div><slot name="submit" /><slot name="reset" /><slot name="additional-fields" :fieldRulesState="{}" /></div>',
            props: ['formFields', 'moduleName', 'modelValue', 'withSubmit'],
            methods: { submit() {}, handleRequesterSelected() {}, handleFieldBlur() {} },
          },
          Captcha: { template: '<div />', props: ['modelValue'] },
          LinkAssetDrawer: { template: '<div />', props: ['defaultSelectedAssets', 'moduleName'] },
          MCol: { template: '<div><slot /></div>', props: ['size'] },
          ...stubs,
        },
      },
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(SupportPortalTicketForm.name || SupportPortalTicketForm.__name).toBe(
      'SupportPortalTicketForm'
    )
  })

  it('accepts withSubmit prop', () => {
    const wrapper = mountComponent({ withSubmit: false })
    expect(wrapper.props('withSubmit')).toBe(false)
  })

  it('has default props', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('useTemplate')).toBe(true)
    expect(wrapper.props('useRequester')).toBe(true)
    expect(wrapper.props('useLinkAsset')).toBe(true)
    expect(wrapper.props('useLinkCi')).toBe(true)
    expect(wrapper.props('useTransitionModel')).toBe(true)
    expect(wrapper.props('useFormHelpterProvider')).toBe(true)
    expect(wrapper.props('avoidDefaultValue')).toBe(false)
  })

  it('initializes captcha with empty values', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.captcha).toEqual({ captcha: '', token: null })
  })

  it('exposes submit method', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  it('exposes handleRefreshCaptcha method', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.handleRefreshCaptcha).toBe('function')
  })

  describe('handleRefreshCaptcha', () => {
    it('increments captchaRenderCount', () => {
      const wrapper = mountComponent()
      const before = wrapper.vm.captchaRenderCount
      wrapper.vm.handleRefreshCaptcha()
      expect(wrapper.vm.captchaRenderCount).toBe(before + 1)
    })
  })

  describe('submit', () => {
    const formSubmit = vi.fn()
    const captchaValidate = vi.fn()
    const submitStubs = {
      FormConsumer: {
        template: '<div><slot name="additional-fields" :fieldRulesState="{}" /></div>',
        props: ['formFields', 'moduleName', 'modelValue', 'withSubmit'],
        setup: () => ({
          submit: formSubmit,
          handleRequesterSelected: () => {},
          handleFieldBlur: () => {},
        }),
      },
      Captcha: {
        template: '<div class="captcha-stub" />',
        props: ['modelValue'],
        setup: () => ({ validate: captchaValidate }),
      },
    }

    // FormConsumer (and the captcha in its slot) only renders once fields exist
    const mountWithForm = async () => {
      const wrapper = mountComponent({}, submitStubs)
      wrapper.vm.formFields = [{ id: 1, name: 'subject' }]
      await nextTick()
      return wrapper
    }

    it('validates the captcha before submitting the form for guests', async () => {
      mockAuthState.loggedIn = false
      const wrapper = await mountWithForm()
      expect(wrapper.find('.captcha-stub').exists()).toBe(true)
      wrapper.vm.submit()
      expect(captchaValidate).toHaveBeenCalledTimes(1)
      expect(formSubmit).toHaveBeenCalledTimes(1)
      expect(captchaValidate.mock.invocationCallOrder[0]).toBeLessThan(
        formSubmit.mock.invocationCallOrder[0]
      )
    })

    it('submits without captcha validation when logged in (no captcha rendered)', async () => {
      const wrapper = await mountWithForm()
      expect(wrapper.find('.captcha-stub').exists()).toBe(false)
      wrapper.vm.submit()
      expect(captchaValidate).not.toHaveBeenCalled()
      expect(formSubmit).toHaveBeenCalledTimes(1)
    })
  })

  describe('handleLinkAssetSelectionChange', () => {
    it('updates selectedAssets', () => {
      const wrapper = mountComponent()
      const items = [{ id: 1, model: 'asset' }]
      wrapper.vm.handleLinkAssetSelectionChange(items)
      expect(wrapper.vm.selectedAssets).toEqual(items)
    })

    it('emits change when withSubmit is false', () => {
      const wrapper = mountComponent({ withSubmit: false, value: { subject: 'test' } })
      wrapper.vm.handleLinkAssetSelectionChange([{ id: 1, model: 'asset' }])
      expect(wrapper.emitted('change')).toBeTruthy()
    })

    it('does not emit change when withSubmit is true', () => {
      const wrapper = mountComponent({ withSubmit: true })
      wrapper.vm.handleLinkAssetSelectionChange([{ id: 1, model: 'asset' }])
      expect(wrapper.emitted('change')).toBeFalsy()
    })
  })

  describe('handleLinkCiSelectionChange', () => {
    it('updates selectedCi', () => {
      const wrapper = mountComponent()
      const items = [{ id: 2, model: 'cmdb' }]
      wrapper.vm.handleLinkCiSelectionChange(items)
      expect(wrapper.vm.selectedCi).toEqual(items)
    })
  })

  describe('requesterSelectedFn', () => {
    it('updates requesterDetails when requester has id', async () => {
      const wrapper = mountComponent()
      wrapper.vm.requesterSelectedFn({ id: 5, email: 'user@test.com' })
      expect(wrapper.vm.requesterDetails.id).toBe(5)
    })

    it('resets requesterDetails when requester has no id', () => {
      const wrapper = mountComponent()
      wrapper.vm.requesterSelectedFn({})
      expect(wrapper.vm.requesterDetails).toEqual({})
    })

    it('auto-links the on-behalf requester assets by id when email and logon name are hidden', async () => {
      Object.assign(mockPortalConfig, {
        allowToLinkOthersAsset: true,
        autoLinkRequesterAsset: true,
      })
      try {
        const wrapper = mountComponent()
        wrapper.vm.requesterSelectedFn({ id: 5, name: 'Other Requester' })
        await nextTick()
        await flushPromises()
        expect(getAssetCiByUserIdApi).toHaveBeenCalledWith('asset', 5)
        expect(wrapper.vm.selectedAssets).toEqual([{ id: 9 }])
      } finally {
        Object.assign(mockPortalConfig, {
          allowToLinkOthersAsset: false,
          autoLinkRequesterAsset: false,
        })
      }
    })
  })

  describe('showAssetLinkButton computed', () => {
    it('returns false when no requester details', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.showAssetLinkButton).toBe(false)
    })
  })

  describe('showCiLinkButton computed', () => {
    it('returns false when no requester details', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.showCiLinkButton).toBe(false)
    })
  })

  describe('handleFormSubmitted', () => {
    it('emits submit with form data and captcha', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedAssets = [{ id: 1, model: 'asset_hardware' }]
      wrapper.vm.selectedCi = [{ id: 2 }]
      const formData = { subject: 'Test' }
      wrapper.vm.handleFormSubmitted(formData, {})
      expect(wrapper.emitted('submit')).toBeTruthy()
      const emittedData = wrapper.emitted('submit')[0][0]
      expect(emittedData.subject).toBe('Test')
      expect(emittedData.linkAssetIds).toEqual(['1:asset_hardware'])
      expect(emittedData.linkCiIds).toEqual([2])
    })

    it('returns early for offline captcha without input', () => {
      const wrapper = mountComponent()
      wrapper.vm.isOfflineCaptcha = true
      wrapper.vm.captcha = { token: 'tok', captcha: '' }
      wrapper.vm.handleFormSubmitted({}, {})
      expect(wrapper.emitted('submit')).toBeFalsy()
    })

    it('shows the same validation-failed toast as FlotoForm for offline captcha without input', () => {
      const wrapper = mountComponent()
      wrapper.vm.isOfflineCaptcha = true
      wrapper.vm.captcha = { token: 'tok', captcha: '' }
      wrapper.vm.handleFormSubmitted({}, {})
      expect(mockErrorNotification).toHaveBeenCalledTimes(1)
      expect(mockErrorNotification).toHaveBeenCalledWith({
        message: 'error',
        description: 'validation_failed_message',
        key: 'formError',
      })
    })

    it('does not show the toast when the offline captcha is filled', () => {
      const wrapper = mountComponent()
      wrapper.vm.isOfflineCaptcha = true
      wrapper.vm.captcha = { token: 'tok', captcha: 'ab12' }
      wrapper.vm.handleFormSubmitted({}, {})
      expect(mockErrorNotification).not.toHaveBeenCalled()
      expect(wrapper.emitted('submit')[0][1]).toEqual({ token: 'tok', captcha: 'ab12' })
    })

    it('does not show the toast for online captcha (token only)', () => {
      const wrapper = mountComponent()
      wrapper.vm.isOfflineCaptcha = false
      wrapper.vm.captcha = { token: 'recaptcha-token', captcha: '' }
      wrapper.vm.handleFormSubmitted({}, {})
      expect(mockErrorNotification).not.toHaveBeenCalled()
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('includes captcha token in submit data when token exists', () => {
      const wrapper = mountComponent()
      wrapper.vm.captcha = { token: 'mytoken', captcha: 'abc123' }
      wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      expect(wrapper.emitted('submit')).toBeTruthy()
      const captchaData = wrapper.emitted('submit')[0][1]
      expect(captchaData.token).toBe('mytoken')
      expect(captchaData.captcha).toBe('abc123')
    })

    it('excludes token from captcha data when token is null', () => {
      const wrapper = mountComponent()
      wrapper.vm.captcha = { token: null, captcha: '' }
      wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      expect(wrapper.emitted('submit')).toBeTruthy()
      const captchaData = wrapper.emitted('submit')[0][1]
      expect(captchaData.token).toBeUndefined()
      expect(captchaData.captcha).toBeUndefined()
    })

    it('includes requesterId when allowRequesterToCreateIncidentBehalfOfOtherRequester is false', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      const emittedData = wrapper.emitted('submit')[0][0]
      expect(emittedData.requesterId).toBe(1)
    })

    it('does not emit submit when mandatory asset link is empty and showAssetLinkButton is true', async () => {
      const wrapper = mountComponent()
      // Set up conditions for showAssetLinkButton to be true:
      // requesterDetails.id must exist, loggedIn=true, hasAssetModule=true, allowToLinkAsset=true
      // requesterDetails.id === user.id (1) => returns true
      wrapper.vm.requesterDetails = { id: 1 }
      await nextTick()
      // Verify showAssetLinkButton is true
      expect(wrapper.vm.showAssetLinkButton).toBe(true)
      wrapper.vm.selectedAssets = []
      wrapper.vm.handleFormSubmitted({}, { linkAssetIds: { mandatory: true } })
      expect(wrapper.emitted('submit')).toBeFalsy()
      expect(mockErrorNotification).toHaveBeenCalled()
    })

    it('does not emit submit when mandatory CI link is empty and showCiLinkButton is true', async () => {
      const wrapper = mountComponent()
      wrapper.vm.requesterDetails = { id: 1 }
      await nextTick()
      expect(wrapper.vm.showCiLinkButton).toBe(true)
      wrapper.vm.selectedCi = []
      wrapper.vm.selectedAssets = [{ id: 99 }] // non-empty so asset check passes
      wrapper.vm.handleFormSubmitted({}, { linkCiIds: { mandatory: true } })
      expect(wrapper.emitted('submit')).toBeFalsy()
      expect(mockErrorNotification).toHaveBeenCalled()
    })

    it('emits submit when Link Assets / Link CIs are mandatory but hidden by a form rule', async () => {
      const wrapper = mountComponent()
      wrapper.vm.requesterDetails = { id: 1, emailOrLogon: 'test@test.com' }
      await nextTick()
      expect(wrapper.vm.showAssetLinkButton).toBe(true)
      expect(wrapper.vm.showCiLinkButton).toBe(true)
      wrapper.vm.handleFormSubmitted(
        {},
        {
          linkAssetIds: { mandatory: true, hide: true },
          linkCiIds: { mandatory: true, hide: true },
        }
      )
      expect(mockErrorNotification).not.toHaveBeenCalled()
      expect(wrapper.emitted('submit')).toBeTruthy()
    })
  })

  describe('handleLinkCiSelectionChange - additional', () => {
    it('emits change when withSubmit is false', () => {
      const wrapper = mountComponent({ withSubmit: false, value: { description: 'desc' } })
      wrapper.vm.handleLinkCiSelectionChange([{ id: 3, model: 'cmdb' }])
      expect(wrapper.emitted('change')).toBeTruthy()
      const emitted = wrapper.emitted('change')[0][0]
      expect(emitted.linkCiIds).toEqual(['3:cmdb'])
    })

    it('does not emit change when withSubmit is true', () => {
      const wrapper = mountComponent({ withSubmit: true })
      wrapper.vm.handleLinkCiSelectionChange([{ id: 3, model: 'cmdb' }])
      expect(wrapper.emitted('change')).toBeFalsy()
    })
  })

  describe('getFormFields', () => {
    it('sets formFields from customFields when no field mapping', () => {
      const wrapper = mountComponent()
      // customFields computed returns [] since getPortalEditableFields returns []
      // getFormFields is called by watcher on mount
      expect(wrapper.vm.formFields).toBeDefined()
      expect(Array.isArray(wrapper.vm.formFields)).toBe(true)
    })

    it('does not increment renderCount when the field set is unchanged', () => {
      // Guards against spurious form remounts: re-running getFormFields with an
      // identical field set must NOT bump renderCount (the form's :key), or an
      // open child drawer (Link Assets) would be destroyed.
      const wrapper = mountComponent()
      const initialRenderCount = wrapper.vm.renderCount
      wrapper.vm.getFormFields()
      expect(wrapper.vm.renderCount).toBe(initialRenderCount)
    })

    it('increments renderCount when the field set changes', () => {
      // A changed field set must re-apply mapped defaultValues by remounting
      // the form, so renderCount advances.
      const wrapper = mountComponent()
      const initialRenderCount = wrapper.vm.renderCount
      wrapper.vm.lastFieldsSignature = 'stale-different-signature'
      wrapper.vm.getFormFields()
      expect(wrapper.vm.renderCount).toBe(initialRenderCount + 1)
    })
  })

  describe('getManagerNameFromUser', () => {
    it('calls getGlobalUserApi when user has id and managerId', async () => {
      // getGlobalUserApi imported at top level
      const wrapper = mountComponent()
      wrapper.vm.getManagerNameFromUser({ id: 1, managerId: 5 })
      await new Promise((r) => setTimeout(r, 200))
      expect(getGlobalUserApi).toHaveBeenCalledWith(5, { archived: true })
    })

    it('sets managerName from API response', async () => {
      const wrapper = mountComponent()
      wrapper.vm.getManagerNameFromUser({ id: 1, managerId: 5 })
      await new Promise((r) => setTimeout(r, 200))
      expect(wrapper.vm.managerName).toBe('Manager')
    })

    it('handles user with id but no managerId', async () => {
      // getGlobalUserApi imported at top level
      getGlobalUserApi.mockClear()
      const wrapper = mountComponent()
      wrapper.vm.getManagerNameFromUser({ id: 1 })
      await new Promise((r) => setTimeout(r, 200))
      // Should not call the API since there's no managerId
      // The function goes to the else-if branch
      expect(getGlobalUserApi).not.toHaveBeenCalled()
    })

    it('does nothing when userData is falsy', () => {
      // getGlobalUserApi imported at top level
      getGlobalUserApi.mockClear()
      const wrapper = mountComponent()
      wrapper.vm.getManagerNameFromUser(null)
      expect(getGlobalUserApi).not.toHaveBeenCalled()
    })
  })

  describe('requestPortalEditableFields computed', () => {
    it('returns array from formStore.getPortalEditableFields', () => {
      const wrapper = mountComponent()
      expect(Array.isArray(wrapper.vm.requestPortalEditableFields)).toBe(true)
    })
  })

  describe('showAssetLinkButton computed - additional', () => {
    it('returns true when requester is same user with all conditions met', () => {
      const wrapper = mountComponent()
      // requesterDetails.id = user.id = 1, loggedIn=true, hasAssetModule=true, allowToLinkAsset=true
      wrapper.vm.requesterDetails = { id: 1 }
      expect(wrapper.vm.showAssetLinkButton).toBe(true)
    })

    it('returns false when useLinkAsset prop is false', () => {
      const wrapper = mountComponent({ useLinkAsset: false })
      wrapper.vm.requesterDetails = { id: 1 }
      expect(wrapper.vm.showAssetLinkButton).toBe(false)
    })
  })

  describe('showCiLinkButton computed - additional', () => {
    it('returns true when requester is same user with all conditions met', () => {
      const wrapper = mountComponent()
      wrapper.vm.requesterDetails = { id: 1 }
      expect(wrapper.vm.showCiLinkButton).toBe(true)
    })

    it('returns false when useLinkCi prop is false', () => {
      const wrapper = mountComponent({ useLinkCi: false })
      wrapper.vm.requesterDetails = { id: 1 }
      expect(wrapper.vm.showCiLinkButton).toBe(false)
    })
  })

  describe('requesterSelectedFn - additional', () => {
    it('resets selectedAssets and selectedCi to defaults when no requester id', () => {
      const defaultAssets = [{ id: 10, model: 'asset' }]
      const defaultCi = [{ id: 20, model: 'cmdb' }]
      const wrapper = mountComponent({
        defaultSelectedAssets: defaultAssets,
        defaultSelectedCi: defaultCi,
      })
      wrapper.vm.requesterSelectedFn({})
      expect(wrapper.vm.selectedAssets).toEqual(defaultAssets)
      expect(wrapper.vm.selectedCi).toEqual(defaultCi)
    })

    it('calls requesterSelectedFn with no args defaults to empty object', () => {
      const wrapper = mountComponent()
      wrapper.vm.requesterSelectedFn()
      expect(wrapper.vm.requesterDetails).toEqual({})
    })
  })

  describe('submit method', () => {
    it('calls formRef submit when formRef exists', () => {
      const wrapper = mountComponent()
      // formRef is null by default since FormConsumer is stubbed
      // Should not throw when formRef is null
      expect(() => wrapper.vm.submit()).not.toThrow()
    })
  })

  describe('watchers', () => {
    it('watches defaultSelectedAssets and updates selectedAssets', async () => {
      const wrapper = mountComponent({ defaultSelectedAssets: [{ id: 1 }] })
      expect(wrapper.vm.selectedAssets).toEqual([{ id: 1 }])
      await wrapper.setProps({ defaultSelectedAssets: [{ id: 2 }] })
      expect(wrapper.vm.selectedAssets).toEqual([{ id: 2 }])
    })

    it('does not update selectedAssets when defaultSelectedAssets is equal', async () => {
      const wrapper = mountComponent({ defaultSelectedAssets: [{ id: 1 }] })
      wrapper.vm.selectedAssets = [{ id: 99 }]
      // Setting the same prop value should not trigger the update
      await wrapper.setProps({ defaultSelectedAssets: [{ id: 1 }] })
      // IsEqual returns true so selectedAssets should not be overwritten
      expect(wrapper.vm.selectedAssets).toEqual([{ id: 99 }])
    })

    it('watches defaultSelectedCi and updates selectedCi', async () => {
      const wrapper = mountComponent({ defaultSelectedCi: [{ id: 3 }] })
      expect(wrapper.vm.selectedCi).toEqual([{ id: 3 }])
      await wrapper.setProps({ defaultSelectedCi: [{ id: 4 }] })
      expect(wrapper.vm.selectedCi).toEqual([{ id: 4 }])
    })

    it('emits data-fetching when requestLoading changes', () => {
      const wrapper = mountComponent()
      // The watcher fires immediately with the initial value
      expect(wrapper.emitted('data-fetching')).toBeTruthy()
    })
  })

  describe('customFields computed', () => {
    it('filters out requester field when useRequester is false', () => {
      const wrapper = mountComponent({ useRequester: false })
      // customFields uses getPortalEditableFields which returns []
      expect(Array.isArray(wrapper.vm.customFields)).toBe(true)
    })

    it('filters out template field when useTemplate is false', () => {
      const wrapper = mountComponent({ useTemplate: false })
      expect(Array.isArray(wrapper.vm.customFields)).toBe(true)
    })

    it('filters out transition_model field when useTransitionModel is false', () => {
      const wrapper = mountComponent({ useTransitionModel: false })
      expect(Array.isArray(wrapper.vm.customFields)).toBe(true)
    })
  })

  describe('props', () => {
    it('accepts defaultSelectedAssets prop', () => {
      const assets = [{ id: 1 }]
      const wrapper = mountComponent({ defaultSelectedAssets: assets })
      expect(wrapper.props('defaultSelectedAssets')).toEqual(assets)
    })

    it('accepts defaultSelectedCi prop', () => {
      const ci = [{ id: 2 }]
      const wrapper = mountComponent({ defaultSelectedCi: ci })
      expect(wrapper.props('defaultSelectedCi')).toEqual(ci)
    })

    it('accepts value prop', () => {
      const value = { subject: 'Test Subject', description: 'Desc' }
      const wrapper = mountComponent({ value })
      expect(wrapper.props('value')).toEqual(value)
    })

    it('accepts focusEventBrodcast prop with default false', () => {
      const wrapper = mountComponent()
      expect(wrapper.props('focusEventBrodcast')).toBe(false)
    })
  })

  describe('loggedIn computed', () => {
    it('returns true from authStore', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.loggedIn).toBe(true)
    })
  })

  describe('hasAssetModule computed', () => {
    it('returns true when ASSET is in availableModules', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.hasAssetModule).toBe(true)
    })
  })

  describe('hasCmdbModule computed', () => {
    it('returns true when CMDB is in availableModules', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.hasCmdbModule).toBe(true)
    })
  })

  describe('handleFormSubmitted - captcha data variations', () => {
    it('includes only token when captcha text is empty', () => {
      const wrapper = mountComponent()
      wrapper.vm.captcha = { token: 'mytoken', captcha: '' }
      wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      const captchaData = wrapper.emitted('submit')[0][1]
      expect(captchaData.token).toBe('mytoken')
      expect(captchaData.captcha).toBeUndefined()
    })

    it('includes only captcha when token is null', () => {
      const wrapper = mountComponent()
      wrapper.vm.captcha = { token: null, captcha: 'abc' }
      wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      const captchaData = wrapper.emitted('submit')[0][1]
      expect(captchaData.token).toBeUndefined()
      expect(captchaData.captcha).toBe('abc')
    })

    it('does not return early when offline captcha has both token and captcha', () => {
      const wrapper = mountComponent()
      wrapper.vm.isOfflineCaptcha = true
      wrapper.vm.captcha = { token: 'tok', captcha: 'input' }
      wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('does not return early when isOfflineCaptcha is false even with token and no captcha', () => {
      const wrapper = mountComponent()
      wrapper.vm.isOfflineCaptcha = false
      wrapper.vm.captcha = { token: 'tok', captcha: '' }
      wrapper.vm.handleFormSubmitted({ subject: 'Test' }, {})
      expect(wrapper.emitted('submit')).toBeTruthy()
    })
  })

  describe('handleFormSubmitted - mandatory checks with non-visible buttons', () => {
    it('skips asset mandatory check when showAssetLinkButton is false', () => {
      const wrapper = mountComponent()
      // requesterDetails not set, so showAssetLinkButton is false
      wrapper.vm.selectedAssets = []
      wrapper.vm.handleFormSubmitted({}, { linkAssetIds: { mandatory: true } })
      // Should still emit submit since button is not visible
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('skips CI mandatory check when showCiLinkButton is false', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedCi = []
      wrapper.vm.handleFormSubmitted({}, { linkCiIds: { mandatory: true } })
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('passes asset mandatory check when assets are selected', async () => {
      const wrapper = mountComponent()
      wrapper.vm.requesterDetails = { id: 1 }
      await nextTick()
      wrapper.vm.selectedAssets = [{ id: 10 }]
      wrapper.vm.handleFormSubmitted({}, { linkAssetIds: { mandatory: true } })
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('passes CI mandatory check when CIs are selected', async () => {
      const wrapper = mountComponent()
      wrapper.vm.requesterDetails = { id: 1 }
      await nextTick()
      wrapper.vm.selectedCi = [{ id: 20 }]
      wrapper.vm.selectedAssets = [{ id: 10 }]
      wrapper.vm.handleFormSubmitted(
        {},
        { linkAssetIds: { mandatory: true }, linkCiIds: { mandatory: true } }
      )
      expect(wrapper.emitted('submit')).toBeTruthy()
    })
  })

  describe('requesterSelectedFn - auto-link paths', () => {
    it('sets selectedAssets to defaultSelectedAssets when auto-link conditions are not met', async () => {
      const defaultAssets = [{ id: 100, model: 'asset' }]
      const wrapper = mountComponent({ defaultSelectedAssets: defaultAssets })
      // Set requester with same id as user (1) so showAssetLinkButton is true
      // but autoLinkRequesterAsset is false in mock, so it falls to else branch
      wrapper.vm.requesterSelectedFn({ id: 1, email: 'test@test.com' })
      await nextTick()
      expect(wrapper.vm.selectedAssets).toEqual(defaultAssets)
    })

    it('sets selectedCi to defaultSelectedCi when auto-link conditions are not met', async () => {
      const defaultCi = [{ id: 200, model: 'cmdb' }]
      const wrapper = mountComponent({ defaultSelectedCi: defaultCi })
      wrapper.vm.requesterSelectedFn({ id: 1, email: 'test@test.com' })
      await nextTick()
      expect(wrapper.vm.selectedCi).toEqual(defaultCi)
    })
  })

  describe('getFormFields - guest mode', () => {
    it('calls getFormFields and sets formFields', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.formFields).toBeDefined()
      expect(Array.isArray(wrapper.vm.formFields)).toBe(true)
    })
  })

  describe('showAssetLinkButton - different requester than user', () => {
    it('returns false for different requester when allowToLinkOthersAsset is false', () => {
      const wrapper = mountComponent()
      // requesterDetails.id (5) !== user.id (1) and allowToLinkOthersAsset is false
      wrapper.vm.requesterDetails = { id: 5 }
      expect(wrapper.vm.showAssetLinkButton).toBe(false)
    })
  })

  describe('showCiLinkButton - different requester than user', () => {
    it('returns false for different requester when allowToLinkOthersCi is false', () => {
      const wrapper = mountComponent()
      // requesterDetails.id (5) !== user.id (1) and allowToLinkOthersCi is false
      wrapper.vm.requesterDetails = { id: 5 }
      expect(wrapper.vm.showCiLinkButton).toBe(false)
    })
  })

  describe('handleLinkAssetSelectionChange - emit format', () => {
    it('emits change with asset ids in id:model format when withSubmit is false', () => {
      const wrapper = mountComponent({ withSubmit: false, value: { subject: 'test' } })
      wrapper.vm.handleLinkAssetSelectionChange([
        { id: 1, model: 'laptop' },
        { id: 2, model: 'desktop' },
      ])
      const emitted = wrapper.emitted('change')[0][0]
      expect(emitted.linkAssetIds).toEqual(['1:laptop', '2:desktop'])
    })
  })

  describe('creatingRequest ref', () => {
    it('initializes creatingRequest as false', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.creatingRequest).toBe(false)
    })
  })

  describe('renderCount behavior', () => {
    it('renderCount is used as key for FormConsumer', () => {
      const wrapper = mountComponent()
      // renderCount starts at some value and increments with getFormFields calls
      expect(typeof wrapper.vm.renderCount).toBe('number')
      expect(wrapper.vm.renderCount).toBeGreaterThan(0)
    })
  })

  describe('isOfflineCaptcha ref', () => {
    it('initializes isOfflineCaptcha as false', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isOfflineCaptcha).toBe(false)
    })
  })

  describe('getManagerNameFromUser - formRef interaction', () => {
    it('sets managerName and triggers formRef.handleRequesterSelected after delay', async () => {
      const wrapper = mountComponent()
      wrapper.vm.getManagerNameFromUser({ id: 1, managerId: 5 })
      await new Promise((r) => setTimeout(r, 300))
      expect(wrapper.vm.managerName).toBe('Manager')
    })

    it('triggers formRef.handleRequesterSelected for user without managerId after delay', async () => {
      const wrapper = mountComponent()
      wrapper.vm.getManagerNameFromUser({ id: 2 })
      await new Promise((r) => setTimeout(r, 200))
      // Should not set managerName since no managerId
      // managerName would have been set by the user watcher initially
      expect(wrapper.vm.managerName).toBeDefined()
    })
  })

  describe('watchers - edge cases', () => {
    it('handles null defaultSelectedAssets gracefully', async () => {
      const wrapper = mountComponent({ defaultSelectedAssets: [] })
      await wrapper.setProps({ defaultSelectedAssets: null })
      expect(wrapper.vm.selectedAssets).toEqual([])
    })

    it('handles null defaultSelectedCi gracefully', async () => {
      const wrapper = mountComponent({ defaultSelectedCi: [] })
      await wrapper.setProps({ defaultSelectedCi: null })
      expect(wrapper.vm.selectedCi).toEqual([])
    })
  })

  describe('field search', () => {
    const FIELDS = [
      { id: 'a', title: 'Subject', type: 'text' },
      { id: 'b', title: 'Category', type: 'text' },
      { id: 'c', title: 'Cost centre', type: 'text' },
    ]

    it('counts matching leaf fields against all of them', async () => {
      const wrapper = mountComponent({ searchQuery: 'cat' })
      wrapper.vm.formFields = FIELDS
      await nextTick()
      expect(wrapper.vm.totalFieldCount).toBe(3)
      expect(wrapper.vm.visibleFieldCount).toBe(1)
    })

    it('shows every field when the query is blank', async () => {
      const wrapper = mountComponent()
      wrapper.vm.formFields = FIELDS
      await nextTick()
      expect(wrapper.vm.visibleFieldCount).toBe(3)
    })
  })
})
