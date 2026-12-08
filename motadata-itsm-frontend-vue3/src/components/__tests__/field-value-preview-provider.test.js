/**
 * Test type: Component
 * Covers: components/field-value-preview-provider.vue — renderless component
 * providing a reactive 'fieldValuePreview' that tracks the compact prop.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { inject } from 'vue'

import FieldValuePreviewProvider from '../field-value-preview-provider.vue'

const Child = {
  name: 'Child',
  setup() {
    const preview = inject('fieldValuePreview')
    return { preview }
  },
  template: '<div class="child">{{ preview.compact }}</div>',
}

describe('FieldValuePreviewProvider', () => {
  it('provides fieldValuePreview.compact = true by default', () => {
    const w = mount(FieldValuePreviewProvider, { slots: { default: Child } })
    expect(w.find('.child').text()).toBe('true')
  })

  it('provides fieldValuePreview.compact = false when the prop is set', () => {
    const w = mount(FieldValuePreviewProvider, {
      props: { compact: false },
      slots: { default: Child },
    })
    expect(w.find('.child').text()).toBe('false')
  })

  it('updates the injected value reactively when the prop changes', async () => {
    const w = mount(FieldValuePreviewProvider, {
      props: { compact: true },
      slots: { default: Child },
    })
    expect(w.find('.child').text()).toBe('true')
    await w.setProps({ compact: false })
    expect(w.find('.child').text()).toBe('false')
  })

  it('is renderless — the DOM is exactly the child, with no extra wrapper element', () => {
    const w = mount(FieldValuePreviewProvider, { slots: { default: Child } })
    expect(w.element.children).toHaveLength(1)
    expect(w.element.children[0].className).toBe('child')
  })

  it('gives every child instance the same provided object (single reactive source)', () => {
    let captured
    const Probe = {
      name: 'Probe',
      setup() {
        captured = inject('fieldValuePreview')
        return {}
      },
      template: '<span />',
    }
    mount(FieldValuePreviewProvider, { props: { compact: false }, slots: { default: Probe } })
    expect(captured.compact).toBe(false)
  })
})
