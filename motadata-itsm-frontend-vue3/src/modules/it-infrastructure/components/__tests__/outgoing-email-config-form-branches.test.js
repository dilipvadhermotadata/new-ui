import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'

const mocks = vi.hoisted(() => ({
  copy: vi.fn(),
  validate: vi.fn(),
  submit: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => `tc:${k}`,
    __t: (k) => `__${k}`,
    __tc: (k) => `__tc:${k}`,
  }),
}))
vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({ organization: { value: { agentActivationCode: 'ACT' } } }),
}))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (v) => `enc(${v})` }))
vi.mock('@utils/copy-to-clipboard', () => ({ copyToClipboard: (...a) => mocks.copy(...a) }))

import Form from '../outgoing-email-config-form.vue'

const leaf = (name, props = [], events = []) =>
  defineComponent({
    name,
    props,
    emits: events,
    setup:
      (p, { slots }) =>
      () =>
        h('div', { class: name }, slots.default?.()),
  })

const stubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoPageHeader: defineComponent({
    name: 'FlotoPageHeader',
    props: ['title', 'backLink'],
    setup:
      (p, { slots }) =>
      () =>
        h('header', { 'data-title': p.title }, slots['after-title']?.()),
  }),
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoForm: defineComponent({
    name: 'FlotoForm',
    emits: ['submit'],
    setup(p, { slots, expose }) {
      expose({ validate: (...a) => mocks.validate(...a), submit: (...a) => mocks.submit(...a) })
      return () => h('form', [slots.default?.(), slots.submit?.()])
    },
  }),
  FlotoFormItem: defineComponent({
    name: 'FlotoFormItem',
    props: ['modelValue', 'rules', 'label'],
    setup:
      (p, { slots, attrs }) =>
      () =>
        h(
          'div',
          { class: ['item', attrs.class], id: attrs.id, 'data-rules': JSON.stringify(p.rules) },
          slots.default?.()
        ),
  }),
  SectionCard: defineComponent({
    name: 'SectionCard',
    props: ['title', 'description'],
    setup:
      (p, { slots }) =>
      () =>
        h('section', { 'data-title': p.title }, [slots['header-action']?.(), slots.default?.()]),
  }),
  SettingRow: defineComponent({
    name: 'SettingRow',
    props: ['title', 'description'],
    setup:
      (p, { slots }) =>
      () =>
        h('div', { class: 'row', 'data-title': p.title }, slots.default?.()),
  }),
  MRow: { template: '<div><slot /></div>' },
  MCol: defineComponent({
    name: 'MCol',
    props: ['size'],
    setup:
      (p, { slots }) =>
      () =>
        h('div', { class: 'col', 'data-size': p.size }, slots.default?.()),
  }),
  MButton: defineComponent({
    name: 'MButton',
    props: ['loading'],
    emits: ['click'],
    setup:
      (p, { slots, emit, attrs }) =>
      () =>
        h(
          'button',
          { id: attrs.id, 'data-loading': String(!!p.loading), onClick: () => emit('click') },
          slots.default?.()
        ),
  }),
  FlotoLink: defineComponent({
    name: 'FlotoLink',
    props: ['to'],
    setup:
      (p, { slots }) =>
      () =>
        h('a', { class: 'link' }, slots.default?.()),
  }),
  MRadioGroup: defineComponent({
    name: 'MRadioGroup',
    props: ['modelValue', 'options', 'disabled'],
    emits: ['update:modelValue'],
    setup: () => () => h('div', { class: 'radio' }),
  }),
  RadioCard: defineComponent({
    name: 'RadioCard',
    props: ['modelValue', 'options', 'disabled'],
    emits: ['update:modelValue'],
    setup: () => () => h('div', { class: 'radio-card' }),
  }),
  MSwitch: defineComponent({
    name: 'MSwitch',
    props: ['checked', 'disabled'],
    emits: ['change'],
    setup: () => () => h('i', { class: 'sw' }),
  }),
  MInput: defineComponent({
    name: 'MInput',
    props: ['modelValue'],
    setup:
      (p, { slots, attrs }) =>
      () =>
        h(
          'div',
          { class: 'input', id: attrs.id, 'data-value': p.modelValue },
          slots.addonAfter?.()
        ),
  }),
  MTooltip: { template: '<div><slot name="trigger" /><span class="tip"><slot /></span></div>' },
  MIcon: true,
  FlotoDropdownPicker: leaf('FlotoDropdownPicker', ['options']),
  ProxyServerPicker: leaf('ProxyServerPicker'),
  PasswordInput: defineComponent({
    name: 'PasswordInput',
    props: ['modelValue'],
    setup:
      (p, { attrs }) =>
      () =>
        h('div', { class: 'pwd', id: attrs.id }),
  }),
  EmailFilterRulesFields: leaf('EmailFilterRulesFields', ['modelValue']),
  FlotoConfirmModal: defineComponent({
    name: 'FlotoConfirmModal',
    props: ['open', 'processing'],
    emits: ['cancel', 'confirm'],
    setup:
      (p, { slots }) =>
      () =>
        h('div', { class: 'confirm', 'data-open': String(p.open) }, slots.message?.()),
  }),
}

