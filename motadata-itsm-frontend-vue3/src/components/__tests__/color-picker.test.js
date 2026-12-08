import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('vue-color', () => ({
  SketchPicker: {
    name: 'SketchPicker',
    props: ['modelValue'],
    template: '<div class="stub-SketchPicker" />',
  },
}))

import ColorPicker from '@components/color-picker.vue'

const stubs = {
  MPopover: {
    name: 'MPopover',
    props: ['open', 'trigger', 'placement', 'disabled'],
    template: '<div><slot name="trigger" :show="() => {}" :hide="hide" :toggle="() => {}" /><slot name="content" :hide="hide" /></div>',
    methods: { hide() {} },
  },
}

describe('ColorPicker', () => {
  const wrap = (props = {}) =>
    mount(ColorPicker, {
      props: { modelValue: '#ff0000', ...props },
      global: { stubs },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('getDisplayColor returns modelValue string', () => {
    const w = wrap({ modelValue: '#00ff00' })
    expect(w.vm.$.setupState.getDisplayColor()).toBe('#00ff00')
  })

  it('getDisplayColor handles object color value', () => {
    const w = wrap()
    w.vm.$.setupState.color = { hex: '#abcdef' }
    expect(w.vm.$.setupState.getDisplayColor()).toBe('#abcdef')
  })

  it('onSubmit emits update:modelValue with hex string', () => {
    const w = wrap({ modelValue: '#ff0000' })
    w.vm.$.setupState.color = '#00ff00'
    const hideFn = vi.fn()
    w.vm.$.setupState.onSubmit(hideFn)
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['#00ff00'])
    expect(hideFn).toHaveBeenCalled()
  })

  it('onSubmit extracts hex from object color', () => {
    const w = wrap({ modelValue: '#ff0000' })
    w.vm.$.setupState.color = { hex: '#123456' }
    const hideFn = vi.fn()
    w.vm.$.setupState.onSubmit(hideFn)
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['#123456'])
  })

  it('onCancel resets color to modelValue', () => {
    const w = wrap({ modelValue: '#ff0000' })
    w.vm.$.setupState.color = '#00ff00'
    const hideFn = vi.fn()
    w.vm.$.setupState.onCancel(hideFn)
    expect(w.vm.$.setupState.color).toBe('#ff0000')
    expect(hideFn).toHaveBeenCalled()
  })

  it('handleVisibleChange sets color on open', () => {
    const w = wrap({ modelValue: '#abcdef' })
    w.vm.$.setupState.handleVisibleChange(true)
    expect(w.vm.$.setupState.isOpen).toBe(true)
    expect(w.vm.$.setupState.color).toBe('#abcdef')
  })

  it('renders done and cancel buttons', () => {
    const w = wrap()
    expect(w.text()).toContain('done')
    expect(w.text()).toContain('cancel')
  })
})
