import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@components/data-picker/patch-category-picker.vue', () => ({
  default: { name: 'PatchCategoryPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/patch-severity-picker.vue', () => ({
  default: { name: 'PatchSeverityPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/osplatform-picker.vue', () => ({
  default: { name: 'OsPlatformPicker', template: '<div />' },
}))
vi.mock('@components/data-picker/deployment-policy-picker.vue', () => ({
  default: { name: 'DeploymentPolicyPicker', template: '<div />' },
}))
vi.mock(
  '@components/os-application-selection-component/os-application-selection-component.vue',
  () => ({ default: { name: 'OsApplicationSelectionComponent', template: '<div />' } })
)
vi.mock('@components/computer-selection-component/computer-selection-component.vue', () => ({
  default: {
    name: 'ComputerSelectionComponent',
    template: '<div />',
    props: ['modelValue', 'platform', 'itemLabel', 'scrollable'],
  },
}))
vi.mock('@components/deployment-target/deployment-target.vue', () => ({
  default: { name: 'DeploymentTargetComponent', template: '<div />' },
}))
vi.mock('@utils/table', () => ({ calculateTableHeight: vi.fn((len) => len * 40 + 100) }))
vi.mock('@components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', template: '<div />' },
}))
vi.mock('@components/schedule/daily-input.vue', () => ({
  default: { name: 'DailyInput', template: '<div />' },
}))
vi.mock('@components/schedule/weekly-input.vue', () => ({
  default: { name: 'WeeklyInput', template: '<div />' },
}))
vi.mock('@components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', template: '<div />' },
}))
vi.mock('@components/schedule/interval-input.vue', () => ({
  default: { name: 'IntervalInput', template: '<div />' },
}))

import DeploymentForm from '../automatic-patch-deployment-form.vue'

