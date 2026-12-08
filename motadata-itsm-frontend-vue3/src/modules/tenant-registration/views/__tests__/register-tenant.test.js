import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// Hoisted mock state
const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  resolve: vi.fn(() => ({ href: '/login' })),
}))

const timezoneState = vi.hoisted(() => ({
  options: [{ key: 'UTC' }, { key: 'America/New_York' }],
  fetchImpl: vi.fn().mockResolvedValue(undefined),
}))

const momentState = vi.hoisted(() => ({
  guess: vi.fn(() => 'UTC'),
}))

const apiState = vi.hoisted(() => ({
  registerTenantApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  RouterView: { template: '<div />' },
  RouterLink: { template: '<a><slot /></a>' },
}))

vi.mock('@/state/timezone/timezoneStore', () => ({
  useTimezoneStore: () => ({
    fetch: timezoneState.fetchImpl,
    get timezoneOptions() {
      return timezoneState.options
    },
  }),
}))

vi.mock('moment-timezone', () => ({
  default: {
    tz: {
      get guess() {
        return momentState.guess
      },
    },
  },
}))

vi.mock('../../tenant-registration-api', () => ({
  registerTenantApi: (...args) => apiState.registerTenantApi(...args),
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div class="password-input-stub"><slot name="prefix" /></div>',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'vid', 'id'],
  },
}))

vi.mock('@modules/auth/components/bg.vue', () => ({
  default: { template: '<div class="bg-stub" />' },
}))

import RegisterTenant from '../register-tenant.vue'

const mountRegister = () =>
  mount(RegisterTenant, {
    global: {
      stubs: {
        FlotoForm: {
          template:
            '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
          props: ['layout'],
        },
        FlotoFormItem: {
          template: '<div class="form-item-stub"><slot name="prefix" /><slot /></div>',
          props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'id', 'autoFocus'],
        },
        FlotoTimeZonePicker: {
          template: '<div class="timezone-picker-stub" />',
          props: ['modelValue', 'placeholder', 'validateArchivedValue', 'bordered'],
        },
      },
    },
  })

