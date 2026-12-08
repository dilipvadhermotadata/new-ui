import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    organization: { value: { agentActivationCode: 'test-code' } },
  }),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => p),
}))

vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('../helpers/option-map', () => ({
  securityTypeOptions: () => [{ text: 'None', value: 'none' }],
  protocolOptions: () => [{ text: 'SMTP', value: 'smtp' }],
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div />',
    props: ['modelValue', 'label', 'rules', 'placeholder', 'enabledEncryption'],
  },
}))

vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />' },
}))

import { shallowMount, mount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { slotStubs, emitFrom } from '../../__tests__/slot-stubs'
import OutgoingEmailConfigForm from '../outgoing-email-config-form.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'

const defaultProps = {
  oauthUrl: 'https://oauth.example.com/redirect',
  oauthEmailClientUrl: 'https://oauth.example.com/{email_provider}',
  defaultValue: {
    id: null,
    name: '',
    email: '',
    protocol: 'smtp',
    emailProvider: 'other',
    senderName: '',
    replyToEmail: '',
    enabled: true,
    primary: false,
    authenticationNeeded: false,
    emailAuthType: 'basic_auth',
    emailFilter: { allowEmails: [], allowDomains: [], ignoreEmails: [], ignoreDomains: [] },
  },
  processing: false,
  backRoute: { name: 'admin.outgoing-email' },
}

describe('OutgoingEmailConfigForm', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('emailAuthTypeOptions includes basic_auth always', () => {
    const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
    const options = wrapper.vm.emailAuthTypeOptions
    expect(options.some((o) => o.value === 'basic_auth')).toBe(true)
  })

  it('emailAuthTypeOptions includes oauth for all outgoing protocols', () => {
    const props = {
      ...defaultProps,
      defaultValue: { ...defaultProps.defaultValue, protocol: 'mapi' },
    }
    const wrapper = shallowMount(OutgoingEmailConfigForm, { props })
    const options = wrapper.vm.emailAuthTypeOptions
    expect(options.some((o) => o.value === 'oauth')).toBe(true)
  })

  it('handleSubmit emits save with formData when no id', () => {
    const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
    wrapper.vm.handleSubmit()
    expect(wrapper.emitted('save')).toBeTruthy()
  })

  it('clickCopyRedirectURL calls copyToClipboard with oauthUrl', () => {
    const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
    wrapper.vm.clickCopyRedirectURL()
    expect(copyToClipboard).toHaveBeenCalledWith(defaultProps.oauthUrl)
    expect(wrapper.vm.copyRedirectURL).toBe(true)
  })

  describe('handleEnabledChange', () => {
    it('updates formData.enabled', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
      wrapper.vm.$.setupState.handleEnabledChange(false)
      expect(wrapper.vm.$.setupState.formData.enabled).toBe(false)
    })

    it('resetting enabled to false clears primary flag (watcher)', async () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, enabled: true, primary: true },
        },
      })
      wrapper.vm.$.setupState.formData.enabled = false
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.formData.primary).toBe(false)
    })
  })

  describe('handleSubmit branches', () => {
    it('emits save when id is set and emailProvider is other (calls handleUpdate without code → handleEmailProviderChange)', async () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, id: 5, emailProvider: 'other' },
        },
      })
      wrapper.vm.handleSubmit()
      // id is set AND emailProvider === 'other' → falls through to else branch → emits save
      expect(wrapper.emitted('save')).toBeTruthy()
    })

    it('emits save when id is null', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
      wrapper.vm.handleSubmit()
      expect(wrapper.emitted('save')).toBeTruthy()
    })

    it('handleUpdate emits save when code is present', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: {
            ...defaultProps.defaultValue,
            id: 5,
            emailProvider: 'gmail',
            code: 'auth-code',
          },
        },
      })
      wrapper.vm.handleSubmit()
      expect(wrapper.emitted('save')).toBeTruthy()
    })

    it('auto-saves once the OAuth code comes back when code is missing (Save fallback)', async () => {
      // The OAuth popup writes the code to storage; seeding it on open works whether
      // localStorage is jsdom's Storage (where spyOn can't override getItem) or the polyfill.
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {
        localStorage.setItem('app:oauth.code', 'test-oauth-code')
        return { close: vi.fn() }
      })
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, id: 5, emailProvider: 'outlook' },
        },
      })
      wrapper.vm.handleSubmit()
      // handleSubmit fires startOauthSignIn without awaiting it, so the
      // getCode() -> emit('save') chain resolves over several microtasks.
      await vi.waitFor(() => expect(wrapper.emitted('save')).toBeTruthy())
      expect(wrapper.emitted('save')[0][0].code).toBe('test-oauth-code')
      openSpy.mockRestore()
    })
  })

  describe('handleChange', () => {
    it('selects provider without opening OAuth (deferred to save) and defaults protocol', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
      wrapper.vm.$.setupState.handleChange({ emailProvider: 'outlook' })
      expect(wrapper.vm.$.setupState.formData.emailProvider).toBe('outlook')
      expect(wrapper.vm.$.setupState.formData.protocol).toBe('smtp')
      expect(wrapper.vm.$.setupState.formData.emailAuthType).toBe(null)
    })

    it('sets basic_auth when other provider is selected', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, name: 'A', email: 'a@b', protocol: 'smtp' },
        },
      })
      wrapper.vm.$.setupState.handleChange({ emailProvider: 'other' })
      expect(wrapper.vm.$.setupState.formData.emailProvider).toBe('other')
      expect(wrapper.vm.$.setupState.formData.emailAuthType).toBe('basic_auth')
    })
  })

  describe('handleProviderChange (Microsoft click starts OAuth immediately)', () => {
    it('falls back to other provider when required fields are missing and validation fails', async () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
      wrapper.vm.$.setupState.outgoingFormRef = {
        validate: vi.fn().mockRejectedValue(new Error('invalid')),
      }
      await wrapper.vm.$.setupState.handleProviderChange('outlook')
      expect(wrapper.vm.$.setupState.formData.emailProvider).toBe('other')
    })

    it('still opens the OAuth popup when validation fails but name/email are already filled', async () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('test-oauth-code')
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, name: 'A', email: 'a@b.com' },
        },
      })
      wrapper.vm.$.setupState.outgoingFormRef = {
        validate: vi.fn().mockRejectedValue(new Error('invalid')),
      }
      await wrapper.vm.$.setupState.handleProviderChange('outlook')
      expect(openSpy).toHaveBeenCalled()
      openSpy.mockRestore()
      getItemSpy.mockRestore()
    })

    it('opens the OAuth popup immediately on click when the form validates', async () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('test-oauth-code')
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: {
            ...defaultProps.defaultValue,
            name: 'A',
            email: 'a@b.com',
            protocol: 'smtp',
          },
        },
      })
      wrapper.vm.$.setupState.outgoingFormRef = { validate: vi.fn().mockResolvedValue(true) }
      await wrapper.vm.$.setupState.handleProviderChange('outlook')
      expect(openSpy).toHaveBeenCalled()
      expect(openSpy.mock.calls[0][0]).toContain('protocol=smtp')
      openSpy.mockRestore()
      getItemSpy.mockRestore()
    })
  })

  it('emailAuthTypeOptions includes oauth when protocol is not pop3', () => {
    const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
    expect(wrapper.vm.emailAuthTypeOptions.some((o) => o.value === 'oauth')).toBe(true)
  })

  describe('email connection type field placement', () => {
    it('renders below Protocol (in Connection Method) whenever protocol is mapi, regardless of emailProvider', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: {
            ...defaultProps.defaultValue,
            protocol: 'mapi',
            emailProvider: 'outlook',
          },
        },
      })
      expect(wrapper.find('#email-connection-type-input').exists()).toBe(true)
    })

    it('does not render when protocol is not mapi', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, protocol: 'smtp', emailProvider: 'other' },
        },
      })
      expect(wrapper.find('#email-connection-type-input').exists()).toBe(false)
    })

    it('Server Connection fields (server-input) only render for emailProvider other, independent of protocol', () => {
      const mapiOutlook = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: {
            ...defaultProps.defaultValue,
            protocol: 'mapi',
            emailProvider: 'outlook',
          },
        },
      })
      expect(mapiOutlook.find('#server-input').exists()).toBe(false)

      const mapiOther = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, protocol: 'mapi', emailProvider: 'other' },
        },
      })
      expect(mapiOther.find('#server-input').exists()).toBe(true)
      // port/security-type are SMTP-only concepts, hidden for mapi
      expect(mapiOther.find('#port-input').exists()).toBe(false)
      expect(mapiOther.find('#security-type-picker').exists()).toBe(false)
    })
  })

  it('emailConnectionTypeOptions offers Microsoft Graph API and Exchange Web Services', () => {
    const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
    const values = wrapper.vm.$.setupState.emailConnectionTypeOptions.map((o) => o.value)
    expect(values).toEqual(['graph', 'ews'])
  })

  it('defaults mapiConnectType to graph when switching to mapi', async () => {
    const wrapper = shallowMount(OutgoingEmailConfigForm, { props: defaultProps })
    wrapper.vm.$.setupState.formData.protocol = 'mapi'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.formData.mapiConnectType).toBe('graph')
  })

  // Microsoft doesn't allow Basic Auth on Graph API
  describe('MAPI + Graph API forces OAuth', () => {
    const mountWith = (overrides) =>
      shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, ...overrides },
        },
      })

    it('shows basic_auth disabled and oauth enabled', () => {
      const wrapper = mountWith({ protocol: 'mapi', mapiConnectType: 'graph' })
      const options = wrapper.vm.emailAuthTypeOptions
      expect(options.map((o) => o.value)).toEqual(['basic_auth', 'oauth'])
      expect(options.find((o) => o.value === 'basic_auth').disabled).toBe(true)
    })

    it('keeps basic_auth enabled for MAPI + EWS', () => {
      const wrapper = mountWith({ protocol: 'mapi', mapiConnectType: 'ews' })
      const options = wrapper.vm.emailAuthTypeOptions
      expect(options.find((o) => o.value === 'basic_auth').disabled).toBe(false)
    })

    it('overrides a saved basic_auth selection on mount', () => {
      const wrapper = mountWith({
        id: 5,
        protocol: 'mapi',
        mapiConnectType: 'graph',
        authenticationNeeded: true,
        emailAuthType: 'basic_auth',
      })
      expect(wrapper.vm.$.setupState.formData.emailAuthType).toBe('oauth')
    })

    it('switches emailAuthType to oauth when protocol changes to mapi', async () => {
      const wrapper = mountWith({ protocol: 'smtp', emailAuthType: 'basic_auth' })
      wrapper.vm.$.setupState.formData.protocol = 'mapi'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.formData.mapiConnectType).toBe('graph')
      expect(wrapper.vm.$.setupState.formData.emailAuthType).toBe('oauth')
    })

    it('re-enables basic_auth when connect type switches to ews', async () => {
      const wrapper = mountWith({ protocol: 'mapi', mapiConnectType: 'graph' })
      const basicAuth = () => wrapper.vm.emailAuthTypeOptions.find((o) => o.value === 'basic_auth')
      expect(basicAuth().disabled).toBe(true)
      wrapper.vm.$.setupState.formData.mapiConnectType = 'ews'
      await wrapper.vm.$nextTick()
      expect(basicAuth().disabled).toBe(false)
      // already-forced oauth stays selected — user can now pick basic_auth
      expect(wrapper.vm.$.setupState.formData.emailAuthType).toBe('oauth')
    })
  })

  describe('mapiConnectType change confirmation', () => {
    it('opens confirm modal when id exists, mapiConnectType changed, and no code', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: {
            ...defaultProps.defaultValue,
            id: 5,
            emailProvider: 'outlook',
            protocol: 'mapi',
            mapiConnectType: 'graph',
          },
        },
      })
      wrapper.vm.$.setupState.formData.mapiConnectType = 'ews'
      wrapper.vm.handleSubmit()
      expect(wrapper.vm.$.setupState.showConfirmModal).toBe(true)
    })

    it('handleConfirmSubmit closes modal and proceeds', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, id: 5, emailProvider: 'other' },
        },
      })
      wrapper.vm.$.setupState.showConfirmModal = true
      wrapper.vm.$.setupState.handleConfirmSubmit()
      expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
      expect(wrapper.emitted('save')).toBeTruthy()
    })

    it('does not open confirm modal when mapiConnectType is unchanged', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: {
            ...defaultProps.defaultValue,
            id: 5,
            emailProvider: 'other',
            protocol: 'mapi',
            mapiConnectType: 'graph',
          },
        },
      })
      wrapper.vm.handleSubmit()
      expect(wrapper.vm.$.setupState.showConfirmModal).toBe(false)
      expect(wrapper.emitted('save')).toBeTruthy()
    })
  })

  describe('startOauthSignIn protocol param', () => {
    let openSpy
    let getItemSpy
    let removeItemSpy

    beforeEach(() => {
      openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      // Resolve getCode() immediately so its 2s poll loop never schedules a timer
      getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('test-oauth-code')
      removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {})
    })

    afterEach(() => {
      openSpy.mockRestore()
      getItemSpy.mockRestore()
      removeItemSpy.mockRestore()
    })

    it('sends mapi_graph when protocol is mapi and mapiConnectType is graph', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: {
            ...defaultProps.defaultValue,
            emailProvider: 'outlook',
            protocol: 'mapi',
            mapiConnectType: 'graph',
          },
        },
      })
      wrapper.vm.$.setupState.startOauthSignIn()
      expect(openSpy).toHaveBeenCalledWith(expect.stringContaining('protocol=mapi_graph'), '_blank')
    })

    it('sends mapi (not mapi_graph) when mapiConnectType is ews', () => {
      const wrapper = shallowMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: {
            ...defaultProps.defaultValue,
            emailProvider: 'outlook',
            protocol: 'mapi',
            mapiConnectType: 'ews',
          },
        },
      })
      wrapper.vm.$.setupState.startOauthSignIn()
      expect(openSpy).toHaveBeenCalledWith(expect.stringContaining('protocol=mapi'), '_blank')
      expect(openSpy).not.toHaveBeenCalledWith(
        expect.stringContaining('protocol=mapi_graph'),
        '_blank'
      )
    })
  })
})

