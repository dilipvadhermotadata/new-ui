import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
  })),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: vi.fn(() => ({
    organization: { value: { agentActivationCode: 'test-code' } },
  })),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: vi.fn(() => ({
    enableMsp: { value: false },
  })),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `encrypted-${v}`),
}))

vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div />',
    props: ['modelValue', 'label', 'rules', 'placeholder', 'enabledEncryption'],
  },
}))

vi.mock('@components/data-picker/outgoing-mail-picker.vue', () => ({
  default: { name: 'OutgoingMailPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />', props: ['modelValue'] },
}))

import { h } from 'vue'
import { shallowMount, mount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { slotStubs, emitFrom } from '../../__tests__/slot-stubs'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import { createPinia, setActivePinia } from 'pinia'
import IncomingEmailConfigForm from '../incoming-email-config-form.vue'

const makeDefaultValue = (overrides = {}) => ({
  name: 'Test Config',
  email: 'test@example.com',
  protocol: 'imap',
  emailProvider: 'other',
  emailAuthType: 'basic_auth',
  enabled: true,
  primary: false,
  enableOutgoingMail: false,
  emailFilter: {
    allowEmails: [],
    allowDomains: [],
    ignoreEmails: [],
    ignoreDomains: [],
    ignoreKeywords: [],
  },
  ...overrides,
})

const validate = vi.fn()
const formSubmit = vi.fn()

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  validate.mockReset().mockResolvedValue(true)
})

// Exposes validate/submit like the real FlotoForm so the component's template ref works.
const FlotoFormStub = {
  name: 'FlotoForm',
  inheritAttrs: false,
  emits: ['submit'],
  setup(_, { slots, attrs, expose }) {
    expose({ validate: (...a) => validate(...a), submit: (...a) => formSubmit(...a) })
    return () => h('div', attrs, slots.default?.())
  },
}

const stubNames = [
  'CompanyPicker',
  'EmailFilterRulesFields',
  'FlotoCategoryPicker',
  'FlotoConfirmModal',
  'FlotoDropdownPicker',
  'FlotoFixedView',
  'FlotoFormItem',
  'FlotoLink',
  'FlotoPageHeader',
  'FlotoScrollView',
  'FlotoTechnicianGroupPicker',
  'MButton',
  'MCol',
  'MIcon',
  'MInput',
  'MRadioGroup',
  'MRow',
  'MSwitch',
  'MTooltip',
  'OutgoingMailPicker',
  'PasswordInput',
  'ProxyServerPicker',
  'RadioCard',
  'SectionCard',
  'SettingRow',
]

const mountFull = async (overrides = {}) => {
  const wrapper = fullMount(IncomingEmailConfigForm, {
    props: {
      oauthUrl: 'https://app.example.com/oauth/callback',
      oauthEmailClientUrl: 'https://oauth.example.com',
      defaultValue: makeDefaultValue(overrides),
      processing: false,
      backRoute: { name: 'email-server-config' },
    },
    global: { stubs: { ...slotStubs(stubNames), FlotoForm: FlotoFormStub } },
  })
  await flushPromises()
  return wrapper
}

const submitPayload = async (w) => {
  await emitFrom(w, ['FlotoForm', 0], 'submit')
  return w.emitted('save')?.at(-1)?.[0]
}

const modalOpen = (w) => w.findComponent({ name: 'FlotoConfirmModal' }).props('open')

