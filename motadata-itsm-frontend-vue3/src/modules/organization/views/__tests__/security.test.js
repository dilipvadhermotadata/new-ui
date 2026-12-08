import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
  },
}))

// Real refs so v-if auto-unwraps
vi.mock('@/state/organization/helpers', async () => {
  const { ref } = await import('vue')
  const multi = ref(false)
  globalThis.__multiTenantRef__ = multi
  return { useOrganizationComputed: () => ({ multiTenantEnabled: multi }) }
})
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  const am = ref([])
  const saas = ref(false)
  globalThis.__availableModulesRef__ = am
  globalThis.__isSaasApplicationRef__ = saas
  return { useLicenseComputed: () => ({ availableModules: am, isSaasApplication: saas }) }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  const g = ref(false)
  globalThis.__gdprComplianceRef__ = g
  return { usePreferenceComputed: () => ({ enabledGdprCompliance: g }) }
})

vi.mock('../../components/password-policy-form.vue', () => ({
  default: { name: 'PasswordPolicyForm', template: '<div />' },
}))
vi.mock('../../components/admin-audit/admin-audit.vue', () => ({
  default: { name: 'AdminAudit', template: '<div />' },
}))
vi.mock('../../components/admin-audit/operation-activity.vue', () => ({
  default: { name: 'OperationActivity', template: '<div />' },
}))
vi.mock('../../components/user-security.vue', () => ({
  default: { name: 'UserSecurity', template: '<div />' },
}))
vi.mock('../../components/admin-audit/pii-audit.vue', () => ({
  default: { name: 'PiiAudit', template: '<div />' },
}))
vi.mock('../../components/user-sessions.vue', () => ({
  default: { name: 'UserSessions', template: '<div />' },
}))
vi.mock('../../components/ip-address-restriction-list.vue', () => ({
  default: { name: 'IpAddressRestrictionList', template: '<div />' },
}))
vi.mock('../../components/admin-audit/tenant-audit.vue', () => ({
  default: { name: 'TenantAudit', template: '<div />' },
}))
vi.mock('../../components/admin-audit/email-audit.vue', () => ({
  default: { name: 'EmailAudit', template: '<div />' },
}))
vi.mock('../../components/admin-audit/scheduled-operation-audit.vue', () => ({
  default: { name: 'ScheduledOperationAudit', template: '<div />' },
}))
vi.mock('../../components/download-history.vue', () => ({
  default: { name: 'DownloadHistory', template: '<div />' },
}))
vi.mock('../../components/ssl-certificate/ssl-certificate-tab.vue', () => ({
  default: { name: 'SslCertificateTab', template: '<div />' },
}))

import SecurityView from '../security.vue'

const tabStubs = {
  AdminPage: { template: '<div><slot /></div>' },
  FlotoFixedView: { template: '<div><slot /></div>' },
  MTab: { name: 'MTab', template: '<div><slot /></div>', props: ['activeKey'] },
  MTabPane: { name: 'MTabPane', template: '<div><slot /></div>', props: ['tab'] },
}

