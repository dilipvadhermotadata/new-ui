import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))

const FlotoForm = defineComponent({
  name: 'FlotoForm',
  emits: ['submit'],
  setup(_, { slots, emit, expose }) {
    expose({ submit: () => emit('submit') })
    return () => h('form', [slots.default?.(), slots.submit?.({})])
  },
})
const MPopover = defineComponent({
  name: 'MPopover',
  props: ['open'],
  emits: ['openChange'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', [slots.trigger?.(), slots.content?.()]),
})
const FlotoFormItem = defineComponent({
  name: 'FlotoFormItem',
  props: ['modelValue', 'label', 'rules'],
  emits: ['update:modelValue'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'item' }, slots.default?.()),
})
const MRadioGroup = defineComponent({
  name: 'MRadioGroup',
  props: ['modelValue', 'options'],
  emits: ['update:modelValue'],
  setup: () => () => h('div', { class: 'radios' }),
})
const MButton = defineComponent({
  name: 'MButton',
  props: ['disabled'],
  setup:
    (props, { slots }) =>
    () =>
      h(
        'button',
        { type: 'button', disabled: props.disabled ? true : undefined },
        slots.default?.()
      ),
})

import SaveSearch from '../save-search.vue'

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

function mountCmp(props = {}) {
  const w = mount(SaveSearch, {
    attachTo: document.body,
    props: {
      search: { name: 'Mine', scope: 'all_technician', group: 4, canUpdate: true },
      ...props,
    },
    global: {
      stubs: {
        MTooltip: slotStub('MTooltip'),
        MPopover,
        FlotoForm,
        FlotoFormItem,
        MRadioGroup,
        MButton,
      },
    },
  })
  wrappers.push(w)
  return w
}
const btn = (w, text) => w.findAll('button').find((b) => b.text() === text)

describe('SaveSearch behaviour', () => {
  it.each([
    [true, 'update_search', 'text-primary'],
    [false, 'save_search', 'text-neutral-light'],
  ])('trigger for saved=%s uses label %s', (isSaved, label, cls) => {
    const w = mountCmp({ isSaved, searchLabel: isSaved ? 'x' : undefined })
    const trigger = w.find('button[aria-haspopup]')
    expect(trigger.attributes('aria-label')).toBe(label)
    expect(trigger.classes()).toContain(cls)
  })

  it('opens from the trigger and prefills name, scope and group from the search', async () => {
    const w = mountCmp()
    await w.find('button[aria-haspopup]').trigger('click')
    expect(w.findComponent(MPopover).props('open')).toBe(true)
    expect(w.find('button[aria-haspopup]').attributes('aria-expanded')).toBe('true')
    expect(w.findAllComponents(FlotoFormItem)[0].props('modelValue')).toBe('Mine')
    expect(w.findComponent(MRadioGroup).props('modelValue')).toBe('all_technician')
  })

  it('opens from the Enter key', async () => {
    const w = mountCmp()
    await w.find('button[aria-haspopup]').trigger('keydown', { key: 'Enter' })
    expect(w.findComponent(MPopover).props('open')).toBe(true)
  })

  it('opens from the Space key without scrolling the page', async () => {
    const w = mountCmp()
    const ev = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      cancelable: true,
      bubbles: true,
    })
    w.find('button[aria-haspopup]').element.dispatchEvent(ev)
    await w.vm.$nextTick()
    expect(ev.defaultPrevented).toBe(true)
    expect(w.findComponent(MPopover).props('open')).toBe(true)
  })

  it('opening with a non-updatable search starts with a blank name and default scope', async () => {
    const w = mountCmp({ search: { name: 'Shared', canUpdate: false } })
    await w.find('button[aria-haspopup]').trigger('click')
    expect(w.findAllComponents(FlotoFormItem)[0].props('modelValue')).toBe('')
    expect(w.findComponent(MRadioGroup).props('modelValue')).toBe('my_self')
  })

  it('closing the popover resets edits back to the saved search', async () => {
    const w = mountCmp()
    await w.find('button[aria-haspopup]').trigger('click')
    w.findAllComponents(FlotoFormItem)[0].vm.$emit('update:modelValue', 'edited')
    w.vm.$.setupState.data.name = 'edited'
    await w.findComponent(MPopover).vm.$emit('openChange', false)
    expect(w.vm.$.setupState.isOpen).toBe(false)
    expect(w.vm.$.setupState.data.name).toBe('Mine')
    expect(w.vm.$.setupState.data.group).toBe(4)
  })

  it('openChange true keeps the draft untouched', async () => {
    const w = mountCmp()
    w.vm.$.setupState.data.name = 'draft'
    await w.findComponent(MPopover).vm.$emit('openChange', true)
    expect(w.vm.$.setupState.isOpen).toBe(true)
    expect(w.vm.$.setupState.data.name).toBe('draft')
  })

  it('shows the group picker only for the technician_in_group scope', async () => {
    const w = mountCmp({ search: { name: 'n', scope: 'my_self', canUpdate: true } })
    const items = () => w.findAllComponents(FlotoFormItem).length
    const base = items()
    w.vm.$.setupState.data.scope = 'technician_in_group'
    await w.vm.$nextTick()
    expect(items()).toBe(base + 1)
  })

  it('submit emits save with a copy of the form data and closes the popover', async () => {
    const w = mountCmp()
    await w.find('button[aria-haspopup]').trigger('click')
    w.findComponent(FlotoForm).vm.$emit('submit')
    expect(w.emitted('save')[0][0]).toEqual({ name: 'Mine', scope: 'all_technician', group: 4 })
    expect(w.emitted('save-as')).toBeUndefined()
    expect(w.vm.$.setupState.isOpen).toBe(false)
  })

  it('Save as submits the form and emits save-as once, then returns to plain save', async () => {
    const w = mountCmp()
    await btn(w, 'save_as').trigger('click')
    expect(w.emitted('save-as')[0][0]).toMatchObject({ name: 'Mine' })
    expect(w.emitted('save')).toBeUndefined()
    w.findComponent(FlotoForm).vm.$emit('submit')
    expect(w.emitted('save')).toHaveLength(1)
  })

  it('hides Update when the search cannot be updated and disables actions without a name', async () => {
    const w = mountCmp({ search: { name: 'x', canUpdate: false } })
    expect(btn(w, 'update')).toBeUndefined()
    expect(btn(w, 'save_as').attributes('disabled')).toBeDefined()
    const w2 = mountCmp()
    expect(btn(w2, 'save_as').attributes('disabled')).toBeUndefined()
    expect(btn(w2, 'update').attributes('disabled')).toBeUndefined()
  })

  it('Cancel and a global Escape close the popover; Escape while closed does nothing', async () => {
    const w = mountCmp()
    await w.find('button[aria-haspopup]').trigger('click')
    await btn(w, 'cancel').trigger('click')
    expect(w.vm.$.setupState.isOpen).toBe(false)

    await w.find('button[aria-haspopup]').trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    expect(w.vm.$.setupState.isOpen).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(w.vm.$.setupState.isOpen).toBe(false)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(w.vm.$.setupState.isOpen).toBe(false)
  })

  it('removes the global keydown listener on unmount', async () => {
    const w = mountCmp()
    await w.find('button[aria-haspopup]').trigger('click')
    const state = w.vm.$.setupState
    w.unmount()
    wrappers.pop()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(state.isOpen).toBe(true)
  })
})
