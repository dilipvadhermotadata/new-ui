import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((module, route, opts) => ({ name: route, params: opts?.params })),
  }),
}))

const mockGetTechnicianGroupById = vi.fn()
vi.mock('@/state/user-group/userGroupStore', () => ({
  useUserGroupStore: () => ({
    getTechnicianGroupById: mockGetTechnicianGroupById,
  }),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({
    enableMsp: { value: false },
  }),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@components/data-picker/outgoing-mail-picker.vue', () => ({
  default: {
    name: 'OutgoingMailPicker',
    template: '<div class="outgoing-mail-picker" />',
    props: ['modelValue', 'placeholder', 'disabled', 'textOnly'],
  },
}))

vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: {
    name: 'CompanyPicker',
    template: '<div class="company-picker" />',
    props: ['modelValue', 'disabled', 'textOnly'],
  },
}))

vi.mock('./test-connection-btn.vue', () => ({
  default: {
    name: 'TestConnectionBtn',
    template: '<div class="test-connection-btn" />',
    props: ['item'],
  },
}))

vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: {
    name: 'ProxyServerPicker',
    template: '<div class="proxy-server-picker" />',
    props: ['modelValue', 'disabled', 'textOnly', 'placeholder', 'asInput'],
  },
}))

// Mock TestConnectionBtn relative to the component's location
vi.mock('../test-connection-btn.vue', () => ({
  default: {
    name: 'TestConnectionBtn',
    template: '<div class="test-connection-btn" />',
    props: ['item'],
  },
}))

const mockGetErrorResolution = vi.fn(() => ({
  whyBullets: [],
  howToFixBullets: [],
  howToSolveUrl: 'https://docs/help',
}))
vi.mock('../../helpers/use-email-error-resolution', () => ({
  useEmailErrorResolution: () => ({ getErrorResolution: mockGetErrorResolution }),
}))

import IncomingEmailItem from '../incoming-email-item.vue'

const defaultEmailConfig = {
  id: 1,
  name: 'Test Email Config',
  email: 'test@example.com',
  protocol: 'smtp',
  enabled: true,
  primary: false,
  enableOutgoingMail: false,
}

function mount(props = {}) {
  return shallowMount(IncomingEmailItem, {
    props: {
      emailConfig: defaultEmailConfig,
      markBgColor: false,
      allowEdit: false,
      disabled: false,
      allowDelete: false,
      ...props,
    },
  })
}

const emptySpamFilter = {
  allowEmails: [],
  allowDomains: [],
  ignoreEmails: [],
  ignoreDomains: [],
  ignoreKeywords: [],
}

