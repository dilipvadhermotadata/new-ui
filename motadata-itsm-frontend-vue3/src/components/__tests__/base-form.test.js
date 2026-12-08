import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, inject } from 'vue'

const mockValidate = vi.fn().mockResolvedValue({ valid: true })
const mockResetForm = vi.fn()
const mockErrorNotification = vi.fn()

vi.mock('vee-validate', () => ({
  Form: {
    name: 'VForm',
    template: '<form><slot /></form>',
    methods: {
      validate: function (...args) {
        return mockValidate(...args)
      },
      resetForm: function (...args) {
        return mockResetForm(...args)
      },
    },
  },
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockErrorNotification }),
}))

import BaseForm from '../_base-form.vue'

// VForm stub with both resetForm and reset methods
const VFormStubWithResetForm = {
  name: 'VForm',
  template: '<form><slot /></form>',
  methods: {
    validate: function (...args) {
      return mockValidate(...args)
    },
    resetForm: function (...args) {
      return mockResetForm(...args)
    },
  },
}

// VForm stub with only reset method (no resetForm)
const mockResetOnly = vi.fn()
const VFormStubWithResetOnly = {
  name: 'VForm',
  template: '<form><slot /></form>',
  methods: {
    validate: function (...args) {
      return mockValidate(...args)
    },
    reset: function (...args) {
      return mockResetOnly(...args)
    },
  },
}

// VForm stub with no reset methods (fallback path)
const mockGetValues = vi.fn().mockReturnValue({ field1: 'val1', field2: 'val2' })
const mockSetFieldValue = vi.fn()
const VFormStubNoReset = {
  name: 'VForm',
  template: '<form><slot /></form>',
  methods: {
    validate: function (...args) {
      return mockValidate(...args)
    },
    getValues: function (...args) {
      return mockGetValues(...args)
    },
    setFieldValue: function (...args) {
      return mockSetFieldValue(...args)
    },
  },
}

