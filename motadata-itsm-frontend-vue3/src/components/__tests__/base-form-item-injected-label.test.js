import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// Real vee-validate has no rules registered in unit tests; only the slot matters here.
vi.mock('vee-validate', async () => {
  const { defineComponent } = await import('vue')
  return {
    Field: defineComponent({
      name: 'VField',
      setup:
        (_, { slots }) =>
        () =>
          slots.default?.({ errors: [], meta: { valid: true, validated: false, pending: false } }),
    }),
    ErrorMessage: defineComponent({ name: 'VErrorMessage', render: () => null }),
  }
})
import FlotoFormItem from '@/components/_base-form-item.vue'
import { FORM_ITEM_LABEL } from '@/composables/useCustomFieldPin'

// Mimics a-form-item's `getPropsSlot`: the `label` PROP wins over the `#label`
// slot, so a prop left set would silently drop the injected label.
const MFormItem = {
  name: 'MFormItem',
  props: ['label', 'required'],
  template:
    '<div :data-required="String(!!required)"><div class="label-cell">' +
    '<template v-if="label !== undefined">{{ label }}</template>' +
    '<slot v-else name="label" />' +
    '</div><slot /></div>',
}
const InjectedLabel = {
  props: ['label', 'required'],
  template: '<b class="injected">{{ label }}<i v-if="required">*</i></b>',
}

const mountItem = (labelComponent, props = {}) =>
  mount(FlotoFormItem, {
    props: { label: 'CFNetwork', ...props },
    slots: { default: '<span>RAILNET</span>' },
    global: {
      provide: { [FORM_ITEM_LABEL]: labelComponent },
      stubs: { MFormItem: false },
      components: { MFormItem },
    },
  })

describe('FlotoFormItem injected label', () => {
  it('renders the injected label with the label and required state', () => {
    const w = mountItem(InjectedLabel, { rules: 'required' })
    const injected = w.find('.label-cell .injected')
    expect(injected.exists()).toBe(true)
    expect(injected.text()).toBe('CFNetwork*')
    // Ant's own mark is suppressed so the asterisk isn't drawn twice.
    expect(w.find('[data-required]').attributes('data-required')).toBe('false')
  })

  it('renders the plain label and Ant required mark when nothing is injected', () => {
    const w = mountItem(null, { rules: 'required' })
    expect(w.find('.label-cell').text()).toBe('CFNetwork')
    expect(w.find('.injected').exists()).toBe(false)
    expect(w.find('[data-required]').attributes('data-required')).toBe('true')
  })
})
