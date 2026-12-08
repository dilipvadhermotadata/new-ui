import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', PATCH: 'patch' },
}))
const { mockAvailableModules, mockLicense } = vi.hoisted(() => ({
  mockAvailableModules: { value: [] },
  mockLicense: { userLicenseType: 'named' },
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: mockAvailableModules,
    license: mockLicense,
  }),
}))
vi.mock('@components/password-input.vue', () => ({
  default: { template: '<div />', name: 'PasswordInput' },
}))

const mockGetCountsApi = vi.fn().mockResolvedValue({
  availableNamedTechnicianCount: 5,
  totalNamedTechnicianCount: 10,
})

vi.mock('@modules/organization/tenant-management-api', () => ({
  getCountsApi: (...a) => mockGetCountsApi(...a),
}))

import TenantForm from '../tenant-form.vue'

function mount(props = {}) {
  return shallowMount(TenantForm, {
    props: {
      formData: { id: null, userFullName: '', userEmail: '', timezone: '' },
      resetForm: vi.fn(),
      ...props,
    },
  })
}

describe('TenantForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockAvailableModules.value = []
    mockLicense.userLicenseType = 'named'
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getCountsApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetCountsApi).toHaveBeenCalled()
  })

  it('populates countData from API response', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.countData.availableNamedTechnicianCount).toBe(5)
  })

  it('hasAssetModule is false when asset not in availableModules', () => {
    expect(mount().vm.hasAssetModule).toBe(false)
  })

  it('hasCmdbModule is false when cmdb not in availableModules', () => {
    expect(mount().vm.hasCmdbModule).toBe(false)
  })

  it('hasPatchModule is false when patch not in availableModules', () => {
    expect(mount().vm.hasPatchModule).toBe(false)
  })

  it('hasAssetModule is true when asset is in availableModules', () => {
    mockAvailableModules.value = ['asset']
    const wrapper = mount()
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule is true when cmdb is in availableModules', () => {
    mockAvailableModules.value = ['cmdb']
    const wrapper = mount()
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })

  it('hasPatchModule is true when patch is in availableModules', () => {
    mockAvailableModules.value = ['patch']
    const wrapper = mount()
    expect(wrapper.vm.hasPatchModule).toBe(true)
  })

  it('countData is initially an empty object', () => {
    const wrapper = mount()
    expect(typeof wrapper.vm.countData).toBe('object')
  })

  it('renders FlotoFormItem child', () => {
    const wrapper = mount()
    expect(wrapper.html()).toContain('stub-FlotoFormItem')
  })

  it('respects formData prop value', () => {
    const wrapper = mount({ formData: { id: 5, userFullName: 'Admin', userEmail: 'admin@x.com' } })
    expect(wrapper.props('formData').id).toBe(5)
    expect(wrapper.props('formData').userFullName).toBe('Admin')
  })

  it('respects resetForm prop', () => {
    const resetFn = vi.fn()
    const wrapper = mount({ resetForm: resetFn })
    expect(wrapper.props('resetForm')).toBe(resetFn)
  })

  describe('full form', () => {
    const slotStubs = {
      FlotoFormItem: {
        name: 'FlotoFormItem',
        template: '<div><slot name="before-input" /><slot /></div>',
      },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    }
    const item = (wrapper, id, nth = 0) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).filter((c) => c.attributes('id') === id)[
        nth
      ]

    async function mountFull(formData = {}, counts = {}) {
      mockAvailableModules.value = ['asset', 'cmdb', 'patch']
      mockLicense.userLicenseType = 'named_and_concurrent'
      mockGetCountsApi.mockResolvedValueOnce(counts)
      const wrapper = shallowMount(TenantForm, {
        props: { formData: { id: null, ...formData }, resetForm: vi.fn() },
        global: { stubs: slotStubs },
      })
      await new Promise((r) => setTimeout(r, 0))
      return wrapper
    }

    it('writes every typed value into the formData prop', async () => {
      const fd = { id: null }
      const wrapper = await mountFull(fd)
      const data = wrapper.props('formData')
      const cases = [
        ['user-full-name-input', 'userFullName', 'Ann'],
        ['user-email-input', 'userEmail', 'a@b.co'],
        ['company-name-input', 'companyName', 'Acme'],
        ['time-zone-picker', 'timezone', 'Asia/Kolkata'],
        ['contact-no', 'contantNumber', '123'],
        ['subdomain-input', 'subdomain', 'acme'],
        ['preferred-url-input', 'preferredUrl', 'https://a.io'],
        ['hardware-asset-count-input', 'hardwareAssetCount', 4],
        ['non-it-asset-count-input', 'otherAssetCount', 5],
        ['endpoints-scope-count-input', 'endPointScopeCount', 6],
        ['allowed-ci-count-input', 'ciCount', 7],
      ]
      cases.forEach(([id, key, val]) => {
        item(wrapper, id).vm.$emit('update:modelValue', val)
        expect(data[key], key).toBe(val)
      })
      item(wrapper, 'technician-count-input', 0).vm.$emit('update:modelValue', 2)
      item(wrapper, 'technician-count-input', 1).vm.$emit('update:modelValue', 3)
      expect(data.namedTechnicianCount).toBe(2)
      expect(data.concurrentTechnicianCount).toBe(3)
      wrapper.findComponent({ name: 'PasswordInput' }).vm.$emit('update:modelValue', 'pw')
      expect(data.password).toBe('pw')
      wrapper.findComponent({ name: 'FlotoTimeZonePicker' }).vm.$emit('update:modelValue', 'UTC')
      expect(data.timezone).toBe('UTC')
    })

    it('shows available/total counters in each tooltip trigger', async () => {
      const wrapper = await mountFull(
        {},
        {
          availableNamedTechnicianCount: 1,
          totalNamedTechnicianCount: 2,
          availableConcurrentTechnicianCount: 3,
          totalConcurrentTechnicianCount: 4,
          availableHwAssetCount: 5,
          totalHwAssetCount: 6,
          availableOtherAssetCount: 7,
          totalOtherAssetCount: 8,
          availableEndpointScopeCount: 9,
          totalEndpointScopeCount: 10,
          availableCiCount: 11,
          totalCiCount: 12,
        }
      )
      const text = wrapper.text()
      ;['1/2', '3/4', '5/6', '7/8', '9/10', '11/12'].forEach((c) => expect(text).toContain(c))
    })

    it('falls back to 0/0 counters when the counts are missing', async () => {
      const wrapper = await mountFull()
      expect(wrapper.text().match(/0\/0/g)).toHaveLength(6)
    })

    it('hides creation-only fields when editing an existing tenant', async () => {
      const wrapper = await mountFull({ id: 9 })
      expect(item(wrapper, 'user-full-name-input')).toBeUndefined()
      expect(item(wrapper, 'subdomain-input')).toBeUndefined()
      expect(item(wrapper, 'preferred-url-input')).toBeDefined()
    })

    it.each([
      ['named', 1, 'named_technician_count'],
      ['concurrent', 1, 'concurrent_technician_count'],
    ])('%s license renders only its technician field', async (type, count, label) => {
      mockLicense.userLicenseType = type
      const wrapper = shallowMount(TenantForm, {
        props: { formData: { id: 1 }, resetForm: vi.fn() },
        global: { stubs: slotStubs },
      })
      await new Promise((r) => setTimeout(r, 0))
      const items = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .filter((c) => c.attributes('id') === 'technician-count-input')
      expect(items).toHaveLength(count)
      expect(items[0].attributes('label')).toBe(label)
    })
  })
})
