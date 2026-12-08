/**
 * Test type: Component
 * Covers: field.vue — pin label provided to FlotoFormItem inside a sidebar pin context
 */
import { vi, describe, it, expect } from 'vitest'
import { h } from 'vue'

vi.mock('../../../composables/useFieldRule', async () => {
  const { ref } = await vi.importActual('vue')
  return { useFieldRule: vi.fn(() => ({ isHide: ref(false) })) }
})

// Stand-in for FlotoFormItem: renders whatever label component field.vue provides.
vi.mock('../../fields/text.vue', async () => {
  const { inject: vueInject, h: vueH } = await vi.importActual('vue')
  const { FORM_ITEM_LABEL } = await vi.importActual('@/composables/useCustomFieldPin')
  return {
    default: {
      name: 'TextField',
      setup() {
        const Label = vueInject(FORM_ITEM_LABEL, null)
        return () => (Label ? vueH(Label, { label: 'Owner', required: true }) : vueH('i', 'plain'))
      },
    },
  }
})
vi.mock('@/components/detail-field-row/field-pin-button.vue', () => ({
  default: {
    name: 'FieldPinButton',
    props: ['pinned'],
    emits: ['toggle'],
    setup(props, { emit }) {
      return () =>
        h('button', {
          class: 'pin',
          'data-pinned': String(props.pinned),
          onClick: () => emit('toggle'),
        })
    },
  },
}))

import { mount } from '@vue/test-utils'
import Field from '../../fields/field.vue'
import { CUSTOM_FIELD_PIN } from '@/composables/useCustomFieldPin'

const colStub = {
  MCol: { template: '<div><slot /></div>' },
  MRow: { template: '<div><slot /></div>' },
}

function mountField(field, pin) {
  return mount(Field, {
    props: { field },
    global: { stubs: colStub, provide: pin ? { [CUSTOM_FIELD_PIN]: pin } : {} },
  })
}

describe('Field pin label', () => {
  const field = { id: 7, title: 'Owner', type: 'text', inputType: 'text', attributes: {} }

  it('draws label, asterisk and a pin that toggles the custom key', async () => {
    const pin = { isPinned: vi.fn(() => false), togglePin: vi.fn() }
    const wrapper = mountField(field, pin)
    expect(wrapper.classes()).toContain('pfr-row')
    expect(wrapper.find('.field-row-label').text()).toBe('Owner')
    expect(wrapper.find('.field-row-required').exists()).toBe(true)
    expect(pin.isPinned).toHaveBeenCalledWith('custom:7')
    await wrapper.find('button.pin').trigger('click')
    expect(pin.togglePin).toHaveBeenCalledWith('custom:7')
  })

  it('shows the pinned state on the button', () => {
    const wrapper = mountField(field, { isPinned: () => true, togglePin: vi.fn() })
    expect(wrapper.find('button.pin').attributes('data-pinned')).toBe('true')
  })

  it('leaves the default label without a pin context', () => {
    const wrapper = mountField(field, null)
    expect(wrapper.classes()).not.toContain('pfr-row')
    expect(wrapper.find('button.pin').exists()).toBe(false)
  })

  it('does not pin layout or system fields', () => {
    const pin = { isPinned: () => false, togglePin: vi.fn() }
    expect(
      mountField({ ...field, type: 'label', inputType: 'label' }, pin).classes()
    ).not.toContain('pfr-row')
  })
})
