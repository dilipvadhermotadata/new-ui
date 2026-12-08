import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))

const mockGetPasswordPolicyApi = vi.fn().mockResolvedValue({
  id: 1,
  systemName: 'Default',
  minLength: 8,
})
const mockUpadatePasswordPolicyApi = vi.fn().mockResolvedValue({})
const mockPasswordPolicySearchByQualApi = vi.fn().mockResolvedValue({ items: [] })

vi.mock('../../password-policy-api', () => ({
  passwordPolicyInputAttrs: vi.fn(() => ({})),
  getPasswordPolicyApi: (...a) => mockGetPasswordPolicyApi(...a),
  upadatePasswordPolicyApi: (...a) => mockUpadatePasswordPolicyApi(...a),
  passwordPolicySearchByQualApi: (...a) => mockPasswordPolicySearchByQualApi(...a),
}))

import PasswordPolicyForm from '../password-policy-form.vue'

function mount() {
  return shallowMount(PasswordPolicyForm)
}

describe('PasswordPolicyForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getPasswordPolicyApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetPasswordPolicyApi).toHaveBeenCalled()
  })

  it('calls passwordPolicySearchByQualApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockPasswordPolicySearchByQualApi).toHaveBeenCalled()
  })

  it('expiryOption includes never for Custom policy', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.formData.systemName = 'Custom'
    const keys = wrapper.vm.expiryOption.map((o) => o.key)
    expect(keys).toContain('never')
  })

  it('expiryOption does not include never for Default policy', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const keys = wrapper.vm.expiryOption.map((o) => o.key)
    expect(keys).not.toContain('never')
  })

  it('handleChangePasswordPolicy updates formData from found policy', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.passwordPolicies = [{ id: 2, systemName: 'Custom', minLength: 12 }]
    wrapper.vm.handleChangePasswordPolicy(2)
    expect(wrapper.vm.formData.minLength).toBe(12)
  })

  it('handleSubmit calls upadatePasswordPolicyApi', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpadatePasswordPolicyApi).toHaveBeenCalled()
  })

  it('handleSubmit passes formData with enabled=true', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.formData.minLength = 10
    wrapper.vm.handleSubmit()
    expect(mockUpadatePasswordPolicyApi).toHaveBeenCalledWith(
      expect.objectContaining({ minLength: 10, enabled: true })
    )
  })

  it('processing is true during submit', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('processing is false after submit', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('expiryOption has 4 entries for Default policy', () => {
    const wrapper = mount()
    expect(wrapper.vm.expiryOption).toHaveLength(4)
  })

  it('expiryOption has 5 entries for Custom policy', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.formData.systemName = 'Custom'
    expect(wrapper.vm.expiryOption).toHaveLength(5)
  })

  it('expiryOption includes every_15_days, every_30_days, every_60_days, every_90_days', () => {
    const wrapper = mount()
    const keys = wrapper.vm.expiryOption.map((o) => o.key)
    expect(keys).toContain('every_15_days')
    expect(keys).toContain('every_30_days')
    expect(keys).toContain('every_60_days')
    expect(keys).toContain('every_90_days')
  })

  it('handleChangePasswordPolicy does nothing when policy not found', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const originalMinLength = wrapper.vm.formData.minLength
    wrapper.vm.handleChangePasswordPolicy(999)
    expect(wrapper.vm.formData.minLength).toBe(originalMinLength)
  })

  it('passwordPolicies is populated from API', async () => {
    mockPasswordPolicySearchByQualApi.mockResolvedValueOnce({
      items: [
        { id: 1, systemName: 'Default' },
        { id: 2, systemName: 'Custom' },
      ],
    })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.passwordPolicies).toHaveLength(2)
  })

  it('passwordPolicy ref is set to policy ID after data load', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.passwordPolicy).toBe(1)
  })

  it('loading starts as true', () => {
    expect(mount().vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    expect(mount().vm.processing).toBe(false)
  })

  describe('rendered form', () => {
    const slotStubs = {
      FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="submit" /></form>' },
      FlotoLink: { name: 'FlotoLink', template: '<a><slot /></a>' },
    }
    const item = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)
    async function mountFull(data = {}) {
      mockGetPasswordPolicyApi.mockResolvedValueOnce({
        id: 1,
        systemName: 'Custom',
        minLength: 8,
        doNotallowUserToUsePreviousPassword: true,
        ...data,
      })
      mockPasswordPolicySearchByQualApi.mockResolvedValueOnce({
        items: [
          { id: 1, systemName: 'Custom', minLength: 8 },
          { id: 2, systemName: 'Strong', minLength: 12, minUpperCaseLength: 2 },
        ],
      })
      const wrapper = shallowMount(PasswordPolicyForm, { global: { stubs: slotStubs } })
      await new Promise((r) => setTimeout(r, 0))
      return wrapper
    }

    it('numeric inputs write their own formData field', async () => {
      const wrapper = await mountFull()
      const f = wrapper.vm.formData
      ;[
        ['min-length-input', 'minLength'],
        ['min-upper-case-input', 'minUpperCaseLength'],
        ['min-lower-case-input', 'minLowerCaseLength'],
        ['min-numeric-character-input', 'minNumericCharacterLength'],
        ['min-special-character-input', 'minSpecialCharacterLength'],
      ].forEach(([id, key], i) => {
        item(wrapper, id).vm.$emit('update:modelValue', i + 3)
        expect(f[key], key).toBe(i + 3)
      })
    })

    it('selecting a policy copies the matching preset into the form', async () => {
      const wrapper = await mountFull()
      const picker = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })[0]
      picker.vm.$emit('update:modelValue', 2)
      expect(wrapper.vm.passwordPolicy).toBe(2)
      item(wrapper, 'policy-picker').vm.$emit('update:modelValue', 2)
      picker.vm.$emit('change', 2)
      expect(wrapper.vm.formData).toMatchObject({
        systemName: 'Strong',
        minLength: 12,
        minUpperCaseLength: 2,
      })
      picker.vm.$emit('change', 999)
      expect(wrapper.vm.formData.systemName).toBe('Strong')
    })

    it('expiry picker, previous-password controls and username switch update formData', async () => {
      const wrapper = await mountFull()
      const f = wrapper.vm.formData
      wrapper
        .findAllComponents({ name: 'FlotoDropdownPicker' })[1]
        .vm.$emit('update:modelValue', 'every_30_days')
      expect(f.expiryDays).toBe('every_30_days')
      const [prevSwitch, usernameSwitch] = wrapper.findAllComponents({ name: 'MSwitch' })
      expect(usernameSwitch.attributes('disabled')).toBe('false')
      wrapper.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 3)
      expect(f.previousPassword).toBe(3)
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('label') === 'previous_passwords')
        .vm.$emit('update:modelValue', 4)
      expect(f.previousPassword).toBe(4)
      usernameSwitch.vm.$emit('change', true)
      expect(f.restrictSameASUsername).toBe(true)
      prevSwitch.vm.$emit('change', false)
      expect(f.doNotallowUserToUsePreviousPassword).toBe(false)
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'MInputNumber' }).exists()).toBe(false)
    })

    it('the username restriction switch is locked for non-custom policies', async () => {
      const wrapper = await mountFull({ systemName: 'Strong' })
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      expect(switches[1].attributes('disabled')).toBe('true')
    })

    it('submit saves the form as enabled and renders update and cancel controls', async () => {
      const wrapper = await mountFull()
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.vm.processing).toBe(true)
      await new Promise((r) => setTimeout(r, 0))
      expect(mockUpadatePasswordPolicyApi).toHaveBeenCalledWith(
        expect.objectContaining({ systemName: 'Custom', enabled: true })
      )
      expect(wrapper.vm.processing).toBe(false)
      expect(wrapper.find('#update-btn').text()).toBe('update')
      expect(wrapper.find('#cancel-btn').text()).toBe('cancel')
    })
  })
})