describe('IncomingEmailConfigForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(IncomingEmailConfigForm, {
      props: {
        oauthUrl: 'https://app.example.com/oauth/callback',
        oauthEmailClientUrl: 'https://oauth.example.com',
        defaultValue: makeDefaultValue(),
        processing: false,
        backRoute: { name: 'email-server-config' },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('protocolOptions includes imap and mapi always', () => {
    const wrapper = shallowMount(IncomingEmailConfigForm, {
      props: {
        oauthUrl: 'https://app.example.com/oauth/callback',
        oauthEmailClientUrl: 'https://oauth.example.com',
        defaultValue: makeDefaultValue(),
        processing: false,
        backRoute: { name: 'email-server-config' },
      },
    })
    const keys = wrapper.vm.protocolOptions.map((o) => o.key)
    expect(keys).toContain('imap')
    expect(keys).toContain('mapi')
  })

  it('protocolOptions always includes pop3 (Microsoft-only restriction lives in providerOptions)', () => {
    const wrapper = shallowMount(IncomingEmailConfigForm, {
      props: {
        oauthUrl: 'https://app.example.com/oauth/callback',
        oauthEmailClientUrl: 'https://oauth.example.com',
        defaultValue: makeDefaultValue(),
        processing: false,
        backRoute: { name: 'email-server-config' },
      },
    })
    const keys = wrapper.vm.protocolOptions.map((o) => o.key)
    expect(keys).toContain('pop3')
  })

  describe('email connection type field placement', () => {
    it('renders below Protocol (in Connection Method) whenever protocol is mapi, regardless of emailProvider', () => {
      const wrapper = shallowMount(IncomingEmailConfigForm, {
        props: {
          oauthUrl: 'https://app.example.com/oauth/callback',
          oauthEmailClientUrl: 'https://oauth.example.com',
          defaultValue: makeDefaultValue({ protocol: 'mapi', emailProvider: 'outlook' }),
          processing: false,
          backRoute: { name: 'email-server-config' },
        },
      })
      expect(wrapper.find('#email-connection-type-input').exists()).toBe(true)
    })

    it('does not render when protocol is not mapi', () => {
      const wrapper = shallowMount(IncomingEmailConfigForm, {
        props: {
          oauthUrl: 'https://app.example.com/oauth/callback',
          oauthEmailClientUrl: 'https://oauth.example.com',
          defaultValue: makeDefaultValue({ protocol: 'imap', emailProvider: 'other' }),
          processing: false,
          backRoute: { name: 'email-server-config' },
        },
      })
      expect(wrapper.find('#email-connection-type-input').exists()).toBe(false)
    })

    it('Server Connection fields (server-input) only render for emailProvider other, independent of protocol', () => {
      const mapiOutlook = shallowMount(IncomingEmailConfigForm, {
        props: {
          oauthUrl: 'https://app.example.com/oauth/callback',
          oauthEmailClientUrl: 'https://oauth.example.com',
          defaultValue: makeDefaultValue({ protocol: 'mapi', emailProvider: 'outlook' }),
          processing: false,
          backRoute: { name: 'email-server-config' },
        },
      })
      expect(mapiOutlook.find('#server-input').exists()).toBe(false)

      const mapiOther = shallowMount(IncomingEmailConfigForm, {
        props: {
          oauthUrl: 'https://app.example.com/oauth/callback',
          oauthEmailClientUrl: 'https://oauth.example.com',
          defaultValue: makeDefaultValue({ protocol: 'mapi', emailProvider: 'other' }),
          processing: false,
          backRoute: { name: 'email-server-config' },
        },
      })
      expect(mapiOther.find('#server-input').exists()).toBe(true)
      expect(mapiOther.find('#port-input').exists()).toBe(false)
      expect(mapiOther.find('#security-type-picker').exists()).toBe(false)
    })
  })

  describe('providerOptions', () => {
    it('includes the Microsoft card when protocol is not pop3', () => {
      const wrapper = shallowMount(IncomingEmailConfigForm, {
        props: {
          oauthUrl: 'https://app.example.com/oauth/callback',
          oauthEmailClientUrl: 'https://oauth.example.com',
          defaultValue: makeDefaultValue({ protocol: 'imap' }),
          processing: false,
          backRoute: { name: 'email-server-config' },
        },
      })
      expect(wrapper.vm.providerOptions.map((o) => o.key)).toContain('outlook')
    })

    it('hides the Microsoft card when protocol is pop3 (Microsoft does not support POP3)', () => {
      const wrapper = shallowMount(IncomingEmailConfigForm, {
        props: {
          oauthUrl: 'https://app.example.com/oauth/callback',
          oauthEmailClientUrl: 'https://oauth.example.com',
          defaultValue: makeDefaultValue({ protocol: 'pop3' }),
          processing: false,
          backRoute: { name: 'email-server-config' },
        },
      })
      expect(wrapper.vm.providerOptions.map((o) => o.key)).not.toContain('outlook')
    })
  })

  it('emailAuthTypeOptions disables oauth for pop3 protocol', () => {
    const wrapper = shallowMount(IncomingEmailConfigForm, {
      props: {
        oauthUrl: 'https://app.example.com/oauth/callback',
        oauthEmailClientUrl: 'https://oauth.example.com',
        defaultValue: makeDefaultValue({ protocol: 'pop3' }),
        processing: false,
        backRoute: { name: 'email-server-config' },
      },
    })
    const options = wrapper.vm.emailAuthTypeOptions
    expect(options.some((o) => o.value === 'basic_auth')).toBe(true)
    expect(options.find((o) => o.value === 'oauth').disabled).toBe(true)
  })

  it('emailAuthTypeOptions includes oauth when protocol is imap', () => {
    const wrapper = shallowMount(IncomingEmailConfigForm, {
      props: {
        oauthUrl: 'https://app.example.com/oauth/callback',
        oauthEmailClientUrl: 'https://oauth.example.com',
        defaultValue: makeDefaultValue({ protocol: 'imap' }),
        processing: false,
        backRoute: { name: 'email-server-config' },
      },
    })
    const values = wrapper.vm.emailAuthTypeOptions.map((o) => o.value)
    expect(values).toContain('oauth')
  })

  describe('provider selection', () => {
    it('sets emailAuthType to basic_auth when the other provider is picked', async () => {
      const w = await mountFull({ emailProvider: 'other', emailAuthType: 'oauth' })
      await emitFrom(w, ['RadioCard', 0], 'update:modelValue', 'other')
      expect((await submitPayload(w)).emailAuthType).toBe('basic_auth')
    })
  })

  describe('handleSubmit / proceedWithSubmit branches', () => {
    it('emits save directly when no id (create flow)', async () => {
      const w = await mountFull()
      await submitPayload(w)
      expect(w.emitted('save')).toHaveLength(1)
    })

    it('emits save when id exists and emailProvider is other', async () => {
      const w = await mountFull({ id: 5, emailProvider: 'other' })
      await submitPayload(w)
      expect(w.emitted('save')).toHaveLength(1)
    })

    it('opens confirm modal when id exists, mapiConnectType changed, and no code', async () => {
      const w = await mountFull({
        id: 5,
        emailProvider: 'gmail',
        protocol: 'mapi',
        mapiConnectType: 'graph',
      })
      await emitFrom(w, ['MRadioGroup', 1], 'update:modelValue', 'ews')
      await submitPayload(w)
      expect(modalOpen(w)).toBe(true)
      expect(w.emitted('save')).toBeUndefined()
    })

    it('confirming the modal closes it and proceeds to save', async () => {
      const w = await mountFull({
        id: 5,
        emailProvider: 'other',
        protocol: 'mapi',
        mapiConnectType: 'graph',
      })
      await emitFrom(w, ['MRadioGroup', 1], 'update:modelValue', 'ews')
      await submitPayload(w)
      expect(modalOpen(w)).toBe(true)
      await emitFrom(w, ['FlotoConfirmModal', 0], 'confirm')
      expect(modalOpen(w)).toBe(false)
      expect(w.emitted('save')).toHaveLength(1)
    })

    it('emits save when code is present for a non-other provider', async () => {
      const w = await mountFull({ id: 5, emailProvider: 'gmail', code: 'auth-code' })
      await submitPayload(w)
      expect(w.emitted('save')[0][0].code).toBe('auth-code')
    })

    it('auto-saves once the OAuth code comes back when code is missing (Save fallback)', async () => {
      // The OAuth popup writes the code to storage; seeding it on open works whether
      // localStorage is jsdom's Storage (where spyOn can't override getItem) or the polyfill.
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {
        localStorage.setItem('app:oauth.code', 'test-oauth-code')
        return { close: vi.fn() }
      })
      const w = await mountFull({ id: 5, emailProvider: 'outlook' })
      await emitFrom(w, ['FlotoForm', 0], 'submit')
      // startOauthSignIn is not awaited, so the getCode() -> emit('save') chain
      // resolves over several microtasks.
      await vi.waitFor(() => expect(w.emitted('save')).toBeTruthy())
      expect(w.emitted('save')[0][0].code).toBe('test-oauth-code')
      openSpy.mockRestore()
    })
  })

  describe('copy redirect url', () => {
    it('copies the oauth url and shows the copied hint', async () => {
      const w = await mountFull({ emailProvider: 'other', emailAuthType: 'oauth' })
      expect(w.text()).toContain('click_to_copy')
      await w.find('.cursor-pointer').trigger('click')
      expect(copyToClipboard).toHaveBeenCalledWith('https://app.example.com/oauth/callback')
      expect(w.text()).toContain('copied')
      expect(w.text()).not.toContain('click_to_copy')
    })
  })

  describe('provider and protocol changes', () => {
    it('selects Microsoft, defaults protocol and starts OAuth', async () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {
        localStorage.setItem('app:oauth.code', 'oauth-code')
        return { close: vi.fn() }
      })
      const w = await mountFull({ protocol: undefined, emailProvider: 'other' })
      validate.mockRejectedValue(new Error('invalid'))
      await emitFrom(w, ['RadioCard', 0], 'update:modelValue', 'outlook')
      await vi.waitFor(() => expect(openSpy).toHaveBeenCalled())
      await flushPromises()
      const payload = await submitPayload(w)
      expect(payload).toMatchObject({
        emailProvider: 'outlook',
        protocol: 'imap',
        emailAuthType: null,
        code: 'oauth-code',
      })
      openSpy.mockRestore()
    })

    it('clears a stale Outlook selection when protocol switches to pop3', async () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('new-code')
      const w = await mountFull({ emailProvider: 'outlook', protocol: 'imap', code: 'abc' })
      await emitFrom(w, ['MRadioGroup', 0], 'update:modelValue', 'pop3')
      expect(w.findComponent({ name: 'RadioCard' }).props('modelValue')).toBeUndefined()
      // a surviving 'abc' would be saved as-is; a cleared code forces a fresh OAuth round
      await emitFrom(w, ['FlotoForm', 0], 'submit')
      await vi.waitFor(() => expect(w.emitted('save')).toBeTruthy())
      expect(openSpy).toHaveBeenCalled()
      expect(w.emitted('save')[0][0].code).toBe('new-code')
      openSpy.mockRestore()
      getItemSpy.mockRestore()
    })
  })

  describe('handleProviderChange (Microsoft click starts OAuth immediately)', () => {
    it('falls back to other provider when required fields are missing and validation fails', async () => {
      const w = await mountFull({ name: undefined, email: undefined })
      validate.mockRejectedValue(new Error('invalid'))
      await emitFrom(w, ['RadioCard', 0], 'update:modelValue', 'outlook')
      await flushPromises()
      expect(w.findComponent({ name: 'RadioCard' }).props('modelValue')).toBe('other')
    })

    it('still opens the OAuth popup when validation fails but name/email are already filled', async () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('test-oauth-code')
      const w = await mountFull({ name: 'A', email: 'a@b.com' })
      validate.mockRejectedValue(new Error('invalid'))
      await emitFrom(w, ['RadioCard', 0], 'update:modelValue', 'outlook')
      await flushPromises()
      expect(openSpy).toHaveBeenCalled()
      openSpy.mockRestore()
      getItemSpy.mockRestore()
    })

    it('opens the OAuth popup immediately on click when the form validates', async () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('test-oauth-code')
      const w = await mountFull({ name: 'A', email: 'a@b.com', protocol: 'imap' })
      await emitFrom(w, ['RadioCard', 0], 'update:modelValue', 'outlook')
      await flushPromises()
      expect(validate).toHaveBeenCalledTimes(1)
      expect(openSpy).toHaveBeenCalled()
      expect(openSpy.mock.calls[0][0]).toContain('protocol=imap')
      openSpy.mockRestore()
      getItemSpy.mockRestore()
    })

    it('does not open a popup for the other provider', async () => {
      const openSpy = vi.spyOn(window, 'open')
      const w = await mountFull()
      await emitFrom(w, ['RadioCard', 0], 'update:modelValue', 'other')
      await flushPromises()
      expect(openSpy).not.toHaveBeenCalled()
      expect(w.findComponent({ name: 'RadioCard' }).props('modelValue')).toBe('other')
      openSpy.mockRestore()
    })
  })

  it('defaults mapiConnectType to graph when switching to mapi (no license gating)', async () => {
    const w = await mountFull({ protocol: 'imap' })
    await emitFrom(w, ['MRadioGroup', 0], 'update:modelValue', 'mapi')
    expect((await submitPayload(w)).mapiConnectType).toBe('graph')
  })

  it('enabled=false in watcher clears primary flag', async () => {
    const w = await mountFull({ enabled: true, primary: true })
    await emitFrom(w, '#enabled-switch', 'change', false)
    expect((await submitPayload(w)).primary).toBe(false)
  })

  describe('enabled toggle drives emailToTicketBehaviour', () => {
    const behaviour = async (w) => (await submitPayload(w)).emailToTicketBehaviour

    it('keeps a saved replies_only on mount (no immediate override)', async () => {
      const w = await mountFull({ id: 5, enabled: true, emailToTicketBehaviour: 'replies_only' })
      expect(await behaviour(w)).toBe('replies_only')
    })

    it('sets replies_only when switched off', async () => {
      const w = await mountFull({
        enabled: true,
        emailToTicketBehaviour: 'ticket_creation_and_replies',
      })
      await emitFrom(w, '#enabled-switch', 'change', false)
      expect(await behaviour(w)).toBe('replies_only')
    })

    it('resets to ticket_creation_and_replies when switched back on', async () => {
      const w = await mountFull({ enabled: false, emailToTicketBehaviour: 'replies_only' })
      await emitFrom(w, '#enabled-switch', 'change', true)
      expect(await behaviour(w)).toBe('ticket_creation_and_replies')
    })

    it('renders the behaviour radio only while enabled', async () => {
      const w = await mountFull({ enabled: true })
      expect(w.find('#ticket-creation-behaviour-radio').exists()).toBe(true)
      await emitFrom(w, '#enabled-switch', 'change', false)
      expect(w.find('#ticket-creation-behaviour-radio').exists()).toBe(false)
    })

    it('swaps the helper text with the selected behaviour', async () => {
      const w = await mountFull({
        enabled: true,
        emailToTicketBehaviour: 'ticket_creation_and_replies',
      })
      expect(w.text()).toContain('ticket_creation_description')
      expect(w.text()).not.toContain('replies_only_behaviour')
      await emitFrom(w, '#ticket-creation-behaviour-radio', 'update:modelValue', 'replies_only')
      expect(w.text()).toContain('replies_only_behaviour')
      expect(w.text()).not.toContain('ticket_creation_description')
    })

    it('binds the radio via update:modelValue', async () => {
      const w = await mountFull({ enabled: true })
      await emitFrom(w, '#ticket-creation-behaviour-radio', 'update:modelValue', 'replies_only')
      expect(await behaviour(w)).toBe('replies_only')
    })

    it('emits the current behaviour and enabled flag on save', async () => {
      const w = await mountFull({
        enabled: true,
        emailProvider: 'other',
        emailAuthType: 'basic_auth',
      })
      await emitFrom(w, '#ticket-creation-behaviour-radio', 'update:modelValue', 'replies_only')
      expect(await submitPayload(w)).toMatchObject({
        enabled: true,
        emailToTicketBehaviour: 'replies_only',
      })
      await emitFrom(w, '#enabled-switch', 'change', false)
      expect(await submitPayload(w)).toMatchObject({
        enabled: false,
        emailToTicketBehaviour: 'replies_only',
      })
    })
  })

  // Microsoft doesn't allow Basic Auth on Graph API
  describe('MAPI + Graph API forces OAuth', () => {
    it('shows basic_auth disabled and oauth enabled', async () => {
      const w = await mountFull({ protocol: 'mapi', mapiConnectType: 'graph' })
      const options = w.vm.emailAuthTypeOptions
      expect(options.map((o) => o.value)).toEqual(['basic_auth', 'oauth'])
      expect(options.find((o) => o.value === 'basic_auth').disabled).toBe(true)
      expect(options.find((o) => o.value === 'oauth').disabled).toBe(false)
    })

    it('keeps basic_auth enabled for MAPI + EWS', async () => {
      const w = await mountFull({ protocol: 'mapi', mapiConnectType: 'ews' })
      const options = w.vm.emailAuthTypeOptions
      expect(options.find((o) => o.value === 'basic_auth').disabled).toBe(false)
      expect(options.find((o) => o.value === 'oauth').disabled).toBe(false)
    })

    it('overrides a saved basic_auth selection on mount', async () => {
      const w = await mountFull({
        id: 5,
        protocol: 'mapi',
        mapiConnectType: 'graph',
        emailAuthType: 'basic_auth',
      })
      expect((await submitPayload(w)).emailAuthType).toBe('oauth')
    })

    it('switches emailAuthType to oauth when protocol changes to mapi', async () => {
      const w = await mountFull({ protocol: 'imap', emailAuthType: 'basic_auth' })
      await emitFrom(w, ['MRadioGroup', 0], 'update:modelValue', 'mapi')
      const payload = await submitPayload(w)
      expect(payload.mapiConnectType).toBe('graph')
      expect(payload.emailAuthType).toBe('oauth')
    })

    it('re-enables basic_auth when connect type switches to ews', async () => {
      const w = await mountFull({ protocol: 'mapi', mapiConnectType: 'graph' })
      const basicAuth = () => w.vm.emailAuthTypeOptions.find((o) => o.value === 'basic_auth')
      expect(basicAuth().disabled).toBe(true)
      await emitFrom(w, ['MRadioGroup', 1], 'update:modelValue', 'ews')
      expect(basicAuth().disabled).toBe(false)
      // already-forced oauth stays selected — user can now pick basic_auth
      expect((await submitPayload(w)).emailAuthType).toBe('oauth')
    })
  })
})

