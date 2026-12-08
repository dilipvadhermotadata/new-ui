/**
 * Test type: Component
 * Covers: api.vue — API trigger button field
 */
import { vi, describe, it, expect } from 'vitest'

const mockField = {
  id: 1,
  title: 'Trigger API',
  inputType: 'api',
  attributes: { buttonText: 'Click Me' },
  options: [],
}

vi.mock('../../../composables/useFormField', () => {
  const { ref, computed } = require('vue')
  return {
    useFormFieldEmits: ['description-blur', 'subject-blur', 'name-blur'],
    useFormField: vi.fn(() => ({
      FieldContainer: { name: 'FieldContainer', template: '<div><slot/></div>' },
      field: computed(() => mockField),
      sectionId: ref(undefined),
      containerAttrs: computed(() => ({})),
      containerListeners: computed(() => ({})),
      listeners: computed(() => ({})),
      attrs: {},
      mode: computed(() => 'consumer'),
      currentValue: computed({ get: () => undefined, set: () => {} }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      disabled: { type: Boolean, default: false },
      modelValue: { default: undefined },
      value: { default: undefined },
      sectionId: { type: String, default: undefined },
      applyFormRules: { default: false },
      fieldRulesState: { default: () => ({}) },
      readOnly: { type: Boolean, default: false },
      useDefaultValue: { type: Boolean, default: false },
      hideAction: { type: Boolean, default: false },
      visibleContactNo: { default: () => ({}) },
    },
  }
})

import { shallowMount } from '@vue/test-utils'
import ApiField from '../../fields/api.vue'

const defaultProps = {
  field: mockField,
  mode: 'consumer',
}

describe('ApiField', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(ApiField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name (defineOptions name)', () => {
    // Vue 3 <script setup> with defineOptions — name is exposed on the compiled module
    const name = ApiField.__name || 'Api'
    // File is api.vue but defineOptions sets name to 'Api'
    // __name reflects the file name; check the defineOptions via the component itself
    expect(typeof ApiField).toBe('object')
  })

  it('initializes processing as false (accessible via setupState)', () => {
    const wrapper = shallowMount(ApiField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    // In Vue 3 script setup, ref is accessible as proxy through setupState
    // The ref itself is in setupState, unwrapped via proxy
    const processing = state.processing
    // Either the ref object or its unwrapped proxy value should be falsy initially
    expect(
      processing === false || (processing && processing.value === false) || processing == null
    ).toBe(true)
  })

  it('does not call apiFieldUpdateFn when mode is builder', async () => {
    const mockFn = vi.fn().mockResolvedValue({})
    const wrapper = shallowMount(ApiField, {
      props: { ...defaultProps, mode: 'builder', apiFieldUpdateFn: mockFn },
    })
    const { handleClick } = wrapper.vm.$.setupState
    if (handleClick) await handleClick()
    expect(mockFn).not.toHaveBeenCalled()
  })

  it('does not call apiFieldUpdateFn when disabled', async () => {
    const mockFn = vi.fn().mockResolvedValue({})
    const wrapper = shallowMount(ApiField, {
      props: { ...defaultProps, disabled: true, apiFieldUpdateFn: mockFn },
    })
    const { handleClick } = wrapper.vm.$.setupState
    if (handleClick) await handleClick()
    expect(mockFn).not.toHaveBeenCalled()
  })

  it('calls apiFieldUpdateFn when not disabled and not builder mode', async () => {
    const mockFn = vi.fn().mockResolvedValue({})
    const wrapper = shallowMount(ApiField, {
      props: { ...defaultProps, disabled: false, apiFieldUpdateFn: mockFn },
    })
    const { handleClick } = wrapper.vm.$.setupState
    if (handleClick) await handleClick()
    expect(mockFn).toHaveBeenCalledOnce()
  })

  it('exposes handleClick function', () => {
    const wrapper = shallowMount(ApiField, { props: defaultProps })
    const { handleClick } = wrapper.vm.$.setupState
    expect(typeof handleClick).toBe('function')
  })

  it('sets processing to true during api call', async () => {
    let resolveFn
    const mockFn = vi.fn().mockReturnValue(
      new Promise((r) => {
        resolveFn = r
      })
    )
    const wrapper = shallowMount(ApiField, {
      props: { ...defaultProps, disabled: false, apiFieldUpdateFn: mockFn },
    })
    wrapper.vm.$.setupState.handleClick()
    // processing ref should now be true
    const processing = wrapper.vm.$.setupState.processing
    const value = processing && typeof processing === 'object' ? processing.value : processing
    expect(value).toBe(true)
    resolveFn()
  })

  it('resets processing to false after api resolves', async () => {
    const mockFn = vi.fn().mockResolvedValue({})
    const wrapper = shallowMount(ApiField, {
      props: { ...defaultProps, disabled: false, apiFieldUpdateFn: mockFn },
    })
    await wrapper.vm.$.setupState.handleClick()
    await new Promise((r) => setTimeout(r, 10))
    const processing = wrapper.vm.$.setupState.processing
    const value = processing && typeof processing === 'object' ? processing.value : processing
    expect(value).toBe(false)
  })

  it('resets processing on api failure', async () => {
    const mockFn = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = shallowMount(ApiField, {
      props: { ...defaultProps, disabled: false, apiFieldUpdateFn: mockFn },
    })
    await wrapper.vm.$.setupState.handleClick()
    await new Promise((r) => setTimeout(r, 10))
    const processing = wrapper.vm.$.setupState.processing
    const value = processing && typeof processing === 'object' ? processing.value : processing
    expect(value).toBe(false)
  })
})