describe('FlotoForm', () => {
  const factory = (props = {}, options = {}) => {
    return mount(BaseForm, {
      props,
      shallow: true,
      global: {
        stubs: {
          VForm: VFormStubWithResetForm,
        },
      },
      ...options,
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockValidate.mockResolvedValue({ valid: true })
    vi.stubGlobal('requestAnimationFrame', (cb) => cb())
  })

  // ─────────────────────────────────────────────
  // Rendering and layout
  // ─────────────────────────────────────────────

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders VForm component', () => {
    const wrapper = factory()
    const vform = wrapper.findComponent({ name: 'VForm' })
    expect(vform.exists()).toBe(true)
  })

  it('renders MForm component', () => {
    const wrapper = factory()
    const mform = wrapper.findComponent({ name: 'MForm' })
    expect(mform.exists()).toBe(true)
  })

  it('passes layout prop to MForm', () => {
    const wrapper = factory({ layout: 'horizontal' })
    const mform = wrapper.findComponent({ name: 'MForm' })
    expect(mform.attributes('layout')).toBe('horizontal')
  })

  it('defaults layout prop to vertical', () => {
    const wrapper = factory()
    const mform = wrapper.findComponent({ name: 'MForm' })
    expect(mform.attributes('layout')).toBe('vertical')
  })

  // ─────────────────────────────────────────────
  // showNotification prop
  // ─────────────────────────────────────────────

  it('showNotification prop defaults to true', () => {
    const wrapper = factory()
    expect(wrapper.props('showNotification')).toBe(true)
  })

  it('accepts showNotification prop as false', () => {
    const wrapper = factory({ showNotification: false })
    expect(wrapper.props('showNotification')).toBe(false)
  })

  // ─────────────────────────────────────────────
  // validate() method
  // ─────────────────────────────────────────────

  describe('validate()', () => {
    it('resolves true when form is valid', async () => {
      mockValidate.mockResolvedValue({ valid: true })
      const wrapper = factory()
      const result = await wrapper.vm.validate()
      expect(result).toBe(true)
    })

    it('rejects with error when form is invalid', async () => {
      mockValidate.mockResolvedValue({ valid: false })
      const wrapper = factory()
      await expect(wrapper.vm.validate()).rejects.toThrow('invalid')
    })

    it('rejected error has _handled property set to true', async () => {
      mockValidate.mockResolvedValue({ valid: false })
      const wrapper = factory()
      try {
        await wrapper.vm.validate()
        // Should not reach here
        expect(true).toBe(false)
      } catch (e) {
        expect(e._handled).toBe(true)
      }
    })

    it('calls observer validate method', async () => {
      const wrapper = factory()
      await wrapper.vm.validate()
      expect(mockValidate).toHaveBeenCalled()
    })
  })

  // ─────────────────────────────────────────────
  // submit() method
  // ─────────────────────────────────────────────

  describe('submit()', () => {
    it('emits submit event when validation passes', async () => {
      mockValidate.mockResolvedValue({ valid: true })
      const wrapper = factory()
      wrapper.vm.submit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toBeTruthy()
      expect(wrapper.emitted('submit')).toHaveLength(1)
    })

    it('does not emit submit event when validation fails', async () => {
      mockValidate.mockResolvedValue({ valid: false })
      const wrapper = factory()
      wrapper.vm.submit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toBeFalsy()
    })

    it('shows errorNotification when validation fails and showNotification is true', async () => {
      mockValidate.mockResolvedValue({ valid: false })
      const wrapper = factory({ showNotification: true })
      wrapper.vm.submit()
      await flushPromises()
      expect(mockErrorNotification).toHaveBeenCalledWith({
        message: 'error',
        description: 'validation_failed_message',
        key: 'formError',
      })
    })

    it('does NOT show errorNotification when validation fails and showNotification is false', async () => {
      mockValidate.mockResolvedValue({ valid: false })
      const wrapper = factory({ showNotification: false })
      wrapper.vm.submit()
      await flushPromises()
      expect(mockErrorNotification).not.toHaveBeenCalled()
    })

    it('shows errorNotification when validate rejects and showNotification is true', async () => {
      mockValidate.mockRejectedValue(new Error('validation error'))
      const wrapper = factory({ showNotification: true })
      wrapper.vm.submit()
      await flushPromises()
      expect(mockErrorNotification).toHaveBeenCalledWith({
        message: 'error',
        description: 'validation_failed_message',
        key: 'formError',
      })
    })

    it('does NOT show errorNotification when validate rejects and showNotification is false', async () => {
      mockValidate.mockRejectedValue(new Error('validation error'))
      const wrapper = factory({ showNotification: false })
      wrapper.vm.submit()
      await flushPromises()
      expect(mockErrorNotification).not.toHaveBeenCalled()
    })

    it('does not show errorNotification when validation passes', async () => {
      mockValidate.mockResolvedValue({ valid: true })
      const wrapper = factory({ showNotification: true })
      wrapper.vm.submit()
      await flushPromises()
      expect(mockErrorNotification).not.toHaveBeenCalled()
    })

    // ─────────────────────────────────────────────
    // Re-entry guard (TFS-40408 double submit)
    // ─────────────────────────────────────────────

    it('emits submit exactly once when called twice in rapid succession (sync re-entry)', async () => {
      // Simulate async validate() — the window during which a double-click can re-enter
      let resolveValidate
      mockValidate.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveValidate = () => resolve({ valid: true })
          })
      )
      const wrapper = factory()
      // Two rapid synchronous calls — mimics user clicking the submit button twice
      wrapper.vm.submit()
      wrapper.vm.submit()
      // Resolve the in-flight validate
      resolveValidate()
      await flushPromises()
      expect(wrapper.emitted('submit')).toBeTruthy()
      expect(wrapper.emitted('submit')).toHaveLength(1)
    })

    it('runs validate exactly once when called twice in rapid succession', async () => {
      let resolveValidate
      mockValidate.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveValidate = () => resolve({ valid: true })
          })
      )
      const wrapper = factory()
      wrapper.vm.submit()
      wrapper.vm.submit()
      resolveValidate()
      await flushPromises()
      // Guard short-circuits the second call before it reaches validate()
      expect(mockValidate).toHaveBeenCalledTimes(1)
    })

    it('releases guard after validation completes — subsequent submit works', async () => {
      mockValidate.mockResolvedValue({ valid: true })
      const wrapper = factory()
      wrapper.vm.submit()
      await flushPromises()
      // Second submit AFTER first resolved should fire normally
      wrapper.vm.submit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toHaveLength(2)
    })

    it('releases guard when validation fails — subsequent submit works', async () => {
      mockValidate.mockResolvedValueOnce({ valid: false })
      mockValidate.mockResolvedValueOnce({ valid: true })
      const wrapper = factory({ showNotification: false })
      wrapper.vm.submit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toBeFalsy()
      wrapper.vm.submit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toHaveLength(1)
    })

    it('releases guard when validate rejects — subsequent submit works', async () => {
      mockValidate.mockRejectedValueOnce(new Error('boom'))
      mockValidate.mockResolvedValueOnce({ valid: true })
      const wrapper = factory({ showNotification: false })
      wrapper.vm.submit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toBeFalsy()
      wrapper.vm.submit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toHaveLength(1)
    })
  })

  // ─────────────────────────────────────────────
  // reset() method
  // ─────────────────────────────────────────────

  describe('reset()', () => {
    it('emits reset event', async () => {
      const wrapper = factory()
      wrapper.vm.reset()
      await flushPromises()
      expect(wrapper.emitted('reset')).toBeTruthy()
      expect(wrapper.emitted('reset')).toHaveLength(1)
    })

    it('calls resetForm on the observer when resetForm is available', async () => {
      const wrapper = factory()
      wrapper.vm.reset()
      await flushPromises()
      expect(mockResetForm).toHaveBeenCalled()
    })

    it('calls requestAnimationFrame before resetting', () => {
      const rafSpy = vi.fn((cb) => cb())
      vi.stubGlobal('requestAnimationFrame', rafSpy)
      const wrapper = factory()
      wrapper.vm.reset()
      expect(rafSpy).toHaveBeenCalled()
    })

    it('calls reset method when resetForm is not available', async () => {
      const wrapper = mount(BaseForm, {
        shallow: true,
        global: {
          stubs: {
            VForm: VFormStubWithResetOnly,
          },
        },
      })
      wrapper.vm.reset()
      await flushPromises()
      expect(mockResetOnly).toHaveBeenCalled()
      expect(wrapper.emitted('reset')).toBeTruthy()
    })

    it('falls back to manual field reset when neither resetForm nor reset exist', async () => {
      const wrapper = mount(BaseForm, {
        shallow: true,
        global: {
          stubs: {
            VForm: VFormStubNoReset,
          },
        },
      })
      wrapper.vm.reset()
      await flushPromises()
      expect(mockGetValues).toHaveBeenCalled()
      expect(mockSetFieldValue).toHaveBeenCalledWith('field1', '')
      expect(mockSetFieldValue).toHaveBeenCalledWith('field2', '')
      expect(wrapper.emitted('reset')).toBeTruthy()
    })
  })

  // ─────────────────────────────────────────────
  // defineExpose - exposed methods
  // ─────────────────────────────────────────────

  describe('defineExpose', () => {
    it('exposes validate method', () => {
      const wrapper = factory()
      expect(wrapper.vm.validate).toBeDefined()
      expect(typeof wrapper.vm.validate).toBe('function')
    })

    it('exposes submit method', () => {
      const wrapper = factory()
      expect(wrapper.vm.submit).toBeDefined()
      expect(typeof wrapper.vm.submit).toBe('function')
    })

    it('exposes reset method', () => {
      const wrapper = factory()
      expect(wrapper.vm.reset).toBeDefined()
      expect(typeof wrapper.vm.reset).toBe('function')
    })
  })

  // ─────────────────────────────────────────────
  // provide('flotoFormContext', ...)
  // ─────────────────────────────────────────────

  describe('flotoFormContext provide', () => {
    it('provides flotoFormContext to descendants', () => {
      let injectedContext = null

      const ChildComponent = defineComponent({
        name: 'ContextChild',
        setup() {
          injectedContext = inject('flotoFormContext', null)
          return {}
        },
        template: '<span />',
      })

      mount(BaseForm, {
        slots: {
          default: {
            components: { ContextChild: ChildComponent },
            template: '<ContextChild />',
          },
        },
        global: {
          stubs: {
            VForm: VFormStubWithResetForm,
            MForm: {
              name: 'MForm',
              template: '<div><slot /></div>',
            },
          },
        },
      })

      expect(injectedContext).toBeTruthy()
      expect(injectedContext).toHaveProperty('form')
    })

    it('flotoFormContext.form property returns the component proxy', () => {
      let injectedContext = null

      const ChildComponent = defineComponent({
        name: 'ContextReader',
        setup() {
          injectedContext = inject('flotoFormContext', null)
          return {}
        },
        template: '<span />',
      })

      mount(BaseForm, {
        slots: {
          default: {
            components: { ContextReader: ChildComponent },
            template: '<ContextReader />',
          },
        },
        global: {
          stubs: {
            VForm: VFormStubWithResetForm,
            MForm: {
              name: 'MForm',
              template: '<div><slot /></div>',
            },
          },
        },
      })

      expect(injectedContext).toBeTruthy()
      const formProxy = injectedContext.form
      expect(formProxy).toBeTruthy()
    })
  })

  // ─────────────────────────────────────────────
  // Slot forwarding - scoped slot data
  // ─────────────────────────────────────────────

  describe('slot forwarding', () => {
    const factoryWithSlot = (slotFn) => {
      return mount(BaseForm, {
        slots: {
          default: slotFn,
        },
        global: {
          stubs: {
            VForm: VFormStubWithResetForm,
            MForm: {
              name: 'MForm',
              template: '<div><slot /></div>',
              props: ['layout', 'autocomplete', 'submitText'],
            },
          },
        },
      })
    }

    it('passes validate, submit, and reset as scoped slot data', () => {
      let slotProps = null

      factoryWithSlot((props) => {
        slotProps = props
        return 'slot content'
      })

      expect(slotProps).toBeTruthy()
      expect(typeof slotProps.validate).toBe('function')
      expect(typeof slotProps.validateSilently).toBe('function')
      expect(typeof slotProps.submit).toBe('function')
      expect(typeof slotProps.reset).toBe('function')
    })

    it('scoped slot validateSilently reports validity without touching fields', async () => {
      let slotProps = null
      mockValidate.mockResolvedValue({ valid: false })

      factoryWithSlot((props) => {
        slotProps = props
        return 'slot content'
      })

      await expect(slotProps.validateSilently()).resolves.toBe(false)
      expect(mockValidate).toHaveBeenCalledWith({ mode: 'silent' })
      expect(mockErrorNotification).not.toHaveBeenCalled()

      mockValidate.mockResolvedValue({ valid: true })
      await expect(slotProps.validateSilently()).resolves.toBe(true)
    })

    it('scoped slot validate function works correctly', async () => {
      let slotProps = null
      mockValidate.mockResolvedValue({ valid: true })

      factoryWithSlot((props) => {
        slotProps = props
        return 'slot content'
      })

      const result = await slotProps.validate()
      expect(result).toBe(true)
    })

    it('scoped slot submit function emits submit event', async () => {
      let slotProps = null
      mockValidate.mockResolvedValue({ valid: true })

      const wrapper = factoryWithSlot((props) => {
        slotProps = props
        return 'slot content'
      })

      slotProps.submit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('scoped slot reset function emits reset event', async () => {
      let slotProps = null

      const wrapper = factoryWithSlot((props) => {
        slotProps = props
        return 'slot content'
      })

      slotProps.reset()
      await flushPromises()
      expect(wrapper.emitted('reset')).toBeTruthy()
    })
  })

  // ─────────────────────────────────────────────
  // MForm attributes
  // ─────────────────────────────────────────────

  describe('MForm attributes', () => {
    it('sets autocomplete to off on MForm', () => {
      const wrapper = factory()
      const mform = wrapper.findComponent({ name: 'MForm' })
      expect(mform.attributes('autocomplete')).toBe('off')
    })

    it('passes submit-text prop to MForm', () => {
      const wrapper = factory()
      const mform = wrapper.findComponent({ name: 'MForm' })
      expect(mform.attributes('submit-text')).toBe('submit')
    })
  })
})
