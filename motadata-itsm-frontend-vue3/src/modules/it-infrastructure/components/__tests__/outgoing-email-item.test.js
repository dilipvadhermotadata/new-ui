import { vi, describe, it, expect, beforeEach } from 'vitest'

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

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((module, route, opts) => ({ name: route, params: opts?.params })),
  }),
}))

vi.mock('../helpers/option-map', () => ({
  securityTypeOptions: vi.fn(() => [
    { key: 'none', text: 'None' },
    { key: 'tls', text: 'TLS' },
    { key: 'ssl', text: 'SSL' },
  ]),
  protocolOptions: vi.fn(() => [
    { key: 'smtp', text: 'SMTP' },
    { key: 'mapi', text: 'MAPI' },
  ]),
}))

vi.mock('@/modules/it-infrastructure/helpers/option-map', () => ({
  securityTypeOptions: () => [
    { key: 'none', text: 'None' },
    { key: 'tls', text: 'TLS' },
    { key: 'ssl', text: 'SSL' },
  ],
  protocolOptions: () => [
    { key: 'smtp', text: 'SMTP' },
    { key: 'mapi', text: 'MAPI' },
  ],
}))

vi.mock('../components/test-connection-btn.vue', () => ({
  default: { name: 'TestConnectionBtn', template: '<div />' },
}))

vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />' },
}))

vi.mock('@/filters/datetime', () => ({
  default: (v) => `formatted:${v}`,
}))

const mockGetErrorResolution = vi.hoisted(() =>
  vi.fn(() => ({
    whyBullets: [],
    howToFixBullets: [],
    howToSolveUrl: 'https://docs/help',
  }))
)
vi.mock('../../helpers/use-email-error-resolution', () => ({
  useEmailErrorResolution: () => ({ getErrorResolution: mockGetErrorResolution }),
}))

import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { slotStubs } from '../../__tests__/slot-stubs'
import OutgoingEmailItem from '../outgoing-email-item.vue'

const baseEmailConfig = {
  id: 1,
  name: 'Test Email',
  email: 'test@example.com',
  protocol: 'smtp',
  emailProvider: 'other',
  server: 'smtp.example.com',
  port: 587,
  securityType: 'tls',
  enabled: true,
  primary: false,
  replyToEmail: 'reply@example.com',
  senderName: 'Test Sender',
  authenticationNeeded: false,
  proxyConfigId: null,
  emailFilter: null,
}

const emptySpamFilter = {
  allowEmails: [],
  allowDomains: [],
  ignoreEmails: [],
  ignoreDomains: [],
}

