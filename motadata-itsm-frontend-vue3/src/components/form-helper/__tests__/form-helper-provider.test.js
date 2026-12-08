import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { inject, defineComponent, h } from 'vue'

const mockCleanup = vi.fn()
const mockFormHelper = {
  form: { value: null },
  cleanup: mockCleanup,
  getValue: vi.fn(),
}

vi.mock('../useFormHelper', () => ({
  useFormHelper: vi.fn(() => mockFormHelper),
}))

import FormHelperProvider from '../form-helper-provider.vue'
import { useFormHelper } from '../useFormHelper'

describe('FormHelperProvider', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mount(FormHelperProvider, {
      slots: { default: '<div class="child" />' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mount(FormHelperProvider, {
      slots: { default: '<div class="inner-child">Content</div>' },
    })
    expect(wrapper.find('.inner-child').exists()).toBe(true)
  })

  it('provides formHelper to child components via inject', () => {
    let injectedHelper = null
    const ChildComponent = defineComponent({
      setup() {
        injectedHelper = inject('formHelper')
        return {}
      },
      template: '<div />',
    })
    mount(FormHelperProvider, {
      slots: { default: () => h(ChildComponent) },
    })
    expect(injectedHelper).toBeTruthy()
  })

  it('provides formScriptContext with form getter', () => {
    let injectedContext = null
    const ChildComponent = defineComponent({
      setup() {
        injectedContext = inject('formScriptContext')
        return {}
      },
      template: '<div />',
    })
    mount(FormHelperProvider, {
      slots: { default: () => h(ChildComponent) },
    })
    expect(injectedContext).toBeTruthy()
    expect(injectedContext.form).toBe(mockFormHelper)
  })

  it('is not read-only by default', () => {
    mount(FormHelperProvider, { slots: { default: '<div />' } })
    expect(useFormHelper.mock.calls[0][0].readOnly.value).toBe(false)
  })

  it('hands the helper a readOnly flag that tracks the prop', async () => {
    const wrapper = mount(FormHelperProvider, {
      props: { readOnly: true },
      slots: { default: '<div />' },
    })
    const { readOnly } = useFormHelper.mock.calls[0][0]
    expect(readOnly.value).toBe(true)

    await wrapper.setProps({ readOnly: false })
    expect(readOnly.value).toBe(false)
  })

  it('calls formHelper.cleanup on unmount', () => {
    const wrapper = mount(FormHelperProvider, {
      slots: { default: '<div />' },
    })
    wrapper.unmount()
    expect(mockCleanup).toHaveBeenCalled()
  })
})
