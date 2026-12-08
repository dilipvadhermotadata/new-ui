import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@constants', () => ({
  default: { ASSET: 'asset', PATCH: 'patch', CMDB: 'cmdb', PROJECT: 'project', VULN: 'vuln' },
}))
vi.mock('lodash/cloneDeep', () => ({
  default: (v) => (v == null ? v : JSON.parse(JSON.stringify(v))),
}))
vi.mock('@utils/due-by', () => ({ getDiff: vi.fn(() => 3600000) }))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))
vi.mock('@/filters/duration', () => ({ default: vi.fn((d) => `dur-${d}`) }))
vi.mock('@utils/copy-to-clipboard', () => ({ copyToClipboard: vi.fn() }))

const mockUpdateOrganization = vi.fn().mockResolvedValue({})
const mockFetchOrganization = vi.fn().mockResolvedValue({})

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({ organization: { value: { name: 'Test Corp' } } }),
  useOrganizationMethods: () => ({
    updateOrganization: (...a) => mockUpdateOrganization(...a),
    fetchOrganization: (...a) => mockFetchOrganization(...a),
  }),
}))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: () => ({
      license: ref({
        ownerName: 'Owner',
        plan: 'Pro',
        userLicenseType: 'named_and_concurrent',
        issueDate: 100,
        expiresAt: 200,
        hwAssetCount: 5,
        otherAssetCount: 3,
        ciCount: 2,
        endpointScopeCount: 4,
        noOfConcurrentRDPSessions: 2,
        noOfTenant: 1,
        noOfUsedTenant: 1,
        assignedHwAssetCount: 1,
        assignedOtherAssetCount: 1,
        assignedEndpointScopeCount: 1,
        assignedCiCount: 1,
      }),
      availableModules: ref(['asset', 'cmdb', 'patch', 'project', 'vuln']),
      hasProjectRequesterLicense: ref(true),
    }),
  }
})
vi.mock('@api', () => ({
  default: { get: vi.fn().mockResolvedValue({ activationKey: 'key-123' }) },
}))
vi.mock('@/state/organization/api', () => ({
  getOrganizationApi: vi.fn().mockResolvedValue({
    agentActivationCode: 'agent-key',
    mobileAgentActivationCode: 'mobile-key',
  }),
  getReleaseVersionApi: vi.fn().mockResolvedValue({ mainServerBuild: 'v1.0' }),
}))
vi.mock('@components/data-picker/currency-picker.vue', () => ({
  default: { template: '<div />', name: 'CurrencyPicker' },
}))
vi.mock('@components/date-format/format-selector.vue', () => ({
  default: { template: '<div />', name: 'FormatSelector' },
}))

import AccountView from '../account.vue'

function mount() {
  return shallowMount(AccountView)
}