describe('IncomingEmailConfigForm — client secret encryption', () => {
  const mountForm = (emailAuthType) =>
    mount(IncomingEmailConfigForm, {
      props: {
        oauthUrl: 'https://app.example.com/oauth/callback',
        oauthEmailClientUrl: 'https://oauth.example.com',
        defaultValue: makeDefaultValue({ emailAuthType }),
        processing: false,
        backRoute: { name: 'email-server-config' },
      },
    })

  const findById = (wrapper, id) =>
    wrapper.findAllComponents({ name: 'PasswordInput' }).find((c) => c.attributes('id') === id)

  it('sends the OAuth client secret as plaintext', () => {
    const field = findById(mountForm('oauth'), 'client-secret-id-input')
    expect(field).toBeDefined()
    expect(field.props('enabledEncryption')).toBe(false)
  })

  it('keeps encryption on for the mailbox password', () => {
    const field = findById(mountForm('basic_auth'), 'password-input')
    expect(field).toBeDefined()
    expect(field.props('enabledEncryption')).not.toBe(false)
  })
})

describe('Allow / Ignore filters', () => {
  // With id + a changed mapiConnectType, an un-blocked submit opens the confirm modal,
  // so the modal is how a blocked (conflicting) submit is told apart.
  const mountForm = (emailFilter, extra = {}) =>
    mountFull({
      id: 1,
      protocol: 'mapi',
      mapiConnectType: 'graph',
      ...(emailFilter ? { emailFilter } : {}),
      ...extra,
    })

  const submitReachesConfirm = async (wrapper) => {
    await emitFrom(wrapper, ['MRadioGroup', 1], 'update:modelValue', 'ews')
    await emitFrom(wrapper, ['FlotoForm', 0], 'submit')
    return modalOpen(wrapper)
  }

  const emptyFilter = () => ({
    allowEmails: [],
    allowDomains: [],
    ignoreEmails: [],
    ignoreDomains: [],
    ignoreKeywords: [],
  })

  it('binds all five Allow/Ignore fields, keywords included, without a filter type', async () => {
    const w = await mountForm()
    const bound = w.findComponent({ name: 'EmailFilterRulesFields' }).props('modelValue')
    expect(Object.keys(bound)).toEqual([
      'allowEmails',
      'allowDomains',
      'ignoreEmails',
      'ignoreDomains',
      'ignoreKeywords',
    ])
    expect(bound).not.toHaveProperty('filterType')
  })

  it.each([
    ['email', { allowEmails: ['a@x.com'], ignoreEmails: ['a@x.com'] }],
    ['domain', { allowDomains: ['x.com'], ignoreDomains: ['x.com'] }],
    [
      'case- and whitespace-insensitive email',
      { allowEmails: [' A@X.com '], ignoreEmails: ['a@x.com'] },
    ],
  ])('blocks submit on a duplicate %s across Allow and Ignore', async (_label, overrides) => {
    const wrapper = await mountForm({ ...emptyFilter(), ...overrides })
    expect(await submitReachesConfirm(wrapper)).toBe(false)
    expect(wrapper.emitted('save')).toBeUndefined()
  })

  // Cross-axis overlap is the headline use case (Wagh Bakri Scenario 1) and must save.
  it('allows an ignored email inside an allowed domain', async () => {
    const wrapper = await mountForm({
      ...emptyFilter(),
      allowDomains: ['waghbakri.com'],
      ignoreEmails: ['cxo@waghbakri.com'],
    })
    expect(await submitReachesConfirm(wrapper)).toBe(true)
  })

  it('submits when both sections are empty', async () => {
    const wrapper = await mountForm()
    expect(await submitReachesConfirm(wrapper)).toBe(true)
  })

  it('treats a same-value entry on the same axis as no conflict', async () => {
    const wrapper = await mountForm({ ...emptyFilter(), allowEmails: ['a@x.com', 'b@x.com'] })
    expect(await submitReachesConfirm(wrapper)).toBe(true)
  })

  describe('rendered form model bindings', () => {
    it('writes basic-auth form values into formData', async () => {
      const w = await mountFull({
        protocol: 'imap',
        emailProvider: 'other',
        emailAuthType: 'basic_auth',
      })
      const table = [
        ['#name-input', 'name'],
        ['#email-input', 'email'],
        ['#server-input', 'server'],
        ['#port-input', 'port'],
        ['#username-input', 'userName'],
        ['#password-input', 'password'],
        [['FlotoTechnicianGroupPicker', 0], 'technicianGroups'],
        [['FlotoCategoryPicker', 0], 'categoryId'],
        [['ProxyServerPicker', 0], 'proxyConfigId'],
        [['CompanyPicker', 0], 'companyId'],
        [['MRadioGroup', 0], 'protocol'],
        [['FlotoDropdownPicker', 0], 'securityType'],
        ['#ticket-creation-behaviour-radio', 'emailToTicketBehaviour'],
        ['#outgoing-mail-picker', 'outMailConfigID'],
        [['EmailFilterRulesFields', 0], 'emailFilter'],
      ]
      for (const [finder, field] of table) {
        const value = field === 'emailFilter' ? { allowEmails: ['a@b.c'] } : `v-${field}`
        await emitFrom(w, finder, 'update:modelValue', value)
        expect((await submitPayload(w))[field], field).toEqual(value)
      }
    })

    it('writes oauth form values into formData', async () => {
      const w = await mountFull({ emailProvider: 'other', emailAuthType: 'oauth' })
      const table = [
        ['#username-input', 'userName'],
        ['#scope-input', 'scope'],
        ['#client-id-input', 'clientId'],
        ['#client-secret-id-input', 'clientSecret'],
        ['#auth-url', 'authUrl'],
        ['#token-url', 'tokenUrl'],
      ]
      for (const [finder, field] of table) {
        await emitFrom(w, finder, 'update:modelValue', `v-${field}`)
        expect((await submitPayload(w))[field], field).toBe(`v-${field}`)
      }
    })

    it('copies the redirect url and resets the copied hint on mouseleave', async () => {
      const w = await mountFull({ emailProvider: 'other', emailAuthType: 'oauth' })
      await w.find('.cursor-pointer').trigger('click')
      expect(copyToClipboard).toHaveBeenCalledWith('https://app.example.com/oauth/callback')
      expect(w.text()).toContain('copied')
      await w.find('.cursor-pointer').trigger('mouseleave')
      expect(w.text()).toContain('click_to_copy')
    })

    it('toggles switches and updates auth type, mapi type and provider', async () => {
      const w = await mountFull({
        protocol: 'mapi',
        mapiConnectType: 'ews',
        emailProvider: 'other',
        emailAuthType: 'basic_auth',
      })
      await emitFrom(w, '#enabled-switch', 'change', false)
      const off = await submitPayload(w)
      expect(off.enabled).toBe(false)
      expect(off.primary).toBe(false)
      expect(off.emailToTicketBehaviour).toBe('replies_only')
      await emitFrom(w, '#primary-switch', 'change', true)
      expect((await submitPayload(w)).primary).toBe(true)
      await emitFrom(w, ['MRadioGroup', 1], 'update:modelValue', 'graph')
      const graph = await submitPayload(w)
      expect(graph.mapiConnectType).toBe('graph')
      expect(graph.emailAuthType).toBe('oauth')
      await emitFrom(w, ['RadioCard', 0], 'update:modelValue', 'other')
      expect((await submitPayload(w)).emailProvider).toBe('other')
    })

    it('syncs enableOutgoingMail with the outgoing mail picker', async () => {
      const w = await mountFull({ emailProvider: 'other' })
      await emitFrom(w, '#outgoing-mail-picker', 'update:modelValue', 7)
      expect((await submitPayload(w)).enableOutgoingMail).toBe(true)
      await emitFrom(w, '#outgoing-mail-picker', 'update:modelValue', 0)
      expect((await submitPayload(w)).enableOutgoingMail).toBe(false)
    })

    it('recomputes the port when protocol or security type change', async () => {
      const w = await mountFull({ emailProvider: 'other', protocol: 'imap', securityType: 'ssl' })
      await emitFrom(w, ['MRadioGroup', 0], 'update:modelValue', 'pop3')
      const popSsl = await submitPayload(w)
      expect(popSsl.emailAuthType).toBe('basic_auth')
      await emitFrom(w, ['FlotoDropdownPicker', 0], 'update:modelValue', 'none')
      expect((await submitPayload(w)).port).not.toBe(popSsl.port)
    })

    it('submits via the header button and the form event', async () => {
      const w = await mountFull({ emailProvider: 'other' })
      await emitFrom(w, ['FlotoForm', 0], 'submit')
      expect(w.emitted('save')).toHaveLength(1)
      await w.find('#create-update-sla-btn').trigger('click')
      expect(formSubmit).toHaveBeenCalledTimes(1)
    })

    it('blocks submit while the email filter has a conflicting allow/ignore value', async () => {
      const w = await mountFull({
        emailProvider: 'other',
        emailFilter: { allowEmails: ['a@b.c'], ignoreEmails: ['a@b.c'] },
      })
      await emitFrom(w, ['FlotoForm', 0], 'submit')
      expect(w.emitted('save')).toBeUndefined()
    })

    it('shows the confirm modal and handles confirm and cancel', async () => {
      const w = await mountFull({
        id: 5,
        emailProvider: 'other',
        protocol: 'mapi',
        mapiConnectType: 'graph',
      })
      await emitFrom(w, ['MRadioGroup', 1], 'update:modelValue', 'ews')
      await emitFrom(w, ['FlotoForm', 0], 'submit')
      expect(modalOpen(w)).toBe(true)
      await emitFrom(w, ['FlotoConfirmModal', 0], 'cancel')
      expect(modalOpen(w)).toBe(false)
      await emitFrom(w, ['FlotoForm', 0], 'submit')
      expect(modalOpen(w)).toBe(true)
      await emitFrom(w, ['FlotoConfirmModal', 0], 'confirm')
      expect(modalOpen(w)).toBe(false)
      expect(w.emitted('save')).toHaveLength(1)
    })
  })
})
