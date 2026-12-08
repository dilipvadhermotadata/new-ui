import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'

const mocks = vi.hoisted(() => ({
  enableMsp: null,
  getGroup: vi.fn(),
  getRoute: vi.fn(),
  getErrorResolution: vi.fn(),
  timeago: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${p.item}` : k),
    tc: (k) => `tc:${k}`,
    __t: (k) => `__${k}`,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: (...a) => mocks.getRoute(...a) }),
}))
vi.mock('@/state/user-group/userGroupStore', () => ({
  useUserGroupStore: () => ({ getTechnicianGroupById: (...a) => mocks.getGroup(...a) }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: mocks.enableMsp }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (...a) => mocks.timeago(...a) }))
vi.mock('../../helpers/use-email-error-resolution', () => ({
  useEmailErrorResolution: () => ({ getErrorResolution: (...a) => mocks.getErrorResolution(...a) }),
}))

import Item from '../incoming-email-item.vue'

mocks.enableMsp = ref(false)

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
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: true,
  MButton: { template: '<button><slot /></button>' },
  MTooltip: { template: '<div><slot name="trigger" /><span class="tip"><slot /></span></div>' },
  EmailServerStatusPill: defineComponent({
    name: 'EmailServerStatusPill',
    props: ['status'],
    setup: (p) => () => h('span', { class: 'pill' }, p.status),
  }),
  TestConnectionBtn: leaf('TestConnectionBtn', ['item'], ['test-result']),
  FlotoLink: defineComponent({
    name: 'FlotoLink',
    props: ['to'],
    setup:
      (p, { slots }) =>
      () =>
        h('a', { class: 'edit-link' }, slots.default?.()),
  }),
  FlotoDeleteBtn: leaf('FlotoDeleteBtn', ['message'], ['confirm']),
  FlotoFormItem: defineComponent({
    name: 'FlotoFormItem',
    props: ['label'],
    setup:
      (p, { slots }) =>
      () =>
        h('div', { class: 'fi', 'data-label': p.label }, slots.default?.()),
  }),
  FlotoFormItemReadOnly: defineComponent({
    name: 'FlotoFormItemReadOnly',
    props: ['label'],
    setup:
      (p, { slots }) =>
      () =>
        h('div', { class: 'fi', 'data-label': p.label }, slots.default?.()),
  }),
  OutgoingMailPicker: leaf('OutgoingMailPicker', ['modelValue']),
  FlotoCategoryPicker: leaf('FlotoCategoryPicker', ['modelValue', 'moduleName']),
  ProxyServerPicker: leaf('ProxyServerPicker', ['modelValue']),
  CompanyPicker: leaf('CompanyPicker', ['modelValue']),
  EmailFilterRulesSummary: leaf('EmailFilterRulesSummary', ['emailFilter']),
  EmailServerErrorBanner: defineComponent({
    name: 'EmailServerErrorBanner',
    props: ['errorCode', 'message', 'showViewDetails'],
    emits: ['view-details'],
    setup: () => () => h('div', { class: 'banner' }),
  }),
  EmailServerErrorDrawer: defineComponent({
    name: 'EmailServerErrorDrawer',
    props: ['open', 'errorCode', 'errorDetail'],
    emits: ['update:open'],
    setup: () => () => h('div', { class: 'drawer' }),
  }),
}

const mountItem = (emailConfig = {}, props = {}) =>
  mount(Item, {
    props: { emailConfig: { id: 1, name: 'Inbox', ...emailConfig }, ...props },
    global: { stubs },
  })

const field = (w, label) => {
  const el = w.findAll('.fi').find((f) => f.attributes('data-label') === label)
  return el ? el.text() : undefined
}

describe('IncomingEmailItem branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.enableMsp.value = false
    mocks.getGroup.mockReturnValue(undefined)
    mocks.getRoute.mockImplementation((m, r, o) => ({ m, r, o }))
    mocks.getErrorResolution.mockReturnValue({ whyBullets: [], howToFixBullets: [] })
    mocks.timeago.mockReturnValue('2 min ago')
  })

  describe('plain details', () => {
    it.each([
      ['email', 'tc:email', 'a@b.c', 'a@b.c', '---'],
      ['protocol', 'protocol', 'imap', 'imap', '---'],
    ])('%s falls back to a dash', (key, label, value, shown, dash) => {
      expect(field(mountItem({ [key]: value }), label)).toBe(shown)
      expect(field(mountItem({ [key]: '' }), label)).toBe(dash)
    })

    it.each([
      ['enabled', 'enabled'],
      ['primary', 'primary'],
      ['enableOutgoingMail', 'tc:outgoing_email_server'],
      ['idle', 'tc:real_time_scanning'],
    ])('%s renders yes/no', (key, label) => {
      expect(field(mountItem({ [key]: true }), label)).toBe('yes')
      expect(field(mountItem({ [key]: false }), label)).toBe('no')
    })

    it('shows the technician group name, a dash when unknown or unset', () => {
      mocks.getGroup.mockReturnValue({ name: 'L1' })
      expect(field(mountItem({ technicianGroups: 3 }), 'technician_group')).toBe('L1')
      expect(mocks.getGroup).toHaveBeenCalledWith(3)
      mocks.getGroup.mockReturnValue(undefined)
      expect(field(mountItem({ technicianGroups: 3 }), 'technician_group')).toBe('---')
      expect(field(mountItem({}), 'technician_group')).toBe('---')
    })

    it('renders the name', () => {
      expect(mountItem({ name: 'Support' }).find('h5').text()).toBe('Support')
    })
  })

  describe('mapi connection type', () => {
    it.each([
      [{ protocol: 'mapi', mapiConnectType: 'graph' }, 'microsoft_graph_api'],
      [{ protocol: 'mapi', mapiConnectType: 'ews' }, 'exchange_web_services'],
      [{ protocol: 'mapi', mapiConnectType: 'other' }, ''],
    ])('%j shows "%s"', (cfg, text) => {
      expect(field(mountItem(cfg), 'tc:email_connection_type')).toBe(text)
    })

    it.each([[{ protocol: 'imap', mapiConnectType: 'graph' }], [{ protocol: 'mapi' }]])(
      'is hidden for %j',
      (cfg) => {
        expect(field(mountItem(cfg), 'tc:email_connection_type')).toBeUndefined()
      }
    )
  })

  describe('custom server details', () => {
    it('hides server specifics for non-"other" providers', () => {
      const w = mountItem({ emailProvider: 'outlook', userName: 'u', server: 's' })
      expect(field(w, 'username')).toBeUndefined()
      expect(field(w, 'server')).toBeUndefined()
    })

    it('shows server specifics with dash fallbacks', () => {
      const w = mountItem({ emailProvider: 'other', protocol: 'imap' })
      expect(['username', 'server', 'port', 'security_type'].map((l) => field(w, l))).toEqual([
        '---',
        '---',
        '---',
        '---',
      ])
      expect(field(w, 'tc:email_auth_type')).toBe('---')
    })

    it('shows the configured values', () => {
      const w = mountItem({
        emailProvider: 'other',
        protocol: 'imap',
        userName: 'u@x',
        server: 'imap.x',
        port: 993,
        securityType: 'ssl',
        emailAuthType: 'oauth',
      })
      expect(['username', 'server', 'port', 'security_type'].map((l) => field(w, l))).toEqual([
        'u@x',
        'imap.x',
        '993',
        'ssl',
      ])
      expect(field(w, 'tc:email_auth_type')).toBe('tc:oauth')
    })

    it('omits port and security for MAPI', () => {
      const w = mountItem({ emailProvider: 'other', protocol: 'mapi', mapiConnectType: 'graph' })
      expect(field(w, 'port')).toBeUndefined()
      expect(field(w, 'security_type')).toBeUndefined()
    })

    it.each([
      ['authUrl', 'tc:auth_url'],
      ['tokenUrl', 'tc:token_url'],
      ['scope', 'tc:scope'],
    ])('%s appears only when set', (key, label) => {
      expect(field(mountItem({ emailProvider: 'other', [key]: 'v' }), label)).toBe('v')
      expect(field(mountItem({ emailProvider: 'other' }), label)).toBeUndefined()
    })
  })

  describe('behaviour and outgoing server', () => {
    it.each([
      ['ticket_creation_and_replies', '__create_new_tickets_and_add_replies'],
      ['replies_only', '__add_replies_only'],
      ['bogus', '---'],
      [undefined, '---'],
    ])('behaviour %s renders %s', (behaviour, text) => {
      expect(
        field(
          mountItem({ enabled: true, emailToTicketBehaviour: behaviour }),
          '__email_to_ticket_behaviour'
        )
      ).toBe(text)
    })

    it('hides behaviour for disabled servers', () => {
      expect(field(mountItem({ enabled: false }), '__email_to_ticket_behaviour')).toBeUndefined()
    })

    it.each([
      [true, true],
      [false, false],
    ])('enableOutgoingMail=%s shows outgoing picker=%s', (enableOutgoingMail, shown) => {
      const w = mountItem({ enableOutgoingMail, outMailConfigID: 4 })
      expect(w.findComponent(stubs.OutgoingMailPicker).exists()).toBe(shown)
      if (shown) expect(w.findComponent(stubs.OutgoingMailPicker).props('modelValue')).toBe(4)
    })

    it('passes category, proxy and filter values to their readers', () => {
      const emailFilter = { allowEmails: ['x'] }
      const w = mountItem({ categoryId: 8, proxyConfigId: 9, emailFilter })
      expect(w.findComponent(stubs.FlotoCategoryPicker).props()).toMatchObject({
        modelValue: 8,
        moduleName: 'request',
      })
      expect(w.findComponent(stubs.ProxyServerPicker).props('modelValue')).toBe(9)
      expect(w.findComponent(stubs.EmailFilterRulesSummary).props('emailFilter')).toEqual(
        emailFilter
      )
    })

    it.each([[true], [false]])('msp=%s toggles the company reader', (msp) => {
      mocks.enableMsp.value = msp
      expect(mountItem({ companyId: 2 }).findComponent(stubs.CompanyPicker).exists()).toBe(msp)
    })
  })

  describe('status, KPIs and errors', () => {
    it.each([
      ['running', 'reachable'],
      ['failed', 'unreachable'],
    ])('status %s shows a %s pill', (lastStatus, pill) => {
      const w = mountItem({ enabled: true, lastStatus })
      expect(w.find('.pill').text()).toBe(pill)
      expect(w.find('.pill').exists()).toBe(true)
    })

    it.each([
      [{ enabled: true, lastStatus: 'unknown' }, false, true],
      [{ enabled: true }, false, false],
      [{ enabled: false, lastStatus: 'running' }, false, false],
    ])('%j -> pill=%s kpis=%s', (cfg, pill, kpis) => {
      const w = mountItem(cfg)
      expect(w.find('.pill').exists()).toBe(pill)
      expect(w.find('#incoming-email-inbound-queue-1').exists()).toBe(kpis)
    })

    it('shows queue size defaulting to zero', () => {
      expect(
        mountItem({ enabled: true, lastStatus: 'running' })
          .find('#incoming-email-inbound-queue-1')
          .text()
      ).toContain(': 0')
      expect(
        mountItem({ enabled: true, lastStatus: 'running', queueSize: 7 })
          .find('#incoming-email-inbound-queue-1')
          .text()
      ).toContain(': 7')
    })

    it.each([
      [undefined, 'not_synced_yet', 'not_synced_yet', null],
      [1000, 'dt:1000', '2 min ago', '2 min ago'],
      [1000, 'dt:1000', 'dt:1000', ''],
    ])('activityTime %s: tooltip "%s", relative "%s"', (activityTime, absolute, relative, ago) => {
      mocks.timeago.mockReturnValue(ago)
      const w = mountItem({ enabled: true, lastStatus: 'running', activityTime })
      expect(w.find('#incoming-email-last-sync-1').text()).toContain(relative)
      expect(w.findAll('.tip').at(-1).text()).toContain(absolute)
    })

    it.each([
      [{ enabled: true, lastStatus: 'failed', errorMsg: 'boom' }, true],
      [{ enabled: true, lastStatus: 'failed' }, false],
      [{ enabled: true, lastStatus: 'running', errorMsg: 'boom' }, false],
      [{ enabled: false, lastStatus: 'failed', errorMsg: 'boom' }, false],
    ])('%j error banner=%s', (cfg, shown) => {
      expect(mountItem(cfg).find('.banner').exists()).toBe(shown)
    })

    it.each([
      [{ whyBullets: ['a'], howToFixBullets: [] }, true],
      [{ whyBullets: [], howToFixBullets: ['b'] }, true],
      [{ whyBullets: [], howToFixBullets: [] }, false],
    ])('resolution %j -> view details=%s, and opens the drawer', async (resolution, canView) => {
      mocks.getErrorResolution.mockReturnValue(resolution)
      const w = mountItem({
        enabled: true,
        lastStatus: 'failed',
        errorMsg: 'x',
        errorCode: 'AUTH-001',
        errorDetail: 'detail',
      })
      const banner = w.findComponent(stubs.EmailServerErrorBanner)
      expect(mocks.getErrorResolution).toHaveBeenCalledWith('AUTH-001')
      expect(banner.props()).toMatchObject({
        showViewDetails: canView,
        errorCode: 'AUTH-001',
        message: 'x',
      })
      banner.vm.$emit('view-details')
      await w.vm.$nextTick()
      const drawer = w.findComponent(stubs.EmailServerErrorDrawer)
      expect(drawer.props()).toMatchObject({
        open: true,
        errorCode: 'AUTH-001',
        errorDetail: 'detail',
      })
      drawer.vm.$emit('update:open', false)
      await w.vm.$nextTick()
      expect(drawer.props('open')).toBe(false)
    })

    it('defaults drawer code and detail to empty strings', () => {
      const w = mountItem({})
      expect(w.findComponent(stubs.EmailServerErrorDrawer).props()).toMatchObject({
        errorCode: '',
        errorDetail: '',
      })
    })
  })

  describe('actions', () => {
    it.each([
      [{ allowEdit: true, disabled: false }, true],
      [{ allowEdit: false, disabled: false }, false],
      [{ allowEdit: true, disabled: true }, false],
    ])('%j edit link=%s', (props, shown) => {
      const w = mountItem({}, props)
      expect(w.find('#edit-incoming-email-1').exists()).toBe(shown)
      if (shown) {
        expect(mocks.getRoute).toHaveBeenCalledWith(
          'it-infrastructure',
          'incoming-email-config-edit',
          { params: { id: 1 } }
        )
      }
    })

    it.each([
      [{ allowDelete: true, disabled: false }, true],
      [{ allowDelete: false, disabled: false }, false],
      [{ allowDelete: true, disabled: true }, false],
    ])('%j delete=%s and emits remove on confirm', (props, shown) => {
      const w = mountItem({}, props)
      const del = w.findComponent(stubs.FlotoDeleteBtn)
      expect(del.exists()).toBe(shown)
      if (shown) {
        expect(del.props('message')).toBe('confirm_delete_item:tc:incoming_email_server')
        del.vm.$emit('confirm')
        expect(w.emitted('remove')).toHaveLength(1)
      }
    })

    it('replaces the config with the connection test outcome (state lower-cased)', () => {
      const cfg = { enabled: true, name: 'Inbox' }
      const w = mountItem(cfg)
      w.findComponent(stubs.TestConnectionBtn).vm.$emit('test-result', {
        state: 'FAILED',
        errorCode: 'E1',
        errorMsg: 'm',
        errorDetail: 'd',
      })
      expect(w.emitted('replace')[0][0]).toMatchObject({
        id: 1,
        name: 'Inbox',
        lastStatus: 'failed',
        errorCode: 'E1',
        errorMsg: 'm',
        errorDetail: 'd',
      })
    })

    it('ignores an empty test result', () => {
      const w = mountItem()
      w.findComponent(stubs.TestConnectionBtn).vm.$emit('test-result', undefined)
      expect(w.emitted('replace')).toBeUndefined()
    })

    it('tolerates a result with no state', () => {
      const w = mountItem()
      w.findComponent(stubs.TestConnectionBtn).vm.$emit('test-result', { errorCode: 'E' })
      expect(w.emitted('replace')[0][0].lastStatus).toBeUndefined()
    })
  })
})