const base = (o = {}) => ({
  name: 'N',
  email: 'a@b.c',
  protocol: 'smtp',
  emailProvider: 'other',
  emailAuthType: 'basic_auth',
  authenticationNeeded: true,
  securityType: 'tls',
  enabled: true,
  primary: false,
  emailFilter: { allowEmails: [], allowDomains: [], ignoreEmails: [], ignoreDomains: [] },
  ...o,
})

const mountForm = (defaultValue = base(), props = {}) =>
  mount(Form, {
    props: {
      oauthUrl: 'https://app/cb',
      oauthEmailClientUrl: 'https://oauth/{email_provider}',
      backRoute: { name: 'back' },
      defaultValue,
      ...props,
    },
    global: { stubs },
  })

const protocolRadio = (w) => w.find('#protocol-picker').findComponent(stubs.MRadioGroup)
const fd = (w) => w.vm.formData
const switchById = (w, id) =>
  w.findAllComponents(stubs.MSwitch).find((s) => s.attributes('id') === id)

describe('OutgoingEmailConfigForm branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.validate.mockResolvedValue(true)
    localStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('header', () => {
    it.each([
      [{}, 'add_module', 'save'],
      [{ id: 4 }, 'edit_module', 'update'],
    ])('form %j titled %s with button %s', (extra, titleKey, label) => {
      const w = mountForm(base(extra))
      expect(w.find('header').attributes('data-title')).toBe(titleKey)
      expect(w.find('#create-update-sla-btn').text()).toBe(label)
    })

    it('shows processing, back route and triggers form submit from the header', async () => {
      const w = mountForm(base(), { processing: true })
      expect(w.find('#create-update-sla-btn').attributes('data-loading')).toBe('true')
      expect(w.findComponent(stubs.FlotoLink).props('to')).toEqual({ name: 'back' })
      await w.find('#create-update-sla-btn').trigger('click')
      expect(mocks.submit).toHaveBeenCalled()
    })
  })

  describe('basic information', () => {
    it.each([
      ['smtp', true, ''],
      ['mapi', false, '!mb-0'],
    ])('protocol %s: sender name shown=%s, name spacing "%s"', (protocol, sender, cls) => {
      const w = mountForm(base({ protocol, mapiConnectType: 'graph' }))
      expect(w.find('#sender-name-input').exists()).toBe(sender)
      expect(w.find('#name-input').classes().join(' ')).toContain(cls)
    })

    it.each([
      ['other', false],
      ['outlook', true],
    ])('provider %s requires a valid email format=%s', (emailProvider, mustBeEmail) => {
      const w = mountForm(base({ emailProvider }))
      expect(JSON.parse(w.find('#email-input').attributes('data-rules'))).toEqual({
        required: true,
        email: mustBeEmail,
      })
    })
  })

  describe('connection method', () => {
    it.each([
      [{}, false],
      [{ id: 3 }, true],
    ])('%j locks protocol and provider=%s', (extra, locked) => {
      const w = mountForm(base(extra))
      expect(protocolRadio(w).props('disabled')).toBe(locked)
      expect(w.findComponent(stubs.RadioCard).props('disabled')).toBe(locked)
    })

    it('offers outlook and other provider cards', () => {
      expect(
        mountForm()
          .findComponent(stubs.RadioCard)
          .props('options')
          .map((o) => o.key)
      ).toEqual(['outlook', 'other'])
    })

    it.each([
      ['smtp', null, false, false],
      ['mapi', 'graph', true, true],
      ['mapi', 'ews', true, false],
    ])(
      'protocol %s/%s: connection type=%s graph hint=%s',
      (protocol, mapiConnectType, typeShown, hint) => {
        const w = mountForm(base({ protocol, mapiConnectType }))
        expect(w.find('#email-connection-type-input').exists()).toBe(typeShown)
        expect(w.text().includes('email_connection_type_info_graph_api')).toBe(hint)
      }
    )
  })

  describe('server connection', () => {
    it.each([
      ['other', true],
      ['outlook', false],
    ])('provider %s shows server section=%s', (emailProvider, shown) => {
      const w = mountForm(base({ emailProvider }))
      expect(w.find('#server-input').exists()).toBe(shown)
      expect(w.find('[data-title="__authentication"]').exists()).toBe(shown)
    })

    it.each([
      ['smtp', 4, 'smtp.gmail.com', true],
      ['mapi', 6, 'outlook.office365.com', false],
    ])(
      'protocol %s: column %s, placeholder %s, port/security=%s',
      (protocol, size, placeholder, extra) => {
        const w = mountForm(base({ protocol, mapiConnectType: 'graph' }))
        expect(w.find('#server-input').element.parentElement.getAttribute('data-size')).toBe(
          String(size)
        )
        expect(w.vm.serverPlaceholder).toBe(placeholder)
        expect(w.find('#port-input').exists()).toBe(extra)
        expect(w.find('#security-type-picker').exists()).toBe(extra)
      }
    )
  })

  describe('protocol and security watchers', () => {
    it('MAPI selects graph, port 443 and OAuth', async () => {
      const w = mountForm()
      protocolRadio(w).vm.$emit('update:modelValue', 'mapi')
      await flushPromises()
      expect(fd(w)).toMatchObject({ mapiConnectType: 'graph', port: 443, emailAuthType: 'oauth' })
    })

    it.each([
      ['ssl', 465],
      ['tls', 587],
      ['none', 25],
    ])('SMTP security %s defaults the port to %s', async (securityType, port) => {
      const w = mountForm(base({ securityType: 'none' === securityType ? 'ssl' : 'none' }))
      fd(w).securityType = securityType
      await flushPromises()
      expect(fd(w).port).toBe(port)
    })

    it.each([
      ['mapi', 'graph', true],
      ['mapi', 'ews', false],
      ['smtp', 'graph', false],
    ])('auth options %s/%s: basic disabled=%s', (protocol, mapiConnectType, disabled) => {
      const w = mountForm(base({ protocol, mapiConnectType }))
      expect(w.vm.emailAuthTypeOptions[0].disabled).toBe(disabled)
      expect(w.vm.emailAuthTypeOptions[1].disabled).toBeUndefined()
    })

    it('forces OAuth immediately for MAPI Graph on load', () => {
      expect(
        fd(
          mountForm(
            base({ protocol: 'mapi', mapiConnectType: 'graph', emailAuthType: 'basic_auth' })
          )
        ).emailAuthType
      ).toBe('oauth')
    })
  })

  describe('authentication', () => {
    it('is collapsed until the authentication switch is on', async () => {
      const w = mountForm(base({ authenticationNeeded: false }))
      expect(w.find('#email-auth-type-input').exists()).toBe(false)
      switchById(w, 'authentication-switch').vm.$emit('change', true)
      await flushPromises()
      expect(fd(w).authenticationNeeded).toBe(true)
      expect(w.find('#email-auth-type-input').exists()).toBe(true)
    })

    it('basic auth: password field and tight username spacing', () => {
      const w = mountForm()
      expect(w.find('#field-password-input').exists()).toBe(true)
      expect(w.find('#scope-input').exists()).toBe(false)
      expect(w.find('#user-input').classes().join(' ')).toContain('!mb-0')
    })

    it.each([
      ['smtp', true],
      ['imap', false],
    ])('oauth with protocol %s shows client secret=%s', (protocol, secret) => {
      const w = mountForm(base({ emailAuthType: 'oauth', protocol }))
      for (const id of [
        '#scope-input',
        '#client-id-input',
        '#auth-url',
        '#token-url',
        '#redirect-url',
      ]) {
        expect(w.find(id).exists(), id).toBe(true)
      }
      expect(w.find('#field-password-input').exists()).toBe(false)
      expect(w.find('#client-secret-id-input').exists()).toBe(secret)
      expect(w.find('#user-input').classes().join(' ')).not.toContain('!mb-0')
    })

    it('copies the redirect url with tooltip feedback', async () => {
      const w = mountForm(base({ emailAuthType: 'oauth' }))
      const trigger = w.find('#redirect-url .cursor-pointer')
      expect(w.find('#redirect-url .tip').text()).toBe('__click_to_copy')
      await trigger.trigger('click')
      expect(mocks.copy).toHaveBeenCalledWith('https://app/cb')
      expect(w.find('#redirect-url .tip').text()).toBe('__copied')
      await trigger.trigger('mouseleave')
      expect(w.find('#redirect-url .tip').text()).toBe('__click_to_copy')
    })
  })

  describe('server settings', () => {
    it('toggles enabled and primary', async () => {
      const w = mountForm(base({ enabled: false }))
      switchById(w, 'enabled-switch').vm.$emit('change', true)
      switchById(w, 'primary-switch').vm.$emit('change', true)
      await flushPromises()
      expect(fd(w)).toMatchObject({ enabled: true, primary: true })
    })

    it('disabling the server clears primary and disables the primary switch', async () => {
      const w = mountForm(base({ enabled: true, primary: true }))
      expect(switchById(w, 'primary-switch').props('disabled')).toBe(false)
      switchById(w, 'enabled-switch').vm.$emit('change', false)
      await flushPromises()
      expect(fd(w).primary).toBe(false)
      expect(switchById(w, 'primary-switch').props('disabled')).toBe(true)
    })

    it('enabling the server leaves primary untouched', async () => {
      const w = mountForm(base({ enabled: false, primary: false }))
      switchById(w, 'enabled-switch').vm.$emit('change', true)
      await flushPromises()
      expect(fd(w).primary).toBe(false)
    })

    it('requires a valid reply-to email', () => {
      expect(mountForm().find('#reply-to-email-input').attributes('data-rules')).toBe(
        '"required|email"'
      )
    })
  })

  describe('provider selection', () => {
    it('"other" defaults to smtp/tls with basic auth and clears a previous code', async () => {
      const w = mountForm(
        base({ protocol: undefined, securityType: undefined, emailProvider: 'outlook', code: 'C' })
      )
      w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'other')
      await flushPromises()
      expect(fd(w)).toMatchObject({
        emailProvider: 'other',
        emailAuthType: 'basic_auth',
        protocol: 'smtp',
        securityType: 'tls',
        code: undefined,
      })
    })

    it('keeps the code when re-selecting the same provider and keeps a set security type', async () => {
      const w = mountForm(base({ protocol: undefined, securityType: 'ssl', code: 'C' }))
      w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'other')
      await flushPromises()
      expect(fd(w)).toMatchObject({ code: 'C', securityType: 'ssl' })
    })

    describe('Sign in with Microsoft', () => {
      let open
      let popup
      beforeEach(() => {
        popup = { close: vi.fn() }
        open = vi.spyOn(window, 'open').mockImplementation(() => {
          localStorage.setItem('app:oauth.code', 'CODE')
          return popup
        })
      })

      it('validates, opens the popup with provider details, stores the code and reports processing', async () => {
        const w = mountForm()
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await flushPromises()
        expect(mocks.validate).toHaveBeenCalled()
        const url = open.mock.calls[0][0]
        expect(url).toContain(
          'https://oauth/outlook?configType=outgoing&redirect_uri=https://app/cb&protocol=smtp'
        )
        expect(url).toContain('activationCode=ACT')
        expect(url).toContain(`r=${btoa('enc(ACT)')}`)
        expect(popup.close).toHaveBeenCalled()
        expect(fd(w).code).toBe('CODE')
        expect(w.emitted('processing')).toEqual([[true], [false]])
      })

      it.each([
        ['graph', 'mapi_graph'],
        ['ews', 'mapi'],
      ])('MAPI %s is sent as %s', async (mapiConnectType, sent) => {
        const w = mountForm(base({ protocol: 'mapi', mapiConnectType }))
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await flushPromises()
        expect(open.mock.calls[0][0]).toContain(`protocol=${sent}`)
      })

      it('proceeds when validation rejects but name, email and protocol are filled', async () => {
        mocks.validate.mockRejectedValue(new Error('x'))
        const w = mountForm()
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await flushPromises()
        expect(open).toHaveBeenCalled()
      })

      it('falls back to "other" without a popup when required fields are missing', async () => {
        mocks.validate.mockRejectedValue(new Error('x'))
        const w = mountForm(base({ email: '' }))
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await flushPromises()
        expect(open).not.toHaveBeenCalled()
        expect(fd(w).emailProvider).toBe('other')
      })

      it('polls every two seconds until the consent code arrives', async () => {
        vi.useFakeTimers()
        open.mockImplementation(() => popup)
        const w = mountForm()
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await vi.advanceTimersByTimeAsync(0)
        expect(popup.close).not.toHaveBeenCalled()
        localStorage.setItem('app:oauth.code', 'LATE')
        await vi.advanceTimersByTimeAsync(2000)
        expect(fd(w).code).toBe('LATE')
        expect(popup.close).toHaveBeenCalled()
      })
    })
  })

  describe('submission', () => {
    const submit = async (w) => {
      w.findComponent(stubs.FlotoForm).vm.$emit('submit')
      await flushPromises()
    }

    it('saves a custom-server config as-is', async () => {
      const w = mountForm()
      await submit(w)
      expect(w.emitted('save')[0][0]).toMatchObject({ name: 'N', emailProvider: 'other' })
    })

    it('blocks saving when a domain is both allowed and ignored', async () => {
      const w = mountForm(
        base({ emailFilter: { allowDomains: ['x.com'], ignoreDomains: ['x.com'] } })
      )
      await submit(w)
      expect(w.emitted('save')).toBeUndefined()
    })

    it('signs in and auto-saves an outlook config with no code', async () => {
      vi.spyOn(window, 'open').mockImplementation(() => {
        localStorage.setItem('app:oauth.code', 'AUTO')
        return { close: vi.fn() }
      })
      const w = mountForm(base({ emailProvider: 'outlook' }))
      await submit(w)
      expect(w.emitted('save')[0][0]).toMatchObject({ code: 'AUTO' })
    })

    it('saves an outlook config that already has a code without a popup', async () => {
      const open = vi.spyOn(window, 'open')
      const w = mountForm(base({ emailProvider: 'outlook', code: 'HAVE' }))
      await submit(w)
      expect(open).not.toHaveBeenCalled()
      expect(w.emitted('save')[0][0].code).toBe('HAVE')
    })

    it('confirms before saving an existing config whose connection type changed, then saves', async () => {
      const w = mountForm(base({ id: 1, protocol: 'mapi', mapiConnectType: 'graph' }))
      fd(w).mapiConnectType = 'ews'
      await submit(w)
      expect(w.find('.confirm').attributes('data-open')).toBe('true')
      expect(w.emitted('save')).toBeUndefined()
      w.findComponent(stubs.FlotoConfirmModal).vm.$emit('confirm')
      await flushPromises()
      expect(w.find('.confirm').attributes('data-open')).toBe('false')
      expect(w.emitted('save')[0][0].mapiConnectType).toBe('ews')
    })

    it('does not save when the confirmation is cancelled', async () => {
      const w = mountForm(base({ id: 1, protocol: 'mapi', mapiConnectType: 'graph' }))
      fd(w).mapiConnectType = 'ews'
      await submit(w)
      w.findComponent(stubs.FlotoConfirmModal).vm.$emit('cancel')
      await flushPromises()
      expect(w.find('.confirm').attributes('data-open')).toBe('false')
      expect(w.emitted('save')).toBeUndefined()
    })

    it.each([
      ['a new config', { mapiConnectType: 'ews' }, false],
      ['an unchanged connection type', { id: 1 }, false],
      ['a connection with a fresh code', { id: 1, code: 'C' }, true],
    ])('saves directly for %s', async (_n, extra, mutate) => {
      const w = mountForm(base(extra))
      if (mutate) fd(w).mapiConnectType = 'ews'
      await submit(w)
      expect(w.find('.confirm').attributes('data-open')).toBe('false')
      expect(w.emitted('save')).toHaveLength(1)
    })
  })
})