describe('OutgoingEmailConfigForm — client secret encryption', () => {
  const mountForm = (overrides) =>
    mount(OutgoingEmailConfigForm, {
      props: {
        ...defaultProps,
        defaultValue: {
          ...defaultProps.defaultValue,
          authenticationNeeded: true,
          emailAuthType: 'oauth',
          ...overrides,
        },
      },
    })

  const findById = (wrapper, id) =>
    wrapper.findAllComponents({ name: 'PasswordInput' }).find((c) => c.attributes('id') === id)

  it('sends the OAuth client secret as plaintext', () => {
    const field = findById(mountForm(), 'client-secret-id-input')
    expect(field).toBeDefined()
    expect(field.props('enabledEncryption')).toBe(false)
  })

  it('keeps encryption on for the SMTP password', () => {
    const field = findById(mountForm({ emailAuthType: 'basic_auth' }), 'field-password-input')
    expect(field).toBeDefined()
    expect(field.props('enabledEncryption')).not.toBe(false)
  })

  it('hides the client secret when protocol is imap', () => {
    expect(findById(mountForm({ protocol: 'imap' }), 'client-secret-id-input')).toBeUndefined()
  })
})

describe('OutgoingEmailConfigForm — Allow / Ignore filters', () => {
  // Same pre-existing constraint as the incoming suite: mounts render to comment
  // nodes, so assertions go through setupState. The submit guard is observed via
  // showConfirmModal, which an un-blocked handleSubmit() opens when the config has
  // an id and a changed mapiConnectType.
  const mountForm = (emailFilter) =>
    shallowMount(OutgoingEmailConfigForm, {
      props: {
        ...defaultProps,
        defaultValue: {
          ...defaultProps.defaultValue,
          id: 1,
          mapiConnectType: 'graph',
          ...(emailFilter ? { emailFilter } : {}),
        },
      },
    })

  const submit = (wrapper) => {
    const state = wrapper.vm.$.setupState
    state.formData.mapiConnectType = 'ews'
    state.handleSubmit()
    return state.showConfirmModal
  }

  const emptyFilter = () => ({
    allowEmails: [],
    allowDomains: [],
    ignoreEmails: [],
    ignoreDomains: [],
  })

  it('drops the filter-type radio options', () => {
    expect(mountForm().vm.$.setupState.filterTypeOptions).toBeUndefined()
  })

  // AC-2: Subject Keywords are Ignore-only AND incoming-only.
  it('binds only the four Allow/Ignore fields — no keywords', () => {
    const { formData } = mountForm().vm.$.setupState
    expect(Object.keys(formData.emailFilter)).toEqual([
      'allowEmails',
      'allowDomains',
      'ignoreEmails',
      'ignoreDomains',
    ])
    expect(formData.emailFilter).not.toHaveProperty('ignoreKeywords')
    expect(formData.emailFilter).not.toHaveProperty('filterType')
  })

  it.each([
    ['email', { allowEmails: ['a@x.com'], ignoreEmails: ['a@x.com'] }],
    ['domain', { allowDomains: ['x.com'], ignoreDomains: ['x.com'] }],
    [
      'case- and whitespace-insensitive email',
      { allowEmails: [' A@X.com '], ignoreEmails: ['a@x.com'] },
    ],
  ])('blocks submit on a duplicate %s across Allow and Ignore', (_label, overrides) => {
    const wrapper = mountForm({ ...emptyFilter(), ...overrides })
    expect(wrapper.vm.$.setupState.hasFilterConflict).toBe(true)
    expect(submit(wrapper)).toBe(false)
  })

  it('allows an ignored email inside an allowed domain', () => {
    const wrapper = mountForm({
      ...emptyFilter(),
      allowDomains: ['waghbakri.com'],
      ignoreEmails: ['cxo@waghbakri.com'],
    })
    const state = wrapper.vm.$.setupState
    expect(state.hasFilterConflict).toBe(false)
    expect(submit(wrapper)).toBe(true)
  })

  it('submits when both sections are empty', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.hasFilterConflict).toBe(false)
    expect(submit(wrapper)).toBe(true)
  })

  describe('rendered form model bindings', () => {
    const names = [
      'EmailFilterRulesFields',
      'FlotoConfirmModal',
      'FlotoDropdownPicker',
      'FlotoFixedView',
      'FlotoForm',
      'FlotoFormItem',
      'FlotoLink',
      'FlotoPageHeader',
      'FlotoScrollView',
      'MButton',
      'MCol',
      'MIcon',
      'MInput',
      'MRadioGroup',
      'MRow',
      'MSwitch',
      'MTooltip',
      'PasswordInput',
      'ProxyServerPicker',
      'RadioCard',
      'SectionCard',
      'SettingRow',
    ]
    const mountFull = async (overrides = {}) => {
      const wrapper = fullMount(OutgoingEmailConfigForm, {
        props: {
          ...defaultProps,
          defaultValue: { ...defaultProps.defaultValue, ...overrides },
        },
        global: { stubs: slotStubs(names) },
      })
      await flushPromises()
      return wrapper
    }
    const fd = (w) => w.vm.$.setupState.formData

    it('writes server and sender fields into formData', async () => {
      const w = await mountFull({ emailProvider: 'other', authenticationNeeded: true })
      const table = [
        ['#name-input', 'name'],
        ['#email-input', 'email'],
        ['#sender-name-input', 'senderName'],
        ['#server-input', 'server'],
        ['#port-input', 'port'],
        ['#reply-to-email-input', 'replyToEmail'],
        ['#user-input', 'userName'],
        ['#field-password-input', 'password'],
        [['ProxyServerPicker', 0], 'proxyConfigId'],
        [['MRadioGroup', 0], 'protocol'],
        [['FlotoDropdownPicker', 0], 'securityType'],
        [['EmailFilterRulesFields', 0], 'emailFilter'],
      ]
      for (const [finder, field] of table) {
        const value = field === 'emailFilter' ? { allowEmails: ['a@b.c'] } : `v-${field}`
        await emitFrom(w, finder, 'update:modelValue', value)
        expect(fd(w)[field], field).toEqual(value)
      }
    })

    it('writes oauth fields into formData', async () => {
      const w = await mountFull({
        emailProvider: 'other',
        authenticationNeeded: true,
        emailAuthType: 'oauth',
      })
      const table = [
        ['#scope-input', 'scope'],
        ['#client-id-input', 'clientId'],
        ['#client-secret-id-input', 'clientSecret'],
        ['#auth-url', 'authUrl'],
        ['#token-url', 'tokenUrl'],
      ]
      for (const [finder, field] of table) {
        await emitFrom(w, finder, 'update:modelValue', `v-${field}`)
        expect(fd(w)[field], field).toBe(`v-${field}`)
      }
      await w.find('.cursor-pointer').trigger('click')
      expect(copyToClipboard).toHaveBeenCalledWith(defaultProps.oauthUrl)
      await w.find('.cursor-pointer').trigger('mouseleave')
      expect(w.vm.$.setupState.copyRedirectURL).toBe(false)
    })

    it('toggles switches and switches provider and mapi connection type', async () => {
      const w = await mountFull({
        protocol: 'mapi',
        mapiConnectType: 'ews',
        emailProvider: 'other',
        authenticationNeeded: false,
      })
      await emitFrom(w, '#authentication-switch', 'change', true)
      expect(fd(w).authenticationNeeded).toBe(true)
      await emitFrom(w, '#enabled-switch', 'change', false)
      expect(fd(w).enabled).toBe(false)
      await emitFrom(w, '#primary-switch', 'change', true)
      expect(fd(w).primary).toBe(true)
      await emitFrom(w, ['MRadioGroup', 1], 'update:modelValue', 'graph')
      await w.vm.$nextTick()
      expect(fd(w).emailAuthType).toBe('oauth')
      await emitFrom(w, ['RadioCard', 0], 'update:modelValue', 'other')
      expect(fd(w).emailProvider).toBe('other')
    })

    it('recomputes the port when security type changes', async () => {
      const w = await mountFull({ protocol: 'smtp', securityType: 'tls' })
      const before = fd(w).port
      await emitFrom(w, ['FlotoDropdownPicker', 0], 'update:modelValue', 'ssl')
      await w.vm.$nextTick()
      expect(fd(w).port).not.toBe(before)
    })

    it('submits through the header button and the form event', async () => {
      const w = await mountFull()
      await emitFrom(w, ['FlotoForm', 0], 'submit')
      expect(w.emitted('save')).toHaveLength(1)
      const submitSpy = vi.fn()
      w.vm.$.setupState.outgoingFormRef = { submit: submitSpy }
      await w.find('#create-update-sla-btn').trigger('click')
      expect(submitSpy).toHaveBeenCalledTimes(1)
    })

    it('shows the confirm modal and handles confirm and cancel', async () => {
      const w = await mountFull({ id: 5, mapiConnectType: 'graph' })
      fd(w).mapiConnectType = 'ews'
      await emitFrom(w, ['FlotoForm', 0], 'submit')
      expect(w.vm.$.setupState.showConfirmModal).toBe(true)
      await emitFrom(w, ['FlotoConfirmModal', 0], 'cancel')
      expect(w.vm.$.setupState.showConfirmModal).toBe(false)
      w.vm.$.setupState.showConfirmModal = true
      await emitFrom(w, ['FlotoConfirmModal', 0], 'confirm')
      expect(w.vm.$.setupState.showConfirmModal).toBe(false)
      expect(w.emitted('save')).toHaveLength(1)
    })
  })
})