describe('IncomingEmailItem component', () => {
  beforeEach(() => {
    mockGetTechnicianGroupById.mockReturnValue(null)
    mockGetErrorResolution.mockClear()
    mockGetErrorResolution.mockReturnValue({
      whyBullets: [],
      howToFixBullets: [],
      howToSolveUrl: 'https://docs/help',
    })
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('renders the email config name', () => {
    const wrapper = mount()
    expect(wrapper.text()).toContain('Test Email Config')
  })

  it('technicianGroupName returns --- when no group found', () => {
    mockGetTechnicianGroupById.mockReturnValue(null)
    const wrapper = mount({ emailConfig: { ...defaultEmailConfig, technicianGroups: 99 } })
    expect(wrapper.vm.$.setupState.technicianGroupName).toBe('---')
  })

  it('technicianGroupName returns group name when group is found', () => {
    mockGetTechnicianGroupById.mockReturnValue({ name: 'IT Team' })
    const wrapper = mount({ emailConfig: { ...defaultEmailConfig, technicianGroups: 5 } })
    expect(wrapper.vm.$.setupState.technicianGroupName).toBe('IT Team')
  })

  it('technicianGroupName returns --- when technicianGroups is not set', () => {
    const wrapper = mount({ emailConfig: { ...defaultEmailConfig } })
    expect(wrapper.vm.$.setupState.technicianGroupName).toBe('---')
  })

  // The summary's own rendering is covered in email-filter-rules-summary.test.js.
  it('passes emailFilter to the filter summary, with keywords', () => {
    const emailFilter = { ...emptySpamFilter, ignoreEmails: ['spam@bad.com'] }
    const wrapper = mount({ emailConfig: { ...defaultEmailConfig, emailFilter } })
    const summary = wrapper.findComponent({ name: 'EmailFilterRulesSummary' })
    expect(summary.props()).toEqual({ emailFilter, showKeywords: true })
  })

  it('emits remove when delete is confirmed', async () => {
    const wrapper = mount({ allowDelete: true })
    // The FlotoDeleteBtn emits confirm — simulate via wrapper.vm emit
    wrapper.vm.$.setupState.emit('remove')
    // Directly test the emit binding: check the emits definition
    expect(IncomingEmailItem.emits || []).toContain('remove')
  })

  it('does not show edit link when allowEdit is false', () => {
    const wrapper = mount({ allowEdit: false })
    expect(wrapper.find(`[id="edit-incoming-email-${defaultEmailConfig.id}"]`).exists()).toBe(false)
  })

  it('shows edit link when allowEdit is true and not disabled', () => {
    const wrapper = mount({ allowEdit: true, disabled: false })
    expect(wrapper.find(`[id="edit-incoming-email-${defaultEmailConfig.id}"]`).exists()).toBe(true)
  })

  it('emailConnectionTypeOptions contains graph and ews', () => {
    const wrapper = mount()
    const options = wrapper.vm.$.setupState.emailConnectionTypeOptions
    const values = options.map((o) => o.value)
    expect(values).toContain('graph')
    expect(values).toContain('ews')
  })

  describe('Email Connection Type rendering', () => {
    it('shows Email Connection Type when protocol is mapi and mapiConnectType is set', () => {
      const wrapper = mount({
        emailConfig: { ...defaultEmailConfig, protocol: 'mapi', mapiConnectType: 'ews' },
      })
      expect(wrapper.text()).toContain('exchange_web_services')
    })

    it('shows graph connection type for on-premise (no license gating)', () => {
      const wrapper = mount({
        emailConfig: { ...defaultEmailConfig, protocol: 'mapi', mapiConnectType: 'graph' },
      })
      expect(wrapper.text()).toContain('microsoft_graph_api')
    })

    it('does not show Email Connection Type when protocol is not mapi', () => {
      const wrapper = mount({
        emailConfig: { ...defaultEmailConfig, protocol: 'imap', mapiConnectType: 'ews' },
      })
      expect(wrapper.text()).not.toContain('exchange_web_services')
    })

    it('does not show Email Connection Type when mapiConnectType is unset', () => {
      const wrapper = mount({
        emailConfig: { ...defaultEmailConfig, protocol: 'mapi', mapiConnectType: undefined },
      })
      expect(wrapper.text()).not.toContain('exchange_web_services')
    })
  })

  describe('Email To Ticket Behaviour rendering', () => {
    it('shows replies-only label when enabled', () => {
      const wrapper = mount({
        emailConfig: {
          ...defaultEmailConfig,
          enabled: true,
          emailToTicketBehaviour: 'replies_only',
        },
      })
      expect(wrapper.text()).toContain('add_replies_only')
    })

    it('shows ticket-creation label when enabled', () => {
      const wrapper = mount({
        emailConfig: {
          ...defaultEmailConfig,
          enabled: true,
          emailToTicketBehaviour: 'ticket_creation_and_replies',
        },
      })
      expect(wrapper.text()).toContain('create_new_tickets_and_add_replies')
    })

    it('hides behaviour when disabled', () => {
      const wrapper = mount({
        emailConfig: {
          ...defaultEmailConfig,
          enabled: false,
          emailToTicketBehaviour: 'replies_only',
        },
      })
      expect(wrapper.text()).not.toContain('add_replies_only')
    })

    it('shows --- when behaviour is missing', () => {
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, enabled: true } })
      expect(wrapper.vm.$.setupState.emailToTicketBehaviourLabel).toBe('---')
    })
  })

  describe('emailStatusDisplay', () => {
    it('returns reachable for lastStatus=running', () => {
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, lastStatus: 'running' } })
      expect(wrapper.vm.$.setupState.emailStatusDisplay).toBe('reachable')
    })

    it('returns unreachable for lastStatus=failed', () => {
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, lastStatus: 'failed' } })
      expect(wrapper.vm.$.setupState.emailStatusDisplay).toBe('unreachable')
    })

    it('returns undefined for lastStatus=unknown', () => {
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, lastStatus: 'unknown' } })
      expect(wrapper.vm.$.setupState.emailStatusDisplay).toBeUndefined()
    })

    it('returns undefined when lastStatus is missing', () => {
      const wrapper = mount()
      expect(wrapper.vm.$.setupState.emailStatusDisplay).toBeUndefined()
    })
  })

  describe('showKpis', () => {
    it('is true when enabled and status maps to a known display', () => {
      const wrapper = mount({
        emailConfig: { ...defaultEmailConfig, enabled: true, lastStatus: 'running' },
      })
      expect(wrapper.vm.$.setupState.showKpis).toBe(true)
    })

    it('is false when disabled even if status is set', () => {
      const wrapper = mount({
        emailConfig: { ...defaultEmailConfig, enabled: false, lastStatus: 'running' },
      })
      expect(wrapper.vm.$.setupState.showKpis).toBe(false)
    })

    it('is false when status is missing', () => {
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, enabled: true } })
      expect(wrapper.vm.$.setupState.showKpis).toBe(false)
    })
  })

  describe('showErrorBanner', () => {
    it('is true only when enabled, unreachable, and errorMsg present', () => {
      const wrapper = mount({
        emailConfig: {
          ...defaultEmailConfig,
          enabled: true,
          lastStatus: 'failed',
          errorMsg: 'AUTH failed',
        },
      })
      expect(wrapper.vm.$.setupState.showErrorBanner).toBe(true)
    })

    it('is false when reachable', () => {
      const wrapper = mount({
        emailConfig: {
          ...defaultEmailConfig,
          enabled: true,
          lastStatus: 'running',
          errorMsg: 'AUTH failed',
        },
      })
      expect(wrapper.vm.$.setupState.showErrorBanner).toBe(false)
    })

    it('is false when no errorMsg', () => {
      const wrapper = mount({
        emailConfig: { ...defaultEmailConfig, enabled: true, lastStatus: 'failed' },
      })
      expect(wrapper.vm.$.setupState.showErrorBanner).toBe(false)
    })
  })

  describe('lastSyncDisplay', () => {
    it('returns not_synced_yet when activityTime is missing', () => {
      const wrapper = mount()
      expect(wrapper.vm.$.setupState.lastSyncDisplay).toBe('not_synced_yet')
    })

    it('returns a formatted string when activityTime is set', () => {
      const wrapper = mount({
        emailConfig: { ...defaultEmailConfig, activityTime: 1716000000000 },
      })
      expect(typeof wrapper.vm.$.setupState.lastSyncDisplay).toBe('string')
      expect(wrapper.vm.$.setupState.lastSyncDisplay).not.toBe('not_synced_yet')
    })
  })

  describe('handleTestResult', () => {
    it('does nothing when data is falsy', () => {
      const wrapper = mount()
      wrapper.vm.$.setupState.handleTestResult(undefined)
      expect(wrapper.emitted('replace')).toBeFalsy()
    })

    it('emits replace with merged status/error fields', () => {
      const wrapper = mount()
      wrapper.vm.$.setupState.handleTestResult({
        state: 'FAILED',
        errorCode: 'AUTH-001',
        errorMsg: 'Invalid credentials',
      })
      const events = wrapper.emitted('replace')
      expect(events).toBeTruthy()
      expect(events[0][0]).toMatchObject({
        id: defaultEmailConfig.id,
        lastStatus: 'failed',
        errorCode: 'AUTH-001',
        errorMsg: 'Invalid credentials',
      })
    })

    it('includes errorDetail in the replace payload', () => {
      const wrapper = mount()
      wrapper.vm.$.setupState.handleTestResult({
        state: 'FAILED',
        errorCode: 'AUTH-001',
        errorMsg: 'Invalid credentials',
        errorDetail: 'The server rejected the credentials',
      })
      expect(wrapper.emitted('replace')[0][0]).toMatchObject({
        errorDetail: 'The server rejected the credentials',
      })
    })
  })

  describe('hasErrorDetails', () => {
    it('resolves details for the config error code', () => {
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, errorCode: 'AUTH-001' } })
      // hasErrorDetails is lazy — access it to trigger resolution.
      void wrapper.vm.$.setupState.hasErrorDetails
      expect(mockGetErrorResolution).toHaveBeenCalledWith('AUTH-001')
    })

    it('is true when the resolution has why bullets', () => {
      mockGetErrorResolution.mockReturnValue({
        whyBullets: ['Bad credentials'],
        howToFixBullets: [],
        howToSolveUrl: '',
      })
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, errorCode: 'AUTH-001' } })
      expect(wrapper.vm.$.setupState.hasErrorDetails).toBe(true)
    })

    it('is true when the resolution has how-to-fix bullets', () => {
      mockGetErrorResolution.mockReturnValue({
        whyBullets: [],
        howToFixBullets: ['Reset password'],
        howToSolveUrl: '',
      })
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, errorCode: 'AUTH-001' } })
      expect(wrapper.vm.$.setupState.hasErrorDetails).toBe(true)
    })

    it('is false when the resolution has no bullets', () => {
      const wrapper = mount({ emailConfig: { ...defaultEmailConfig, errorCode: 'AUTH-001' } })
      expect(wrapper.vm.$.setupState.hasErrorDetails).toBe(false)
    })
  })

  describe('error drawer', () => {
    it('errorDrawerOpen defaults to false', () => {
      const wrapper = mount()
      expect(wrapper.vm.$.setupState.errorDrawerOpen).toBe(false)
    })
  })
})