describe('Security view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    globalThis.__multiTenantRef__.value = false
    globalThis.__availableModulesRef__.value = []
    globalThis.__gdprComplianceRef__.value = false
    globalThis.__isSaasApplicationRef__.value = false
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SecurityView)
    expect(wrapper.exists()).toBe(true)
  })

  it('has default currentTab of configuration_activity', () => {
    const wrapper = shallowMount(SecurityView)
    expect(wrapper.vm.currentTab).toBe('configuration_activity')
  })

  describe('isScheduledOperationAuditSupported computed', () => {
    it.each([['request'], ['problem'], ['change'], ['release'], ['project']])(
      'is true when %s module available',
      (mod) => {
        globalThis.__availableModulesRef__.value = [mod]
        const wrapper = shallowMount(SecurityView)
        expect(wrapper.vm.isScheduledOperationAuditSupported).toBe(true)
      }
    )

    it('is false when no licensed modules', () => {
      globalThis.__availableModulesRef__.value = []
      const wrapper = shallowMount(SecurityView)
      expect(wrapper.vm.isScheduledOperationAuditSupported).toBe(false)
    })
  })

  describe('conditional tab rendering', () => {
    it('renders AdminAudit when currentTab=configuration_activity (default)', () => {
      const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
      expect(wrapper.findComponent({ name: 'AdminAudit' }).exists()).toBe(true)
    })

    it('does NOT render TenantAudit tab when multiTenantEnabled is false', () => {
      globalThis.__multiTenantRef__.value = false
      const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
      expect(wrapper.findComponent({ name: 'TenantAudit' }).exists()).toBe(false)
    })

    it('renders TenantAudit tab pane when multiTenantEnabled is true and tab is active', async () => {
      globalThis.__multiTenantRef__.value = true
      const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
      wrapper.vm.$.setupState.currentTab = 'tenant_audit'
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'TenantAudit' }).exists()).toBe(true)
    })

    it('does NOT render PiiAudit when gdpr disabled', () => {
      globalThis.__gdprComplianceRef__.value = false
      const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
      expect(wrapper.findComponent({ name: 'PiiAudit' }).exists()).toBe(false)
    })

    it('renders PiiAudit when gdpr enabled and tab is pii_audit', async () => {
      globalThis.__gdprComplianceRef__.value = true
      const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
      wrapper.vm.$.setupState.currentTab = 'pii_audit'
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'PiiAudit' }).exists()).toBe(true)
    })

    it('does NOT render ScheduledOperationAudit when isScheduledOperationAuditSupported is false', () => {
      globalThis.__availableModulesRef__.value = []
      const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
      expect(wrapper.findComponent({ name: 'ScheduledOperationAudit' }).exists()).toBe(false)
    })

    it('renders ScheduledOperationAudit when supported and tab is active', async () => {
      globalThis.__availableModulesRef__.value = ['request']
      const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
      wrapper.vm.$.setupState.currentTab = 'scheduled_operation_audit'
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'ScheduledOperationAudit' }).exists()).toBe(true)
    })

    // The SSL certificate applies to the on-prem Application Service (web server / RDP),
    // which SaaS tenants do not own — the tab must be gated, not merely empty.
    describe('SSL certificate tab is on-prem only', () => {
      it('renders the SSL tab pane on an on-prem deployment', async () => {
        globalThis.__isSaasApplicationRef__.value = false
        const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
        wrapper.vm.$.setupState.currentTab = 'ssl_certificate'
        await wrapper.vm.$nextTick()
        expect(wrapper.findComponent({ name: 'SslCertificateTab' }).exists()).toBe(true)
      })

      it('hides the SSL tab entirely on SaaS, even when the tab is selected', async () => {
        globalThis.__isSaasApplicationRef__.value = true
        const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
        wrapper.vm.$.setupState.currentTab = 'ssl_certificate'
        await wrapper.vm.$nextTick()
        expect(wrapper.findComponent({ name: 'SslCertificateTab' }).exists()).toBe(false)
      })

      const tabLabels = (wrapper) =>
        wrapper.findAllComponents({ name: 'MTabPane' }).map((p) => p.props('tab'))

      it('offers no SSL tab pane at all on SaaS', () => {
        globalThis.__isSaasApplicationRef__.value = true
        const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
        expect(tabLabels(wrapper)).not.toContain('ssl_certificate')
      })

      it('offers the SSL tab pane on-prem', () => {
        globalThis.__isSaasApplicationRef__.value = false
        const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
        expect(tabLabels(wrapper)).toContain('ssl_certificate')
      })

      it('removes exactly one tab pane when switching to SaaS', () => {
        globalThis.__isSaasApplicationRef__.value = false
        const onPrem = mount(SecurityView, { global: { stubs: tabStubs } }).findAllComponents({
          name: 'MTabPane',
        }).length
        globalThis.__isSaasApplicationRef__.value = true
        const saas = mount(SecurityView, { global: { stubs: tabStubs } }).findAllComponents({
          name: 'MTabPane',
        }).length
        expect(onPrem - saas).toBe(1)
      })

      it('leaves the other tabs untouched by the SaaS flag', () => {
        globalThis.__isSaasApplicationRef__.value = true
        const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
        expect(wrapper.findComponent({ name: 'AdminAudit' }).exists()).toBe(true)
      })
    })

    it.each([
      ['operation_activity', 'OperationActivity'],
      ['email_audit', 'EmailAudit'],
      ['download_audit', 'DownloadHistory'],
      ['password_policy', 'PasswordPolicyForm'],
      ['user_security', 'UserSecurity'],
      ['user_sessions', 'UserSessions'],
      ['ip_address_restriction', 'IpAddressRestrictionList'],
    ])('renders %s tab → %s', async (tab, name) => {
      const wrapper = mount(SecurityView, { global: { stubs: tabStubs } })
      wrapper.vm.$.setupState.currentTab = tab
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name }).exists()).toBe(true)
    })
  })
})
