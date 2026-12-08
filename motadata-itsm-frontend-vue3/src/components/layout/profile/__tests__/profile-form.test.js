import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key) => key }),
  createI18n: () => ({ global: { t: (key) => key, tc: (key) => key, locale: 'en', messages: {} } }),
}))

vi.mock('@components/date-format/format-selector.vue', () => ({
  default: { name: 'FormatSelector', template: '<div />' },
}))

vi.mock('./security-question-answer-list.vue', () => ({
  default: { name: 'SecurityQuestionAnswerList', template: '<div />' },
}))

vi.mock('./regenerate-recovery-code-action-drawer.vue', () => ({
  default: { name: 'RegenerateRecoveryCodeActionDrawer', template: '<div />' },
}))

vi.mock('@components/_base-language-selector.vue', () => ({
  default: { name: 'FlotoLanguageSelector', template: '<div />' },
}))

vi.mock('@components/_base-font-family-selector.vue', () => ({
  default: { name: 'FlotoFontFamilySelector', template: '<div />' },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />' },
}))

const authState = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    user: ref({ id: 1, isSuperAdmin: false, mfaEnrolled: false, userType: 'technician' }),
    isPortalLogin: ref(false),
  }
})
const securityState = vi.hoisted(() => ({ enabledMfa: false }))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: authState.user, isPortalLogin: authState.isPortalLogin }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: [] },
  }),
}))

