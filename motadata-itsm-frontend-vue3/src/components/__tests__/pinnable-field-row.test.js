import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PinnableFieldRow from '../detail-field-row/pinnable-field-row.vue'

// FieldRow (used for the 'compact' variant) is a local, non-global component
// — import and stub it so the compact-variant tests can target its rendered
// markup instead of chasing MTooltip/MButton internals.
const stubs = {
  FieldRow: {
    name: 'FieldRow',
    props: ['label', 'stacked'],
    template: '<div class="stub-FieldRow">{{ label }}<slot name="label-extra" /><slot /></div>',
  },
  MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
  // @click.stop on the real MButton needs a real event object to call
  // .stopPropagation() on — $emit('click') with no payload crashes the
  // modifier, so let the button's native click event flow through untouched.
  MButton: {
    name: 'MButton',
    template: '<button class="stub-MButton"><slot /></button>',
  },
}

const StubValue = { name: 'StubValue', template: '<span class="stub-value" /> ' }

describe('PinnableFieldRow', () => {
  it('renders the boxed variant (default) with label and value component', () => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Status', component: StubValue, componentProps: {} },
      global: { stubs },
    })
    expect(wrapper.find('.sidebar-v2-field-row').exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-field-row-label').text()).toContain('Status')
    expect(wrapper.find('.sidebar-v2-field-row-value .stub-value').exists()).toBe(true)
  })

  it('renders the compact variant using FieldRow when variant="compact"', () => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Priority', component: StubValue, variant: 'compact' },
      global: { stubs },
    })
    expect(wrapper.findComponent({ name: 'FieldRow' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-field-row').exists()).toBe(false)
    expect(wrapper.text()).toContain('Priority')
  })

  it('passes componentProps through to the dynamic component', () => {
    const wrapper = mount(PinnableFieldRow, {
      props: {
        label: 'Status',
        component: { name: 'TextValue', props: ['text'], template: '<span>{{ text }}</span>' },
        componentProps: { text: 'Open' },
      },
      global: { stubs },
    })
    expect(wrapper.text()).toContain('Open')
  })

  it('emits toggle-pin when the pin button is clicked (boxed variant)', async () => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Status', component: StubValue },
      global: { stubs },
    })
    await wrapper.find('.stub-MButton').trigger('click')
    expect(wrapper.emitted('toggle-pin')).toHaveLength(1)
  })

  it('emits toggle-pin when the pin button is clicked (compact variant)', async () => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Priority', component: StubValue, variant: 'compact' },
      global: { stubs },
    })
    await wrapper.find('.stub-MButton').trigger('click')
    expect(wrapper.emitted('toggle-pin')).toHaveLength(1)
  })

  it('applies the active pin class when pinned is true', () => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Status', component: StubValue, pinned: true },
      global: { stubs },
    })
    expect(wrapper.find('.stub-MButton').classes()).toContain('pfr-pin-btn--active')
  })

  it('does not apply the active pin class when pinned is false', () => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Status', component: StubValue, pinned: false },
      global: { stubs },
    })
    expect(wrapper.find('.stub-MButton').classes()).not.toContain('pfr-pin-btn--active')
  })

  it('shows the pin/unpin tooltip text based on pinned state', () => {
    const pinnedWrapper = mount(PinnableFieldRow, {
      props: { label: 'Status', component: StubValue, pinned: true },
      global: { stubs },
    })
    expect(pinnedWrapper.text()).toContain('unpin_field')

    const unpinnedWrapper = mount(PinnableFieldRow, {
      props: { label: 'Status', component: StubValue, pinned: false },
      global: { stubs },
    })
    expect(unpinnedWrapper.text()).toContain('pin_field')
  })
})
