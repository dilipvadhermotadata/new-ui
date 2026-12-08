import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'

const mocks = vi.hoisted(() => ({
  enableMsp: null,
  copy: vi.fn(),
  validate: vi.fn(),
  submit: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}`, __t: (k) => `__${k}` }),
}))
vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({ organization: { value: { agentActivationCode: 'ACT' } } }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: mocks.enableMsp }),
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: (v) => `enc(${v})` }))
vi.mock('@/utils/copy-to-clipboard', () => ({ copyToClipboard: (...a) => mocks.copy(...a) }))

import Form from '../incoming-email-config-form.vue'

mocks.enableMsp = ref(false)

const leaf = (name, props = [], events = []) =>
  defineComponent({
    name,
    props,
    emits: events,
    inheritAttrs: true,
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
        h('div', { class: 'item', id: attrs.id, 'data-rules': p.rules }, slots.default?.()),
  }),
  SectionCard: defineComponent({
    name: 'SectionCard',
    props: ['title', 'description'],
    setup:
      (p, { slots }) =>
      () =>
        h('section', { 'data-title': p.title }, slots.default?.()),
  }),
  SettingRow: defineComponent({
    name: 'SettingRow',
    props: ['title', 'description', 'stacked'],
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
    props: ['modelValue', 'disabled'],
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
  FlotoTechnicianGroupPicker: leaf('FlotoTechnicianGroupPicker'),
  FlotoCategoryPicker: leaf('FlotoCategoryPicker'),
  ProxyServerPicker: leaf('ProxyServerPicker'),
  CompanyPicker: leaf('CompanyPicker'),
  FlotoDropdownPicker: leaf('FlotoDropdownPicker', ['options']),
  PasswordInput: defineComponent({
    name: 'PasswordInput',
    props: ['modelValue', 'enabledEncryption'],
    setup:
      (p, { attrs }) =>
      () =>
        h('div', { class: 'pwd', id: attrs.id }),
  }),
  OutgoingMailPicker: defineComponent({
    name: 'OutgoingMailPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    setup: () => () => h('div', { class: 'omp' }),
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
  protocol: 'imap',
  emailProvider: 'other',
  emailAuthType: 'basic_auth',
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

const radioById = (w, id) =>
  w.findAllComponents(stubs.MRadioGroup).find((c) => c.attributes('id') === id)
const protocolRadio = (w) => w.find('#protocol-picker').findComponent(stubs.MRadioGroup)
const fd = (w) => w.vm.formData

describe('IncomingEmailConfigForm branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.enableMsp.value = false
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

    it('reflects processing on the save button and routes cancel to the back route', () => {
      const w = mountForm(base(), { processing: true })
      expect(w.find('#create-update-sla-btn').attributes('data-loading')).toBe('true')
      expect(w.findComponent(stubs.FlotoLink).props('to')).toEqual({ name: 'back' })
    })

    it('submits the form from the header button', async () => {
      const w = mountForm()
      await w.find('#create-update-sla-btn').trigger('click')
      expect(mocks.submit).toHaveBeenCalled()
    })
  })

  describe('sections by provider and protocol', () => {
    it.each([
      ['other', true],
      ['outlook', false],
      [undefined, false],
    ])('provider %s shows server and auth sections=%s', (emailProvider, shown) => {
      const w = mountForm(base({ emailProvider }))
      expect(w.find('[data-title="__server_connection"]').exists()).toBe(shown)
      expect(w.find('[data-title="__authentication"]').exists()).toBe(shown)
    })

    it.each([
      ['imap', 4, true],
      ['pop3', 4, true],
      ['mapi', 6, false],
    ])('protocol %s: server column %s, port/security shown=%s', (protocol, size, extra) => {
      const w = mountForm(base({ protocol }))
      expect(w.find('#server-input').element.parentElement.getAttribute('data-size')).toBe(
        String(size)
      )
      expect(w.find('#port-input').exists()).toBe(extra)
      expect(w.find('#security-type-picker').exists()).toBe(extra)
    })

    it.each([
      ['imap', 'imap.gmail.com'],
      ['pop3', 'pop.gmail.com'],
      ['mapi', 'outlook.office365.com'],
    ])('server placeholder for %s', (protocol, placeholder) => {
      expect(mountForm(base({ protocol })).vm.serverPlaceholder).toBe(placeholder)
    })

    it('offers none/tls/ssl security types', () => {
      const w = mountForm()
      expect(
        w
          .find('#security-type-picker')
          .findComponent(stubs.FlotoDropdownPicker)
          .props('options')
          .map((o) => o.key)
      ).toEqual(['none', 'tls', 'ssl'])
    })

    it.each([
      [true, true],
      [false, false],
    ])('msp=%s shows company picker=%s', (msp, shown) => {
      mocks.enableMsp.value = msp
      expect(mountForm().find('#company-picker').exists()).toBe(shown)
    })
  })

  describe('protocol selector', () => {
    it.each([
      [{}, false],
      [{ id: 3 }, true],
    ])('%j disabled=%s', (extra, disabled) => {
      expect(protocolRadio(mountForm(base(extra))).props('disabled')).toBe(disabled)
    })

    it('connection type radio and graph hint appear only for mapi', () => {
      expect(mountForm().find('#email-connection-type-input').exists()).toBe(false)
      const w = mountForm(base({ protocol: 'mapi', mapiConnectType: 'graph' }))
      expect(w.find('#email-connection-type-input').exists()).toBe(true)
      expect(w.text()).toContain('email_connection_type_info_graph_api')
      expect(mountForm(base({ protocol: 'mapi', mapiConnectType: 'ews' })).text()).not.toContain(
        'email_connection_type_info_graph_api'
      )
    })

    it('hides the Microsoft provider card for POP3', () => {
      const keys = (w) =>
        w
          .findComponent(stubs.RadioCard)
          .props('options')
          .map((o) => o.key)
      expect(keys(mountForm(base({ protocol: 'pop3' })))).toEqual(['other'])
      expect(keys(mountForm())).toEqual(['outlook', 'other'])
    })

    it('locks the provider card when editing', () => {
      expect(
        mountForm(base({ id: 1 }))
          .findComponent(stubs.RadioCard)
          .props('disabled')
      ).toBe(true)
    })
  })

  describe('protocol watchers', () => {
    it('POP3 forces basic auth, defaults the port and drops a stale outlook provider', async () => {
      const w = mountForm(
        base({ emailProvider: 'outlook', emailAuthType: 'oauth', code: 'C', securityType: 'ssl' })
      )
      protocolRadio(w).vm.$emit('update:modelValue', 'pop3')
      await flushPromises()
      expect(fd(w)).toMatchObject({
        protocol: 'pop3',
        emailAuthType: 'basic_auth',
        emailProvider: undefined,
        code: undefined,
        port: 995,
      })
    })

    it('POP3 keeps a non-outlook provider', async () => {
      const w = mountForm()
      protocolRadio(w).vm.$emit('update:modelValue', 'pop3')
      await flushPromises()
      expect(fd(w).emailProvider).toBe('other')
    })

    it('MAPI switches to graph, 443 and OAuth-only authentication', async () => {
      const w = mountForm()
      protocolRadio(w).vm.$emit('update:modelValue', 'mapi')
      await flushPromises()
      expect(fd(w)).toMatchObject({ mapiConnectType: 'graph', port: 443, emailAuthType: 'oauth' })
    })

    it.each([
      ['none', 143],
      ['ssl', 993],
    ])('IMAP security %s sets port %s', async (securityType, port) => {
      const w = mountForm(base({ securityType: 'tls' }))
      fd(w).securityType = securityType
      await flushPromises()
      expect(fd(w).port).toBe(port)
    })

    it.each([
      ['mapi', 'graph', true, false],
      ['mapi', 'ews', false, false],
      ['imap', 'graph', false, false],
      ['pop3', undefined, false, true],
    ])(
      'auth options for %s/%s: basic disabled=%s, oauth disabled=%s',
      (protocol, mapiConnectType, basicDisabled, oauthDisabled) => {
        const w = mountForm(base({ protocol, mapiConnectType }))
        const opts = w.vm.emailAuthTypeOptions
        expect(opts[0].disabled).toBe(basicDisabled)
        expect(opts[1].disabled).toBe(oauthDisabled)
      }
    )
  })

  describe('authentication fields', () => {
    it('basic auth shows username and password only', () => {
      const w = mountForm(base({ emailAuthType: 'basic_auth' }))
      expect(w.find('#username-input').exists()).toBe(true)
      expect(w.find('#password-input').exists()).toBe(true)
      expect(w.find('#client-id-input').exists()).toBe(false)
    })

    it('oauth shows scope, client credentials, urls and redirect url', () => {
      const w = mountForm(base({ emailAuthType: 'oauth' }))
      for (const id of [
        '#username-input',
        '#scope-input',
        '#client-id-input',
        '#client-secret-id-input',
        '#auth-url',
        '#token-url',
        '#redirect-url',
      ]) {
        expect(w.find(id).exists(), id).toBe(true)
      }
      expect(w.find('#password-input').exists()).toBe(false)
      expect(w.find('#auth-url').attributes('data-rules')).toBe('url|required')
      expect(w.find('#redirect-url').attributes('data-value')).toBe('https://app/cb')
      expect(w.find('#client-secret-id-input').exists()).toBe(true)
    })

    it('copies the redirect url, flips the tooltip and resets on mouseleave', async () => {
      const w = mountForm(base({ emailAuthType: 'oauth' }))
      const trigger = w.find('#redirect-url .cursor-pointer')
      expect(w.find('#redirect-url .tip').text()).toBe('click_to_copy')
      await trigger.trigger('click')
      expect(mocks.copy).toHaveBeenCalledWith('https://app/cb')
      expect(w.find('#redirect-url .tip').text()).toBe('copied')
      await trigger.trigger('mouseleave')
      expect(w.find('#redirect-url .tip').text()).toBe('click_to_copy')
    })
  })

  describe('server settings', () => {
    it('shows the ticket behaviour only when enabled and explains each mode', async () => {
      const w = mountForm(
        base({ enabled: true, emailToTicketBehaviour: 'ticket_creation_and_replies' })
      )
      expect(w.find('#ticket-creation-behaviour-radio').exists()).toBe(true)
      expect(w.text()).toContain('__ticket_creation_description')
      fd(w).emailToTicketBehaviour = 'replies_only'
      await flushPromises()
      expect(w.text()).toContain('__replies_only_behaviour')
    })

    it('disabling the server clears primary and resets behaviour to replies only', async () => {
      const w = mountForm(base({ enabled: true, primary: true }))
      w.findAllComponents(stubs.MSwitch)
        .find((s) => s.attributes('id') === 'enabled-switch')
        .vm.$emit('change', false)
      await flushPromises()
      expect(fd(w)).toMatchObject({
        enabled: false,
        primary: false,
        emailToTicketBehaviour: 'replies_only',
      })
      expect(w.find('#ticket-creation-behaviour-radio').exists()).toBe(false)
      expect(
        w
          .findAllComponents(stubs.MSwitch)
          .find((s) => s.attributes('id') === 'primary-switch')
          .props('disabled')
      ).toBe(true)
    })

    it('re-enabling restores the create-and-reply behaviour', async () => {
      const w = mountForm(base({ enabled: false }))
      w.findAllComponents(stubs.MSwitch)
        .find((s) => s.attributes('id') === 'enabled-switch')
        .vm.$emit('change', true)
      await flushPromises()
      expect(fd(w).emailToTicketBehaviour).toBe('ticket_creation_and_replies')
    })

    it('sets primary and idle through their switches', async () => {
      const w = mountForm()
      const sw = (id) => w.findAllComponents(stubs.MSwitch).find((s) => s.attributes('id') === id)
      sw('primary-switch').vm.$emit('change', true)
      sw('enable-idle-switch').vm.$emit('change', true)
      expect(fd(w)).toMatchObject({ primary: true, idle: true })
    })

    it('shows real-time scanning only for IMAP', () => {
      expect(mountForm().find('#enable-idle-switch').exists()).toBe(true)
      expect(
        mountForm(base({ protocol: 'pop3' }))
          .find('#enable-idle-switch')
          .exists()
      ).toBe(false)
    })

    it.each([
      [5, true],
      [undefined, false],
    ])('outgoing server %s -> enableOutgoingMail=%s', async (value, flag) => {
      const w = mountForm(base({ outMailConfigID: 9 }))
      w.findComponent(stubs.OutgoingMailPicker).vm.$emit('update:modelValue', value)
      await flushPromises()
      expect(fd(w).enableOutgoingMail).toBe(flag)
    })
  })

  describe('provider selection', () => {
    it('choosing "other" resets to basic auth and defaults protocol/security when unset', async () => {
      const w = mountForm(base({ protocol: undefined, emailProvider: 'outlook', code: 'C' }))
      w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'other')
      await flushPromises()
      expect(fd(w)).toMatchObject({
        emailProvider: 'other',
        emailAuthType: 'basic_auth',
        protocol: 'imap',
        securityType: 'ssl',
        code: undefined,
      })
    })

    it('keeps an existing security type when defaulting the protocol', async () => {
      const w = mountForm(base({ protocol: undefined, securityType: 'tls' }))
      w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'other')
      await flushPromises()
      expect(fd(w).securityType).toBe('tls')
    })

    it('does not clear the code when the provider is unchanged', async () => {
      const w = mountForm(base({ code: 'C' }))
      w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'other')
      await flushPromises()
      expect(fd(w).code).toBe('C')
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

      it('opens the oauth popup with the provider, protocol and activation details once validation passes', async () => {
        const w = mountForm(base({ emailProvider: 'other' }))
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await flushPromises()
        expect(mocks.validate).toHaveBeenCalled()
        const url = open.mock.calls[0][0]
        expect(url).toContain(
          'https://oauth/outlook?configType=outgoing&redirect_uri=https://app/cb&protocol=imap'
        )
        expect(url).toContain('activationCode=ACT')
        expect(url).toContain(`r=${btoa('enc(ACT)')}`)
        expect(popup.close).toHaveBeenCalled()
        expect(fd(w).code).toBe('CODE')
        expect(w.emitted('processing')).toEqual([[true], [false]])
      })

      it.each([
        ['mapi', 'graph', 'mapi_graph'],
        ['mapi', 'ews', 'mapi'],
      ])('protocol %s/%s is sent as %s', async (protocol, mapiConnectType, sent) => {
        const w = mountForm(base({ protocol, mapiConnectType, emailProvider: 'other' }))
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await flushPromises()
        expect(open.mock.calls[0][0]).toContain(`protocol=${sent}`)
      })

      it('still signs in when validation rejects but name, email and protocol are filled', async () => {
        mocks.validate.mockRejectedValue(new Error('invalid'))
        const w = mountForm()
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await flushPromises()
        expect(open).toHaveBeenCalled()
      })

      it('reverts to "other" without opening the popup when required fields are missing', async () => {
        mocks.validate.mockRejectedValue(new Error('invalid'))
        const w = mountForm(base({ name: '' }))
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await flushPromises()
        expect(open).not.toHaveBeenCalled()
        expect(fd(w).emailProvider).toBe('other')
      })

      it('waits for the consent code by polling every two seconds', async () => {
        vi.useFakeTimers()
        open.mockImplementation(() => popup)
        const w = mountForm()
        w.findComponent(stubs.RadioCard).vm.$emit('update:modelValue', 'outlook')
        await vi.advanceTimersByTimeAsync(0)
        expect(popup.close).not.toHaveBeenCalled()
        localStorage.setItem('app:oauth.code', 'LATE')
        await vi.advanceTimersByTimeAsync(2000)
        expect(popup.close).toHaveBeenCalled()
        expect(fd(w).code).toBe('LATE')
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
      expect(w.emitted('save')[0][0]).toMatchObject({
        name: 'N',
        email: 'a@b.c',
        emailProvider: 'other',
      })
    })

    it('blocks saving when an address is both allowed and ignored', async () => {
      const w = mountForm(
        base({ emailFilter: { allowEmails: ['x@y.z'], ignoreEmails: ['x@y.z'] } })
      )
      await submit(w)
      expect(w.emitted('save')).toBeUndefined()
      expect(w.find('.confirm').attributes('data-open')).toBe('false')
    })

    it('starts oauth and saves automatically for an outlook config without a code', async () => {
      vi.spyOn(window, 'open').mockImplementation(() => {
        localStorage.setItem('app:oauth.code', 'AUTO')
        return { close: vi.fn() }
      })
      const w = mountForm(base({ emailProvider: 'outlook' }))
      await submit(w)
      expect(w.emitted('save')[0][0]).toMatchObject({ code: 'AUTO', emailProvider: 'outlook' })
    })

    it('saves an outlook config that already has a code without opening oauth', async () => {
      const open = vi.spyOn(window, 'open')
      const w = mountForm(base({ emailProvider: 'outlook', code: 'HAVE' }))
      await submit(w)
      expect(open).not.toHaveBeenCalled()
      expect(w.emitted('save')[0][0].code).toBe('HAVE')
    })

    it('asks for confirmation when an existing config changes its connection type', async () => {
      const w = mountForm(base({ id: 1, protocol: 'mapi', mapiConnectType: 'graph' }))
      fd(w).mapiConnectType = 'ews'
      await submit(w)
      expect(w.find('.confirm').attributes('data-open')).toBe('true')
      expect(w.emitted('save')).toBeUndefined()
      w.findComponent(stubs.FlotoConfirmModal).vm.$emit('cancel')
      await flushPromises()
      expect(w.find('.confirm').attributes('data-open')).toBe('false')
      expect(w.emitted('save')).toBeUndefined()
    })

    it('saves after the change is confirmed', async () => {
      const w = mountForm(base({ id: 1, protocol: 'mapi', mapiConnectType: 'graph' }))
      fd(w).mapiConnectType = 'ews'
      await submit(w)
      w.findComponent(stubs.FlotoConfirmModal).vm.$emit('confirm')
      await flushPromises()
      expect(w.find('.confirm').attributes('data-open')).toBe('false')
      expect(w.emitted('save')[0][0].mapiConnectType).toBe('ews')
    })

    it.each([
      ['a new config', { mapiConnectType: 'ews' }],
      ['an unchanged connection type', { id: 1 }],
      ['a re-authorised connection (code present)', { id: 1, code: 'C' }],
    ])('does not ask for confirmation for %s', async (_n, extra) => {
      const w = mountForm(base(extra))
      if (extra.code) fd(w).mapiConnectType = 'ews'
      await submit(w)
      expect(w.find('.confirm').attributes('data-open')).toBe('false')
      expect(w.emitted('save')).toHaveLength(1)
    })
  })
})