vi.mock('@state/user-security-config/helpers', () => ({
  useUserSecurityConfigComputed: () => securityState,
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))

const mocks = vi.hoisted(() => ({
  fetchLocation: vi.fn(),
  fetchDepartments: vi.fn(),
}))

vi.mock('@state/location/helpers', () => ({
  useLocationMethods: () => ({
    fetchLocation: mocks.fetchLocation,
  }),
}))

vi.mock('@state/department/helpers', () => ({
  useDepartmentMethods: () => ({
    fetchDepartments: mocks.fetchDepartments,
  }),
}))

import ProfileForm from '../profile-form.vue'

describe('ProfileForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) =>
    shallowMount(ProfileForm, {
      props: {
        modelValue: {
          name: 'Test User',
          contactNo: '',
          locationId: 0,
          departmentId: 0,
          timezone: 'UTC',
          userLanguage: 'en',
          dateTimeFormat: 'DD-MM-YYYY',
          dateFormat: 'DD-MM-YYYY',
          timeFormat: 'HH:mm',
          signature: '',
        },
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name ProfileForm', () => {
    expect(mountComponent().vm.$options.name).toBe('ProfileForm')
  })

  it('emits update:modelValue when data is set', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data = { name: 'Changed' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  // TFS-46673: the font picker is the only place a user can drop back to the org default
  describe('font family binding', () => {
    it('binds data.userFontFamily to the font picker', () => {
      const wrapper = mountComponent({ modelValue: { name: 'Test User', userFontFamily: 'lato' } })
      const picker = wrapper.findComponent({ name: 'FlotoFontFamilySelector' })
      expect(picker.exists()).toBe(true)
      // global stub: v-model lands as a lowercased attribute, not a prop
      expect(picker.attributes('modelvalue')).toBe('lato')
    })

    // FlotoFormItem + custom child both need the v-model for VField validation
    it('binds the same v-model on the wrapping FlotoFormItem', () => {
      const wrapper = mountComponent({ modelValue: { name: 'Test User', userFontFamily: 'lato' } })
      const formItem = wrapper.find('#font-family-selector')
      expect(formItem.exists()).toBe(true)
      expect(formItem.attributes('modelvalue')).toBe('lato')
    })

    // `data` is a computed over the shared modelValue object, so a pick mutates it in place —
    // that object is what user-profile.vue submits, so the mutation is the contract.
    it('writes the picked font (null = org default) onto the shared modelValue object', async () => {
      const model = { name: 'Test User', userFontFamily: 'lato' }
      const wrapper = mountComponent({ modelValue: model })
      const picker = wrapper.findComponent({ name: 'FlotoFontFamilySelector' })
      picker.vm.$emit('update:modelValue', 'roboto')
      await flushPromises()
      expect(model.userFontFamily).toBe('roboto')
      picker.vm.$emit('update:modelValue', null)
      await flushPromises()
      expect(model.userFontFamily).toBeNull()
    })
  })

  it('defaults showSecurity to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.props.showSecurity).toBe(false)
  })

  it('computes enabledMfa as false by default', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.enabledMfa).toBe(false)
  })

  // Bug 44542: this section is the only place a user can configure AD self-service
  // answers, so showSecurity must actually gate it.
  describe('showSecurity gate', () => {
    it('hides SecurityQuestionAnswerList when showSecurity is false', () => {
      const wrapper = mountComponent({ showSecurity: false })
      expect(wrapper.findComponent({ name: 'SecurityQuestionAnswerList' }).exists()).toBe(false)
    })

    it('renders SecurityQuestionAnswerList when showSecurity is true', () => {
      const wrapper = mountComponent({ showSecurity: true })
      expect(wrapper.findComponent({ name: 'SecurityQuestionAnswerList' }).exists()).toBe(true)
    })

    it('hides the section by default', () => {
      expect(mountComponent().findComponent({ name: 'SecurityQuestionAnswerList' }).exists()).toBe(
        false
      )
    })
  })

  // Bug 44542: the dead getTenantPrefrencesApi() call was removed from onMounted;
  // the remaining fetches must still run.
  describe('onMounted', () => {
    it('fetches locations', async () => {
      mountComponent()
      await flushPromises()
      expect(mocks.fetchLocation).toHaveBeenCalledTimes(1)
    })

    it('fetches departments', async () => {
      mountComponent()
      await flushPromises()
      expect(mocks.fetchDepartments).toHaveBeenCalledTimes(1)
    })
  })

  describe('conditional sections', () => {
    const baseUser = { id: 1, isSuperAdmin: false, mfaEnrolled: false, userType: 'technician' }
    afterEach(() => {
      authState.user.value = { ...baseUser }
      authState.isPortalLogin.value = false
      securityState.enabledMfa = false
    })

    const model = () => ({ name: 'n', timezone: 'UTC' })

    it('renders location and department pickers and writes their values', async () => {
      const m = model()
      const wrapper = mount(ProfileForm, { props: { modelValue: m } })
      wrapper.findComponent({ name: 'FlotoLocationPicker' }).vm.$emit('update:modelValue', 7)
      wrapper.findComponent({ name: 'FlotoDepartmentPicker' }).vm.$emit('update:modelValue', 8)
      await flushPromises()
      expect(m.locationId).toBe(7)
      expect(m.departmentId).toBe(8)
    })

    it('hides location and department for portal login', () => {
      authState.isPortalLogin.value = true
      const wrapper = mount(ProfileForm, { props: { modelValue: model() } })
      expect(wrapper.findComponent({ name: 'FlotoLocationPicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoDepartmentPicker' }).exists()).toBe(false)
    })

    it('writes name, contact, timezone, language and format selections', async () => {
      const m = model()
      const wrapper = mount(ProfileForm, { props: { modelValue: m } })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      items[0].vm.$emit('update:modelValue', 'Alice')
      items[1].vm.$emit('update:modelValue', '123')
      wrapper.findComponent({ name: 'FlotoTimeZonePicker' }).vm.$emit('update:modelValue', 'IST')
      wrapper.findComponent({ name: 'FlotoLanguageSelector' }).vm.$emit('update:modelValue', 'fr')
      const formats = wrapper.findAllComponents({ name: 'FormatSelector' })
      formats[0].vm.$emit('update:modelValue', 'a')
      formats[1].vm.$emit('update:modelValue', 'b')
      formats[2].vm.$emit('update:modelValue', 'c')
      await flushPromises()
      expect(m).toMatchObject({
        name: 'Alice',
        contactNo: '123',
        timezone: 'IST',
        userLanguage: 'fr',
        dateTimeFormat: 'a',
        dateFormat: 'b',
        timeFormat: 'c',
      })
      expect(wrapper.emitted('change')).toBeTruthy()
    })

    it('shows the recovery-code drawer only for enrolled super admin with MFA', () => {
      const hidden = mount(ProfileForm, { props: { modelValue: model() } })
      expect(hidden.findComponent({ name: 'RegenerateRecoveryCodeActionDrawer' }).exists()).toBe(
        false
      )
      authState.user.value = { ...baseUser, isSuperAdmin: true, mfaEnrolled: true }
      securityState.enabledMfa = true
      const shown = mount(ProfileForm, { props: { modelValue: model() } })
      expect(shown.findComponent({ name: 'RegenerateRecoveryCodeActionDrawer' }).exists()).toBe(
        true
      )
    })

    it('shows the signature editor only for technicians', async () => {
      const m = model()
      const tech = mount(ProfileForm, { props: { modelValue: m } })
      tech.findComponent({ name: 'FlotoRichEditor' }).vm.$emit('update:modelValue', '<p>sig</p>')
      await flushPromises()
      expect(m.signature).toBe('<p>sig</p>')
      authState.user.value = { ...baseUser, userType: 'requester' }
      const other = mount(ProfileForm, { props: { modelValue: model() } })
      expect(other.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(false)
    })
  })
})