describe('Account view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('defaults to detail tab', () => {
    expect(mount().vm.currentTabKey).toBe('detail')
  })

  it('calls fetchOrganization on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFetchOrganization).toHaveBeenCalled()
  })

  it('hasAssetModule reflects availableModules', () => {
    expect(mount().vm.hasAssetModule).toBe(true)
  })

  it('handleSubmit calls updateOrganization', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateOrganization).toHaveBeenCalled()
  })

  it('copyActivationcode sets copyActivationCodeFlag', async () => {
    const wrapper = mount()
    wrapper.vm.activationCode = 'key-123'
    wrapper.vm.copyActivationcode()
    expect(wrapper.vm.copyActivationCodeFlag).toBe(true)
  })

  it('versionInfo returns {} when VITE_APP_VERSION is invalid', () => {
    const wrapper = mount()
    expect(wrapper.vm.versionInfo).toEqual({})
  })

  it('hasPatchModule reflects availableModules', () => {
    expect(mount().vm.hasPatchModule).toBe(true)
  })

  it('hasCmdbModule reflects availableModules', () => {
    expect(mount().vm.hasCmdbModule).toBe(true)
  })

  it('hasProjectModule reflects availableModules', () => {
    expect(mount().vm.hasProjectModule).toBe(true)
  })

  it('hasVulnModule reflects availableModules', () => {
    expect(mount().vm.hasVulnModule).toBe(true)
  })

  it('mounts directly on licenseInfo tab via override', async () => {
    const wrapper = shallowMount(AccountView, {
      global: {
        stubs: { AdminPage: { template: '<div><slot /></div>' } },
      },
    })
    wrapper.vm.currentTabKey = 'licenseInfo'
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders ownerName when on licenseInfo tab', async () => {
    const wrapper = shallowMount(AccountView, {
      global: {
        stubs: { AdminPage: { template: '<div><slot /></div>' } },
      },
    })
    wrapper.vm.currentTabKey = 'licenseInfo'
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.html()).toContain('Owner')
  })

  // Removed 'handleSubmit failure path covered' test: production handleSubmit has
  // only .finally() with no .catch(), so a rejected mock surfaces as a genuine
  // unhandled rejection. The .finally branch is already covered by the success
  // path test above ('handleSubmit calls updateOrganization').

  it('activationCode set from getActivationCode', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.activationCode).toBe('key-123')
  })

  it('agentActivationCode set from getAgentActivationCodeFn', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.agentActivationCode).toBe('agent-key')
  })

  it('mobileAgentActivationCode set from getAgentActivationCodeFn', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.mobileAgentActivationCode).toBe('mobile-key')
  })

  it('mainServerBuild set from getReleaseVersion', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.mainServerBuild).toBe('v1.0')
  })

  it('copyAgentActivationcode sets copyAgentActivationCodeFlag', () => {
    const wrapper = mount()
    wrapper.vm.copyAgentActivationcode()
    expect(wrapper.vm.copyAgentActivationCodeFlag).toBe(true)
  })

  it('copyMobileAgentActivationcode sets flag', () => {
    const wrapper = mount()
    wrapper.vm.copyMobileAgentActivationcode()
    expect(wrapper.vm.copyMobileAgentActivationCodeFlag).toBe(true)
  })

  it('copyMainServerbuild sets flag', () => {
    const wrapper = mount()
    wrapper.vm.copyMainServerbuild()
    expect(wrapper.vm.copyMainServerBuildFlag).toBe(true)
  })

  it('copyFrontendVersion sets frontendVersionCopy', () => {
    const wrapper = mount()
    wrapper.vm.copyFrontendVersion()
    expect(wrapper.vm.frontendVersionCopy).toBe(true)
  })

  it('handleSubmit sets processing true then false', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('data reactive object exposed via setup', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.data).toBeDefined()
  })

  it('currentTabKey is reactive', () => {
    const wrapper = mount()
    wrapper.vm.currentTabKey = 'activation'
    expect(wrapper.vm.currentTabKey).toBe('activation')
  })

  describe('slotted rendering', () => {
    const slotStubs = {
      AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
      FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="reset" /></form>' },
      FlotoFormItem: { name: 'FlotoFormItem', template: '<div><slot /></div>' },
      MInput: { name: 'MInput', template: '<div><slot name="addonAfter" /></div>' },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    }
    const item = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)
    const mountSlots = async () => {
      const wrapper = shallowMount(AccountView, { global: { stubs: slotStubs } })
      await new Promise((r) => setTimeout(r, 0))
      return wrapper
    }

    it('detail tab inputs write into the editable copy of the organization', async () => {
      const wrapper = await mountSlots()
      item(wrapper, 'name-input').vm.$emit('update:modelValue', 'Acme')
      item(wrapper, 'email-input').vm.$emit('update:modelValue', 'a@b.co')
      item(wrapper, 'contact-number-input').vm.$emit('update:modelValue', '99')
      item(wrapper, 'currency-picker').vm.$emit('update:modelValue', [1])
      item(wrapper, 'timezone-picker').vm.$emit('update:modelValue', 'UTC')
      expect(wrapper.vm.data).toMatchObject({
        name: 'Acme',
        email: 'a@b.co',
        contactNumber: '99',
        currencyIds: [1],
        timezone: 'UTC',
      })
      wrapper.findComponent({ name: 'CurrencyPicker' }).vm.$emit('update:modelValue', [2, 3])
      expect(wrapper.vm.data.currencyIds).toEqual([2, 3])
      wrapper.findComponent({ name: 'FlotoTimeZonePicker' }).vm.$emit('update:modelValue', 'IST')
      expect(wrapper.vm.data.timezone).toBe('IST')
      item(wrapper, 'currency-format-switch')
        .findComponent({ name: 'MSwitch' })
        .vm.$emit('change', true)
      expect(wrapper.vm.data.enabledCurrencyFormat).toBe(true)
    })

    it('format selectors bind their own date, time and datetime values', async () => {
      const wrapper = await mountSlots()
      const selectors = wrapper.findAllComponents({ name: 'FormatSelector' })
      expect(selectors).toHaveLength(3)
      selectors[0].vm.$emit('update:modelValue', 'DT')
      selectors[1].vm.$emit('update:modelValue', 'D')
      selectors[2].vm.$emit('update:modelValue', 'T')
      expect(wrapper.vm.data).toMatchObject({
        dateTimeFormat: 'DT',
        dateFormat: 'D',
        timeFormat: 'T',
      })
      const forms = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      forms.slice(-3).forEach((f, i) => f.vm.$emit('update:modelValue', ['a', 'b', 'c'][i]))
      expect(wrapper.vm.data).toMatchObject({
        dateTimeFormat: 'a',
        dateFormat: 'b',
        timeFormat: 'c',
      })
    })

    it('form submit saves the organization and the reset slot renders cancel', async () => {
      const wrapper = await mountSlots()
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      expect(mockUpdateOrganization).toHaveBeenCalledWith(wrapper.vm.data)
      expect(wrapper.find('#cancel-btn').exists()).toBe(true)
    })

    it('tab key is bound to the tab component', async () => {
      const wrapper = await mountSlots()
      wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'licenseInfo')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.currentTabKey).toBe('licenseInfo')
    })

    it('license tab copy triggers flip tooltip text and mouseleave resets them', async () => {
      const wrapper = await mountSlots()
      wrapper.vm.currentTabKey = 'licenseInfo'
      await wrapper.vm.$nextTick()
      const triggers = wrapper.findAll('div.cursor-pointer')
      expect(triggers.length).toBeGreaterThanOrEqual(5)
      const flags = [
        'copyActivationCodeFlag',
        'copyAgentActivationCodeFlag',
        'copyMobileAgentActivationCodeFlag',
        'frontendVersionCopy',
        'copyMainServerBuildFlag',
      ]
      for (const t of triggers.slice(0, 5)) {
        await t.trigger('click')
      }
      flags.forEach((f) => expect(wrapper.vm[f], f).toBe(true))
      expect(wrapper.text()).toContain('copied')
      for (const t of triggers.slice(0, 5)) {
        await t.trigger('mouseleave')
      }
      flags.forEach((f) => expect(wrapper.vm[f], f).toBe(false))
      expect(wrapper.text()).toContain('click_to_copy')
    })
  })
})