describe('AutoPatchDeploymentForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) => {
    return shallowMount(DeploymentForm, {
      props: {
        formData: { appSelectionType: 'all_application', platform: 'windows', patchSeverities: [] },
        resetForm: vi.fn(),
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('applicationSelectionType has 3 options', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.applicationSelectionType).toHaveLength(3)
    const values = wrapper.vm.applicationSelectionType.map((o) => o.value)
    expect(values).toContain('all_application')
    expect(values).toContain('inclusion_app')
    expect(values).toContain('exclusion_app')
  })

  it('scheduleFrequencyOptions has 5 options', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.scheduleFrequencyOptions).toHaveLength(5)
  })

  it('validationRulesForRemoteOffice requires when no agentIds', () => {
    const wrapper = mountComponent({
      formData: { appSelectionType: 'all_application', platform: 'windows', endPointIds: [] },
      resetForm: vi.fn(),
    })
    expect(wrapper.vm.validationRulesForRemoteOffice).toEqual({ required: true })
  })

  it('validationRulesForRemoteOffice not required when agentIds present', () => {
    const wrapper = mountComponent({
      formData: { appSelectionType: 'all_application', platform: 'windows', endPointIds: [1] },
      resetForm: vi.fn(),
    })
    expect(wrapper.vm.validationRulesForRemoteOffice).toEqual({})
  })

  it('validationRulesForComputers requires when no computerScopeRests', () => {
    const wrapper = mountComponent({
      formData: {
        appSelectionType: 'all_application',
        platform: 'windows',
        computerScopeRests: [],
      },
      resetForm: vi.fn(),
    })
    expect(wrapper.vm.validationRulesForComputers).toEqual({ required: true })
  })

  it('updateFormData emits update:formData', () => {
    const wrapper = mountComponent()
    wrapper.vm.updateFormData({ name: 'new' })
    expect(wrapper.emitted('update:formData')).toBeTruthy()
    expect(wrapper.emitted('update:formData')[0]).toEqual([{ name: 'new' }])
  })

  it('validationRulesForComputers not required when computerScopeRests present', () => {
    const wrapper = mountComponent({
      formData: {
        appSelectionType: 'all_application',
        platform: 'windows',
        computerScopeRests: [{ id: 1 }],
      },
      resetForm: vi.fn(),
    })
    expect(wrapper.vm.validationRulesForComputers).toEqual({})
  })

  it('applicationTableHeight calculates from osApplicationIds length', () => {
    const wrapper = mountComponent({
      formData: {
        appSelectionType: 'inclusion_app',
        platform: 'windows',
        osApplicationIds: [1, 2, 3],
      },
      resetForm: vi.fn(),
    })
    // calculateTableHeight mock returns len * 40 + 100
    expect(wrapper.vm.applicationTableHeight).toBe(3 * 40 + 100)
  })

  it('computerTableHeigh calculates from agentIds length', () => {
    const wrapper = mountComponent({
      formData: { appSelectionType: 'all_application', platform: 'windows', endPointIds: [1, 2] },
      resetForm: vi.fn(),
    })
    expect(wrapper.vm.computerTableHeigh).toBe(2 * 40 + 100)
  })

  it('remoteOfficeTableHeigh calculates from computerScopeRests length', () => {
    const wrapper = mountComponent({
      formData: {
        appSelectionType: 'all_application',
        platform: 'windows',
        computerScopeRests: [{ id: 1 }],
      },
      resetForm: vi.fn(),
    })
    expect(wrapper.vm.remoteOfficeTableHeigh).toBe(1 * 40 + 100)
  })

  it('scheduleFrequencyOptions contains once, daily, weekly, monthly, interval', () => {
    const wrapper = mountComponent()
    const keys = wrapper.vm.scheduleFrequencyOptions.map((o) => o.key)
    expect(keys).toContain('once')
    expect(keys).toContain('daily')
    expect(keys).toContain('weekly')
    expect(keys).toContain('monthly')
    expect(keys).toContain('interval')
  })

  it('applicationTableHeight defaults to 0 items when osApplicationIds undefined', () => {
    const wrapper = mountComponent({
      formData: { appSelectionType: 'all_application', platform: 'windows' },
      resetForm: vi.fn(),
    })
    expect(wrapper.vm.applicationTableHeight).toBe(0 * 40 + 100)
  })

  // ── TFS-40289: duration pill on "Expires After" (APD) ─────────────────
  describe('TFS-40289 duration pill', () => {
    it('expiryPillDays returns null when expireAfter is missing', () => {
      const wrapper = mountComponent({
        formData: { appSelectionType: 'all_application', platform: 'windows' },
        resetForm: vi.fn(),
      })
      expect(wrapper.vm.expiryPillDays).toBeNull()
    })

    it('expiryPillDays returns null when expireAfter is zero', () => {
      const wrapper = mountComponent({
        formData: {
          appSelectionType: 'all_application',
          platform: 'windows',
          expireAfter: 0,
          expireAfterTimeUnit: 'days',
        },
        resetForm: vi.fn(),
      })
      expect(wrapper.vm.expiryPillDays).toBeNull()
    })

    it('expiryPillDays returns the day count when unit is days', () => {
      const wrapper = mountComponent({
        formData: {
          appSelectionType: 'all_application',
          platform: 'windows',
          expireAfter: 10,
          expireAfterTimeUnit: 'days',
        },
        resetForm: vi.fn(),
      })
      expect(wrapper.vm.expiryPillDays).toBe(10)
    })

    it('expiryPillDays floors fractional days when unit is days', () => {
      const wrapper = mountComponent({
        formData: {
          appSelectionType: 'all_application',
          platform: 'windows',
          expireAfter: 10.7,
          expireAfterTimeUnit: 'days',
        },
        resetForm: vi.fn(),
      })
      expect(wrapper.vm.expiryPillDays).toBe(10)
    })

    it('expiryPillDays converts hours to floored days', () => {
      const wrapper = mountComponent({
        formData: {
          appSelectionType: 'all_application',
          platform: 'windows',
          expireAfter: 50, // 50 hours = 2 days + 2 hours → 2 days
          expireAfterTimeUnit: 'hours',
        },
        resetForm: vi.fn(),
      })
      expect(wrapper.vm.expiryPillDays).toBe(2)
    })

    it('expiryPillDays returns 0 when hours < 24', () => {
      const wrapper = mountComponent({
        formData: {
          appSelectionType: 'all_application',
          platform: 'windows',
          expireAfter: 12,
          expireAfterTimeUnit: 'hours',
        },
        resetForm: vi.fn(),
      })
      expect(wrapper.vm.expiryPillDays).toBe(0)
    })

    it('expiryPillDays returns null for unknown units (defensive)', () => {
      const wrapper = mountComponent({
        formData: {
          appSelectionType: 'all_application',
          platform: 'windows',
          expireAfter: 5,
          expireAfterTimeUnit: 'weeks',
        },
        resetForm: vi.fn(),
      })
      expect(wrapper.vm.expiryPillDays).toBeNull()
    })
  })

  // Computer→Endpoint rename: without item-label the selection component falls
  // back to its 'computer' default and renders "Add Computers".
  describe('endpoint terminology', () => {
    it('passes item-label="endpoint" to ComputerSelectionComponent', () => {
      const wrapper = mountComponent()
      const selection = wrapper.findComponent({ name: 'ComputerSelectionComponent' })
      expect(selection.exists()).toBe(true)
      expect(selection.props('itemLabel')).toBe('endpoint')
    })
  })
})