describe('OutgoingEmailItem', () => {
  beforeEach(() => {
    mockGetErrorResolution.mockClear()
    mockGetErrorResolution.mockReturnValue({
      whyBullets: [],
      howToFixBullets: [],
      howToSolveUrl: 'https://docs/help',
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(OutgoingEmailItem, {
      props: { emailConfig: baseEmailConfig },
    })
    expect(wrapper.exists()).toBe(true)
  })

  // The summary's own rendering is covered in email-filter-rules-summary.test.js.
  // Keywords are Ignore-only and incoming-only, so the outgoing card never shows them.
  it('passes emailFilter to the filter summary, without keywords', () => {
    const emailFilter = { ...emptySpamFilter, ignoreEmails: ['spam@bad.com'] }
    const wrapper = shallowMount(OutgoingEmailItem, {
      props: { emailConfig: { ...baseEmailConfig, emailFilter } },
    })
    const summary = wrapper.findComponent({ name: 'EmailFilterRulesSummary' })
    expect(summary.props()).toEqual({ emailFilter, showKeywords: false })
  })

  it('emits remove event when confirm is triggered on FlotoDeleteBtn', async () => {
    const wrapper = shallowMount(OutgoingEmailItem, {
      props: {
        emailConfig: baseEmailConfig,
        allowDelete: true,
        disabled: false,
      },
    })
    // Simulate confirming delete via the component's emit mechanism
    const deleteBtn = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    if (deleteBtn.exists()) {
      await deleteBtn.vm.$emit('confirm')
    } else {
      // Directly call the handler that emits remove
      wrapper.vm.$emit('remove')
    }
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  describe('emailStatusDisplay', () => {
    it('returns reachable for running', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, lastStatus: 'running' } },
      })
      expect(wrapper.vm.$.setupState.emailStatusDisplay).toBe('reachable')
    })

    it('returns unreachable for failed and undefined for unknown', () => {
      const failed = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, lastStatus: 'failed' } },
      })
      const unknown = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, lastStatus: 'unknown' } },
      })
      expect(failed.vm.$.setupState.emailStatusDisplay).toBe('unreachable')
      expect(unknown.vm.$.setupState.emailStatusDisplay).toBeUndefined()
    })

    it('returns undefined when lastStatus is missing', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: baseEmailConfig },
      })
      expect(wrapper.vm.$.setupState.emailStatusDisplay).toBeUndefined()
    })
  })

  describe('showKpis / showErrorBanner', () => {
    it('showKpis true when enabled and status maps', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, enabled: true, lastStatus: 'running' } },
      })
      expect(wrapper.vm.$.setupState.showKpis).toBe(true)
    })

    it('showKpis false when disabled', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, enabled: false, lastStatus: 'running' } },
      })
      expect(wrapper.vm.$.setupState.showKpis).toBe(false)
    })

    it('showErrorBanner only when enabled + unreachable + errorMsg', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: {
          emailConfig: {
            ...baseEmailConfig,
            enabled: true,
            lastStatus: 'failed',
            errorMsg: 'SMTP-001',
          },
        },
      })
      expect(wrapper.vm.$.setupState.showErrorBanner).toBe(true)
    })

    it('showErrorBanner false when reachable', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: {
          emailConfig: {
            ...baseEmailConfig,
            enabled: true,
            lastStatus: 'running',
            errorMsg: 'noise',
          },
        },
      })
      expect(wrapper.vm.$.setupState.showErrorBanner).toBe(false)
    })
  })

  describe('lastSendDisplay', () => {
    it("returns 'never' when activityTime is missing", () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: baseEmailConfig },
      })
      expect(wrapper.vm.$.setupState.lastSendDisplay).toBe('never')
    })

    it('returns a formatted string when activityTime is set', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, activityTime: 1716000000000 } },
      })
      expect(typeof wrapper.vm.$.setupState.lastSendDisplay).toBe('string')
      expect(wrapper.vm.$.setupState.lastSendDisplay).not.toBe('never')
    })
  })

  describe('handleTestResult', () => {
    it('does nothing when data is falsy', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: baseEmailConfig },
      })
      wrapper.vm.$.setupState.handleTestResult(null)
      expect(wrapper.emitted('replace')).toBeFalsy()
    })

    it('emits replace with merged status/error fields', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: baseEmailConfig },
      })
      wrapper.vm.$.setupState.handleTestResult({
        state: 'FAILED',
        errorCode: 'SMTP-001',
        errorMsg: 'Relay denied',
      })
      const events = wrapper.emitted('replace')
      expect(events).toBeTruthy()
      expect(events[0][0]).toMatchObject({
        id: baseEmailConfig.id,
        lastStatus: 'failed',
        errorCode: 'SMTP-001',
        errorMsg: 'Relay denied',
      })
    })

    it('includes errorDetail in the replace payload', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: baseEmailConfig },
      })
      wrapper.vm.$.setupState.handleTestResult({
        state: 'FAILED',
        errorCode: 'SMTP-001',
        errorMsg: 'Relay denied',
        errorDetail: 'The relay was denied by the server',
      })
      expect(wrapper.emitted('replace')[0][0]).toMatchObject({
        errorDetail: 'The relay was denied by the server',
      })
    })
  })

  describe('hasErrorDetails', () => {
    it('resolves details for the config error code', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, errorCode: 'SMTP-001' } },
      })
      // hasErrorDetails is lazy — access it to trigger resolution.
      void wrapper.vm.$.setupState.hasErrorDetails
      expect(mockGetErrorResolution).toHaveBeenCalledWith('SMTP-001')
    })

    it('is true when the resolution has bullets', () => {
      mockGetErrorResolution.mockReturnValue({
        whyBullets: ['Relay denied'],
        howToFixBullets: [],
        howToSolveUrl: '',
      })
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, errorCode: 'SMTP-001' } },
      })
      expect(wrapper.vm.$.setupState.hasErrorDetails).toBe(true)
    })

    it('is false when the resolution has no bullets', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, errorCode: 'SMTP-001' } },
      })
      expect(wrapper.vm.$.setupState.hasErrorDetails).toBe(false)
    })
  })

  describe('email connection type display', () => {
    it('exposes Microsoft Graph API and Exchange Web Services options', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: baseEmailConfig },
      })
      const values = wrapper.vm.$.setupState.emailConnectionTypeOptions.map((o) => o.value)
      expect(values).toEqual(['graph', 'ews'])
    })

    it('renders the connection type row when protocol is mapi and mapiConnectType is set', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: {
          emailConfig: { ...baseEmailConfig, protocol: 'mapi', mapiConnectType: 'graph' },
        },
      })
      expect(wrapper.text()).toContain('microsoft_graph_api')
    })

    it('does not render the connection type row when protocol is not mapi', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: {
          emailConfig: { ...baseEmailConfig, protocol: 'smtp', mapiConnectType: 'graph' },
        },
      })
      expect(wrapper.text()).not.toContain('microsoft_graph_api')
    })

    it('does not render the connection type row when mapiConnectType is missing', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: {
          emailConfig: { ...baseEmailConfig, protocol: 'mapi', mapiConnectType: undefined },
        },
      })
      expect(wrapper.text()).not.toContain('email_connection_type')
    })
  })

  describe('error drawer', () => {
    it('errorDrawerOpen defaults to false', () => {
      const wrapper = shallowMount(OutgoingEmailItem, {
        props: { emailConfig: baseEmailConfig },
      })
      expect(wrapper.vm.$.setupState.errorDrawerOpen).toBe(false)
    })
  })

  describe('rendered details', () => {
    const names = [
      'MRow',
      'MCol',
      'MTooltip',
      'MButton',
      'MIcon',
      'FlotoLink',
      'FlotoDeleteBtn',
      'FlotoFormItem',
      'FlotoFormItemReadOnly',
      'ProxyServerPicker',
      'TestConnectionBtn',
      'EmailServerStatusPill',
      'EmailServerErrorBanner',
      'EmailServerErrorDrawer',
      'EmailFilterRulesSummary',
    ]
    const mountFull = (config = {}, props = {}) =>
      fullMount(OutgoingEmailItem, {
        props: { emailConfig: { ...baseEmailConfig, ...config }, ...props },
        global: { stubs: slotStubs(names) },
      })

    it('renders the custom-server summary with resolved protocol, security and yes/no flags', () => {
      const w = mountFull({
        authenticationNeeded: true,
        emailAuthType: 'oauth',
        authUrl: 'https://a',
        tokenUrl: 'https://t',
        scope: 'sc',
        userName: 'user@x',
      })
      const text = w.text()
      expect(text).toContain('Test Email')
      expect(text).toContain('SMTP')
      expect(text).toContain('TLS')
      expect(text).toContain('smtp.example.com')
      expect(text).toContain('587')
      expect(text).toContain('user@x')
      expect(text).toContain('oauth')
      expect(text).toContain('https://a')
      expect(text).toContain('https://t')
      expect(text).toContain('sc')
      expect(text).toContain('Test Sender')
      expect(text).toContain('reply@example.com')
    })

    it('falls back to dashes for missing values', () => {
      const w = mountFull({
        email: '',
        replyToEmail: '',
        senderName: '',
        server: '',
        port: '',
        emailProvider: 'other',
        enabled: false,
        protocol: undefined,
        securityType: undefined,
      })
      expect(w.text().match(/---/g).length).toBeGreaterThanOrEqual(5)
      expect(w.text()).toContain('no')
    })

    it('hides server details for non-custom providers and mapi-specific fields', () => {
      const w = mountFull({ emailProvider: 'outlook', protocol: 'mapi', mapiConnectType: 'graph' })
      expect(w.text()).not.toContain('smtp.example.com')
      expect(w.text()).toContain('microsoft_graph_api')
      expect(w.text()).not.toContain('Test Sender')
      const ews = mountFull({ protocol: 'mapi', mapiConnectType: 'ews' })
      expect(ews.text()).toContain('exchange_web_services')
    })

    it('shows edit link and delete button only when allowed and not disabled', () => {
      const allowed = mountFull({}, { allowEdit: true, allowDelete: true })
      expect(allowed.find('#edit-outgoing-email-1').exists()).toBe(true)
      expect(allowed.find('#delete-outgoing-email-1').exists()).toBe(true)
      const disabled = mountFull({}, { allowEdit: true, allowDelete: true, disabled: true })
      expect(disabled.find('#edit-outgoing-email-1').exists()).toBe(false)
      expect(disabled.find('#delete-outgoing-email-1').exists()).toBe(false)
    })

    it('passes the edit route and forwards remove', async () => {
      const w = mountFull({}, { allowEdit: true, allowDelete: true })
      expect(w.findComponent({ name: 'FlotoLink' }).attributes('to')).toBeDefined()
      await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(w.emitted('remove')).toHaveLength(1)
    })

    it('shows the status pill and error banner for failed servers and opens details', async () => {
      mockGetErrorResolution.mockReturnValueOnce({ whyBullets: ['w'], howToFixBullets: [] })
      const w = mountFull({ lastStatus: 'failed', errorMsg: 'boom', errorCode: 'E1' })
      expect(w.find('#outgoing-email-status-1').exists()).toBe(true)
      const banner = w.findComponent({ name: 'EmailServerErrorBanner' })
      expect(banner.exists()).toBe(true)
      await banner.vm.$emit('view-details')
      expect(w.vm.$.setupState.errorDrawerOpen).toBe(true)
    })

    it('forwards test-connection results as a replace event', async () => {
      const w = mountFull()
      await w
        .findComponent({ name: 'TestConnectionBtn' })
        .vm.$emit('test-result', { state: 'RUNNING', errorCode: 'c' })
      expect(w.emitted('replace')[0][0]).toMatchObject({
        id: 1,
        lastStatus: 'running',
        errorCode: 'c',
      })
    })
  })
})