describe('tenant-registration views/register-tenant.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    timezoneState.options = [{ key: 'UTC' }, { key: 'America/New_York' }]
    timezoneState.fetchImpl = vi.fn().mockResolvedValue(undefined)
    momentState.guess = vi.fn(() => 'UTC')
    apiState.registerTenantApi = vi.fn().mockResolvedValue({})
  })

  it('renders without errors', () => {
    const wrapper = mountRegister()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the Register heading initially', () => {
    const wrapper = mountRegister()
    expect(wrapper.text()).toContain('Register')
  })

  it('does not show the success message initially', () => {
    const wrapper = mountRegister()
    expect(wrapper.text()).not.toContain('Registration Completed Successfully')
  })

  it('renders the form with all input form items', () => {
    const wrapper = mountRegister()
    const formItems = wrapper.findAll('.form-item-stub')
    // name, email, contactNo, companyName, timezone wrapper = 5 FlotoFormItems
    expect(formItems.length).toBeGreaterThanOrEqual(5)
  })

  it('renders two PasswordInput stubs (password + confirm)', () => {
    const wrapper = mountRegister()
    expect(wrapper.findAll('.password-input-stub')).toHaveLength(2)
  })

  it('calls timezoneStore.fetch on mount', async () => {
    mountRegister()
    await flushPromises()
    expect(timezoneState.fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('uses guessed timezone when present in store options', async () => {
    momentState.guess = vi.fn(() => 'America/New_York')
    const wrapper = mountRegister()
    await flushPromises()
    expect(wrapper.vm.data.timezone).toBe('America/New_York')
  })

  it('falls back to UTC when guessed timezone is not in options', async () => {
    momentState.guess = vi.fn(() => 'Mars/Olympus_Mons')
    const wrapper = mountRegister()
    await flushPromises()
    expect(wrapper.vm.data.timezone).toBe('UTC')
  })

  it('falls back to guessed timezone when fetch rejects', async () => {
    timezoneState.fetchImpl = vi.fn().mockRejectedValueOnce(new Error('boom'))
    momentState.guess = vi.fn(() => 'Asia/Kolkata')
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mountRegister()
    await flushPromises()
    expect(wrapper.vm.data.timezone).toBe('Asia/Kolkata')
    errSpy.mockRestore()
  })

  it('initializes form data with default values', () => {
    const wrapper = mountRegister()
    expect(wrapper.vm.data.name).toBe('')
    expect(wrapper.vm.data.email).toBe('')
    expect(wrapper.vm.data.companyName).toBe('')
    expect(wrapper.vm.data.contactNo).toBe('')
    expect(wrapper.vm.data.subDomain).toBe('apolo')
    expect(wrapper.vm.data.password).toBe('')
    expect(wrapper.vm.data.confirmPassword).toBe('')
  })

  describe('handleRegister', () => {
    it('calls registerTenantApi with the form data', async () => {
      const wrapper = mountRegister()
      await flushPromises()
      wrapper.vm.data.name = 'Vivek'
      wrapper.vm.data.email = 'v@motadata.com'
      await wrapper.vm.handleRegister()
      expect(apiState.registerTenantApi).toHaveBeenCalledTimes(1)
      const arg = apiState.registerTenantApi.mock.calls[0][0]
      expect(arg.name).toBe('Vivek')
      expect(arg.email).toBe('v@motadata.com')
    })

    it('shows the success message after a successful submit', async () => {
      const wrapper = mountRegister()
      await flushPromises()
      await wrapper.vm.handleRegister()
      await flushPromises()
      expect(wrapper.vm.successMessage).toBe(true)
      expect(wrapper.vm.isProcessing).toBe(false)
      expect(wrapper.text()).toContain('Registration Completed Successfully')
    })

    it('renders the login href via router.resolve in the success state', async () => {
      mockRouter.resolve = vi.fn(() => ({ href: '/custom/login' }))
      const wrapper = mountRegister()
      await flushPromises()
      await wrapper.vm.handleRegister()
      await flushPromises()
      const link = wrapper.find('a')
      expect(link.attributes('href')).toBe('/custom/login')
      expect(mockRouter.resolve).toHaveBeenCalledWith('/login')
    })

    it('sets registerError from response.data.userMessage on failure', async () => {
      apiState.registerTenantApi = vi.fn().mockRejectedValueOnce({
        response: { data: { userMessage: 'Email already exists' } },
        message: 'fallback msg',
      })
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = mountRegister()
      await flushPromises()
      await wrapper.vm.handleRegister()
      await flushPromises()
      expect(wrapper.vm.registerError).toBe('Email already exists')
      expect(wrapper.vm.isProcessing).toBe(false)
      expect(wrapper.vm.successMessage).toBeNull()
      errSpy.mockRestore()
    })

    it('falls back to error.message when response.data.userMessage is missing', async () => {
      apiState.registerTenantApi = vi.fn().mockRejectedValueOnce(new Error('Network down'))
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = mountRegister()
      await flushPromises()
      await wrapper.vm.handleRegister()
      await flushPromises()
      expect(wrapper.vm.registerError).toBe('Network down')
      errSpy.mockRestore()
    })
  })
})

/**
 * Every v-model on the form. The shared stubs above declare `id` as a prop, so it
 * never reaches the DOM and the fields cannot be addressed individually; these
 * stubs let it fall through instead.
 */
describe('tenant-registration register-tenant field bindings', () => {
  const fieldStubs = {
    FlotoForm: {
      name: 'FlotoForm',
      props: ['layout'],
      emits: ['submit'],
      template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { type: null, default: undefined },
        placeholder: { type: String, default: '' },
        validationLabel: { type: String, default: '' },
        rules: { type: String, default: '' },
        autoFocus: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi" v-bind="$attrs"><slot name="prefix" /><slot /></div>',
    },
    FlotoTimeZonePicker: {
      name: 'FlotoTimeZonePicker',
      props: {
        modelValue: { type: String, default: '' },
        placeholder: { type: String, default: '' },
        validateArchivedValue: { type: Boolean, default: false },
        bordered: { type: Boolean, default: true },
      },
      emits: ['update:modelValue'],
      template: '<div class="tzp" />',
    },
    PasswordInput: {
      name: 'PasswordInput',
      props: {
        modelValue: { type: String, default: '' },
        placeholder: { type: String, default: '' },
        validationLabel: { type: String, default: '' },
        rules: { type: String, default: '' },
        vid: { type: String, default: '' },
      },
      emits: ['update:modelValue'],
      template: '<div class="pw" v-bind="$attrs"><slot name="prefix" /></div>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MAlert: {
      name: 'MAlert',
      props: ['type', 'banner', 'closable'],
      template: '<div class="alert"><slot /></div>',
    },
    MButton: {
      name: 'MButton',
      props: {
        loading: { type: Boolean, default: false },
        block: { type: Boolean, default: false },
      },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    AuthPageShell: { template: '<div><slot /></div>', props: ['maxWidth'] },
  }

  const mountFields = () => mount(RegisterTenant, { global: { stubs: fieldStubs } })

  const state = (wrapper) => wrapper.vm.$.setupState.data

  beforeEach(() => {
    vi.clearAllMocks()
    timezoneState.options = [{ key: 'UTC' }, { key: 'America/New_York' }]
    timezoneState.fetchImpl = vi.fn().mockResolvedValue(undefined)
    momentState.guess = vi.fn(() => 'UTC')
    apiState.registerTenantApi = vi.fn().mockResolvedValue({})
  })

  it.each([
    ['#name', 'name', 'Ada Lovelace'],
    ['#email', 'email', 'ada@motadata.com'],
    ['#contact-no', 'contactNo', '9876543210'],
    ['#company-name', 'companyName', 'Motadata'],
  ])('updates data.%s from the %s field v-model', async (selector, key, value) => {
    const wrapper = mountFields()
    await flushPromises()

    await wrapper.findComponent(selector).vm.$emit('update:modelValue', value)

    expect(state(wrapper)[key]).toBe(value)
  })

  it('updates data.password from the password field v-model', async () => {
    const wrapper = mountFields()
    await flushPromises()

    await wrapper.findComponent('#password').vm.$emit('update:modelValue', 'Sup3rSecret!')

    expect(state(wrapper).password).toBe('Sup3rSecret!')
  })

  it('updates data.confirmPassword from the confirm field v-model', async () => {
    const wrapper = mountFields()
    await flushPromises()

    await wrapper.findComponent('#confirm-password').vm.$emit('update:modelValue', 'Sup3rSecret!')

    expect(state(wrapper).confirmPassword).toBe('Sup3rSecret!')
  })

  it('updates data.timezone from the timezone form item v-model', async () => {
    const wrapper = mountFields()
    await flushPromises()

    await wrapper.findComponent('#time-zone-picker').vm.$emit('update:modelValue', 'Asia/Kolkata')

    expect(state(wrapper).timezone).toBe('Asia/Kolkata')
  })

  it('updates data.timezone from the inner timezone picker v-model', async () => {
    const wrapper = mountFields()
    await flushPromises()

    await wrapper
      .findComponent({ name: 'FlotoTimeZonePicker' })
      .vm.$emit('update:modelValue', 'Europe/Paris')

    expect(state(wrapper).timezone).toBe('Europe/Paris')
  })

  it('keeps the timezone form item and its picker on the same value', async () => {
    const wrapper = mountFields()
    await flushPromises()

    await wrapper
      .findComponent({ name: 'FlotoTimeZonePicker' })
      .vm.$emit('update:modelValue', 'Europe/Paris')
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent('#time-zone-picker').props('modelValue')).toBe('Europe/Paris')
    expect(wrapper.findComponent({ name: 'FlotoTimeZonePicker' }).props('modelValue')).toBe(
      'Europe/Paris'
    )
  })

  it('sends the edited values through to the register call', async () => {
    const wrapper = mountFields()
    await flushPromises()

    await wrapper.findComponent('#name').vm.$emit('update:modelValue', 'Ada Lovelace')
    await wrapper.findComponent('#email').vm.$emit('update:modelValue', 'ada@motadata.com')
    await wrapper.findComponent('#password').vm.$emit('update:modelValue', 'Sup3rSecret!')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(apiState.registerTenantApi).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Ada Lovelace',
        email: 'ada@motadata.com',
        password: 'Sup3rSecret!',
        subDomain: 'apolo',
      })
    )
  })

  it('gives each field its validation rules', async () => {
    const wrapper = mountFields()
    await flushPromises()

    expect(wrapper.findComponent('#name').props('rules')).toBe('required')
    expect(wrapper.findComponent('#email').props('rules')).toBe('required|email')
    expect(wrapper.findComponent('#contact-no').props('rules')).toBe(
      'required|new_contact_number|max:50'
    )
    expect(wrapper.findComponent('#company-name').props('rules')).toBe('required')
    expect(wrapper.findComponent('#time-zone-picker').props('rules')).toBe('required')
  })

  it('renders a prefix icon for each of the six text fields', async () => {
    const wrapper = mountFields()
    await flushPromises()

    expect(wrapper.findAllComponents({ name: 'MIcon' }).map((c) => c.props('name'))).toEqual([
      'user',
      'envelope',
      'unlock-alt',
      'unlock-alt',
      'mobile-android',
      'building',
    ])
  })

  it('shows the submit button as loading while the request is in flight', async () => {
    let resolveRegister
    apiState.registerTenantApi = vi.fn(() => new Promise((r) => (resolveRegister = r)))
    const wrapper = mountFields()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent('#register-btn').props('loading')).toBe(true)

    resolveRegister({})
    await flushPromises()
    expect(wrapper.find('.register-success').exists()).toBe(true)
  })
})
